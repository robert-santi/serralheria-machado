"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { OS_STATUS, type OsStatus } from "@/lib/constants";
import { currentUser, formNum, formOpt, formStr, nextNumber } from "./helpers";
import { recalcOrder } from "@/lib/order-totals";

export async function createWorkOrder(formData: FormData) {
  const user = await currentUser();
  let customerId = formStr(formData, "customerId");
  const reportedIssue = formStr(formData, "reportedIssue") || formStr(formData, "description");
  if (customerId === "__new__" || !customerId) {
    const name = formStr(formData, "newCustomerName");
    const document = formStr(formData, "newCustomerDocument");
    if (!name) throw new Error("Para novo cliente, informe o nome.");
    const created = await prisma.customer.create({
      data: {
        type: formStr(formData, "newCustomerType") || "PF",
        name,
        document: document || "",
        phone: formOpt(formData, "newCustomerPhone"),
        whatsapp: formOpt(formData, "newCustomerWhatsapp") || formOpt(formData, "newCustomerPhone"),
        email: formOpt(formData, "newCustomerEmail"),
      },
    });
    customerId = created.id;
  }
  if (!customerId || !reportedIssue) throw new Error("Cliente e descrição do serviço são obrigatórios.");
  const number = await nextNumber("os");
  const settings = await prisma.settings.findUnique({ where: { id: "main" } });
  const materialCost = formNum(formData, "materialCost") || formNum(formData, "partsTotal");
  const laborCost = formNum(formData, "laborCost") || formNum(formData, "laborTotal");
  const discount = formNum(formData, "discount");
  const os = await prisma.workOrder.create({
    data: {
      number,
      customerId,
      technicianId: formOpt(formData, "technicianId"),
      attendantId: user.id,
      status: formStr(formData, "status") || "VISITA",
      priority: formStr(formData, "priority") || "NORMAL",
      origin: formStr(formData, "origin") || "WHATSAPP",
      reportedIssue,
      serviceType: formStr(formData, "serviceType") || "OUTRO",
      measurements: formOpt(formData, "measurements"),
      material: formOpt(formData, "material"),
      installAddress: formOpt(formData, "installAddress"),
      visitId: formOpt(formData, "visitId"),
      internalNotes: formOpt(formData, "internalNotes"),
      conditionChecklist: formOpt(formData, "conditionChecklist"),
      accessoriesIn: formOpt(formData, "accessoriesIn"),
      warrantyDays: formNum(formData, "warrantyDays") || settings?.warrantyDefaultDays || 90,
      partsTotal: materialCost,
      laborTotal: laborCost,
      discount,
      total: Math.max(0, materialCost + laborCost - discount),
      downPaymentPercent: formNum(formData, "downPaymentPercent") || settings?.defaultDownPaymentPercent || 60,
      estimatedReadyAt: formStr(formData, "estimatedReadyAt") ? new Date(formStr(formData, "estimatedReadyAt")) : null,
      events: { create: { userId: user.id, type: "CRIADA", message: `OS ${number} aberta.` } },
    },
  });
  revalidatePath("/os");
  revalidatePath("/clientes");
  redirect(`/os/${os.id}`);
}

export async function updateWorkOrderMeta(formData: FormData) {
  const user = await currentUser();
  const id = formStr(formData, "id");
  await prisma.workOrder.update({
    where: { id },
    data: {
      technicianId: formOpt(formData, "technicianId"),
      priority: formStr(formData, "priority") || "NORMAL",
      origin: formStr(formData, "origin") || "WHATSAPP",
      reportedIssue: formStr(formData, "reportedIssue"),
      serviceType: formStr(formData, "serviceType") || "OUTRO",
      measurements: formOpt(formData, "measurements"),
      material: formOpt(formData, "material"),
      installAddress: formOpt(formData, "installAddress"),
      diagnosis: formOpt(formData, "diagnosis"),
      solution: formOpt(formData, "solution"),
      internalNotes: formOpt(formData, "internalNotes"),
      accessoriesIn: formOpt(formData, "accessoriesIn"),
      warrantyDays: formNum(formData, "warrantyDays") || 90,
      partsTotal: formNum(formData, "materialCost"),
      laborTotal: formNum(formData, "laborCost"),
      discount: formNum(formData, "discount"),
      downPaymentPercent: formNum(formData, "downPaymentPercent") || 60,
      estimatedReadyAt: formStr(formData, "estimatedReadyAt") ? new Date(formStr(formData, "estimatedReadyAt")) : null,
    },
  });
  await prisma.workOrderEvent.create({ data: { workOrderId: id, userId: user.id, type: "ATUALIZADA", message: "Dados da OS atualizados." } });
  await recalcOrder(id);
  revalidatePath(`/os/${id}`);
  revalidatePath("/os");
}

async function applyWorkOrderStatus(id: string, status: OsStatus) {
  const user = await currentUser();
  if (!(status in OS_STATUS)) throw new Error("Status inválido.");
  const now = new Date();
  const data: { status: string; startedAt?: Date; finishedAt?: Date; deliveredAt?: Date; approvedAt?: Date } = { status };
  if (status === "PRODUCAO") data.startedAt = now;
  if (status === "PRONTA" || status === "INSTALACAO" || status === "ENTREGUE") data.finishedAt = now;
  if (status === "ENTREGUE") data.deliveredAt = now;
  if (status === "APROVADA" || status === "PRODUCAO") data.approvedAt = now;
  await prisma.workOrder.update({ where: { id }, data });
  await prisma.workOrderEvent.create({
    data: { workOrderId: id, userId: user.id, type: "STATUS", message: `Status alterado para ${OS_STATUS[status].label}.` },
  });
  revalidatePath("/os");
  revalidatePath(`/os/${id}`);
}

export async function setWorkOrderStatus(id: string, status: OsStatus, _form?: FormData) {
  await applyWorkOrderStatus(id, status);
  redirect(`/os/${id}`);
}

export async function moveWorkOrderStatusAction(id: string, status: string): Promise<{ ok: boolean; error?: string }> {
  try {
    if (!(status in OS_STATUS)) return { ok: false, error: "Status inválido." };
    await applyWorkOrderStatus(id, status as OsStatus);
    return { ok: true };
  } catch (e) {
    console.error("moveWorkOrderStatusAction", e);
    return { ok: false, error: "Não foi possível mudar o status da OS. O cartão voltou para a coluna anterior." };
  }
}

// Item da OS: escopo/material. Baixa de estoque é OPCIONAL (checkbox):
// só baixa se um material do estoque for escolhido e a baixa marcada.
// Valor do item, se informado, soma no material ou na mão de obra.
export async function addWorkOrderItem(formData: FormData) {
  const user = await currentUser();
  const workOrderId = formStr(formData, "workOrderId");
  const type = formStr(formData, "type") || "MATERIAL";
  const productId = formOpt(formData, "productId");
  const deductStock = formStr(formData, "deductStock") === "on" || formStr(formData, "deductStock") === "true";
  let description = formStr(formData, "description");
  let unitPrice = formNum(formData, "unitPrice");
  let cost = formNum(formData, "cost");
  const qty = formNum(formData, "qty") || 1;

  if (productId && deductStock) {
    const p = await prisma.product.findUnique({ where: { id: productId } });
    if (!p) throw new Error("Material não encontrado.");
    if (p.stock < qty) throw new Error(`Estoque insuficiente de ${p.name} (${p.stock} ${p.unit}).`);
    description = description || p.name;
    cost = cost || p.costPrice;
    await prisma.product.update({ where: { id: productId }, data: { stock: { decrement: qty } } });
    await prisma.stockMovement.create({
      data: { productId, type: "SAIDA", qty, reason: "Baixa por OS (opcional)", workOrderId, userId: user.id },
    });
  } else if (productId) {
    const p = await prisma.product.findUnique({ where: { id: productId } });
    if (p) { description = description || p.name; cost = cost || p.costPrice; }
  }
  if (!description) throw new Error("Descrição obrigatória.");

  await prisma.workOrderItem.create({
    data: { workOrderId, type, description, productId: deductStock ? productId : null, qty, unitPrice, cost },
  });
  const lineTotal = qty * unitPrice;
  if (lineTotal > 0) {
    const os = await prisma.workOrder.findUnique({ where: { id: workOrderId } });
    if (os) {
      await prisma.workOrder.update({
        where: { id: workOrderId },
        data: type === "SERVICO" || type === "MAO_DE_OBRA"
          ? { laborTotal: os.laborTotal + lineTotal }
          : { partsTotal: os.partsTotal + lineTotal },
      });
    }
  }
  await prisma.workOrderEvent.create({ data: { workOrderId, userId: user.id, type: "ITEM", message: `Item adicionado: ${description}` } });
  await recalcOrder(workOrderId);
  revalidatePath(`/os/${workOrderId}`);
  revalidatePath("/estoque");
}

export async function removeWorkOrderItem(itemId: string, _form?: FormData) {
  const user = await currentUser();
  const item = await prisma.workOrderItem.findUnique({ where: { id: itemId } });
  if (!item) return;
  if (item.productId) {
    await prisma.product.update({ where: { id: item.productId }, data: { stock: { increment: item.qty } } });
    await prisma.stockMovement.create({
      data: { productId: item.productId, type: "ENTRADA", qty: item.qty, reason: "Estorno de item da OS", workOrderId: item.workOrderId, userId: user.id },
    });
  }
  const lineTotal = item.qty * item.unitPrice;
  if (lineTotal > 0) {
    const os = await prisma.workOrder.findUnique({ where: { id: item.workOrderId } });
    if (os) {
      await prisma.workOrder.update({
        where: { id: item.workOrderId },
        data: item.type === "SERVICO" || item.type === "MAO_DE_OBRA"
          ? { laborTotal: Math.max(0, os.laborTotal - lineTotal) }
          : { partsTotal: Math.max(0, os.partsTotal - lineTotal) },
      });
    }
  }
  await prisma.workOrderItem.delete({ where: { id: itemId } });
  await recalcOrder(item.workOrderId);
  revalidatePath(`/os/${item.workOrderId}`);
}

export async function addOsPhoto(formData: FormData) {
  await currentUser();
  const workOrderId = formStr(formData, "workOrderId");
  const kind = formStr(formData, "kind") || "MEDICAO";
  const file = formData.get("file");
  if (!workOrderId || !(file instanceof File) || file.size === 0) throw new Error("Selecione uma foto.");
  if (file.size > 3_500_000) throw new Error("Foto grande demais (máx. 3,5 MB).");
  const count = await prisma.workOrderPhoto.count({ where: { workOrderId } });
  if (count >= 24) throw new Error("Limite de 24 fotos nesta OS.");
  const data = Buffer.from(await file.arrayBuffer());
  await prisma.workOrderPhoto.create({ data: { workOrderId, kind, mime: file.type || "image/jpeg", data } });
  await prisma.workOrderEvent.create({ data: { workOrderId, type: "FOTO", message: "Foto adicionada à OS." } });
  revalidatePath(`/os/${workOrderId}`);
}

export async function deleteOsPhoto(id: string, _form?: FormData) {
  await currentUser();
  const photo = await prisma.workOrderPhoto.findUnique({ where: { id } });
  if (!photo) return;
  await prisma.workOrderPhoto.delete({ where: { id } });
  revalidatePath(`/os/${photo.workOrderId}`);
}

export async function approveQuoteOnOrder(id: string) {
  await setWorkOrderStatus(id, "APROVADA");
}
