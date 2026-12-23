"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { currentUser, formNum, formOpt, formStr, nextNumber } from "./helpers";

// Orçamento manual: custo do material + mão de obra (campos separados,
// digitados) somam o total. Itens livres descrevem o escopo.
export async function createQuote(formData: FormData) {
  const user = await currentUser();
  let customerId = formStr(formData, "customerId");
  if (customerId === "__new__" || !customerId) {
    const name = formStr(formData, "newCustomerName");
    if (!name) throw new Error("Cliente obrigatório (ou nome do novo cliente).");
    const created = await prisma.customer.create({
      data: {
        type: formStr(formData, "newCustomerType") || "PF",
        name,
        document: formStr(formData, "newCustomerDocument") || "",
        phone: formOpt(formData, "newCustomerPhone"),
        whatsapp: formOpt(formData, "newCustomerPhone"),
      },
    });
    customerId = created.id;
  }
  const itemsRaw = formStr(formData, "itemsJson");
  const items = itemsRaw
    ? (JSON.parse(itemsRaw) as { type?: string; description: string; qty?: number; unit?: string; unitPrice?: number; productId?: string | null }[])
        .filter((i) => i.description?.trim())
        .map((i) => ({ type: i.type || "ITEM", description: i.description.trim(), qty: Number(i.qty) || 1, unit: i.unit || "un", unitPrice: Number(i.unitPrice) || 0, productId: i.productId || null }))
    : [];
  const materialCost = formNum(formData, "materialCost");
  const laborCost = formNum(formData, "laborCost");
  const discount = formNum(formData, "discount");
  const settings = await prisma.settings.findUnique({ where: { id: "main" } });
  const total = Math.max(0, materialCost + laborCost - discount);
  const number = await nextNumber("quote");
  const q = await prisma.quote.create({
    data: {
      number,
      customerId,
      workOrderId: formOpt(formData, "workOrderId"),
      visitId: formOpt(formData, "visitId"),
      userId: user.id,
      status: "RASCUNHO",
      serviceType: formStr(formData, "serviceType") || "OUTRO",
      measurements: formOpt(formData, "measurements"),
      material: formOpt(formData, "material"),
      installAddress: formOpt(formData, "installAddress"),
      materialCost,
      laborCost,
      downPaymentPercent: formNum(formData, "downPaymentPercent") || settings?.defaultDownPaymentPercent || 60,
      notes: formOpt(formData, "notes"),
      discount,
      total,
      validUntil: formStr(formData, "validUntil") ? new Date(formStr(formData, "validUntil")) : new Date(Date.now() + 15 * 86400000),
      items: { create: items },
    },
  });
  revalidatePath("/orcamentos");
  redirect(`/orcamentos/${q.id}`);
}

export async function updateQuote(formData: FormData) {
  await currentUser();
  const id = formStr(formData, "id");
  const materialCost = formNum(formData, "materialCost");
  const laborCost = formNum(formData, "laborCost");
  const discount = formNum(formData, "discount");
  await prisma.quote.update({
    where: { id },
    data: {
      serviceType: formStr(formData, "serviceType") || "OUTRO",
      measurements: formOpt(formData, "measurements"),
      material: formOpt(formData, "material"),
      installAddress: formOpt(formData, "installAddress"),
      materialCost,
      laborCost,
      discount,
      total: Math.max(0, materialCost + laborCost - discount),
      downPaymentPercent: formNum(formData, "downPaymentPercent") || 60,
      notes: formOpt(formData, "notes"),
      validUntil: formStr(formData, "validUntil") ? new Date(formStr(formData, "validUntil")) : null,
    },
  });
  revalidatePath("/orcamentos");
  revalidatePath(`/orcamentos/${id}`);
}

export async function setQuoteStatus(id: string, status: string, _form?: FormData) {
  const user = await currentUser();
  const q = await prisma.quote.update({ where: { id }, data: { status } });
  if (status === "APROVADO" && q.workOrderId) {
    await prisma.workOrder.update({ where: { id: q.workOrderId }, data: { status: "APROVADA", approvedAt: new Date() } });
    await prisma.workOrderEvent.create({
      data: { workOrderId: q.workOrderId, userId: user.id, type: "ORCAMENTO", message: `Orçamento ${q.number} aprovado.` },
    });
  }
  revalidatePath("/orcamentos");
  revalidatePath(`/orcamentos/${id}`);
  if (q.workOrderId) revalidatePath(`/os/${q.workOrderId}`);
}

export async function convertQuoteToOrder(id: string, _form?: FormData) {
  const user = await currentUser();
  const q = await prisma.quote.findUnique({ where: { id }, include: { items: true } });
  if (!q) throw new Error("Orçamento não encontrado.");
  if (q.workOrderId) redirect(`/os/${q.workOrderId}`);
  if (q.status !== "APROVADO") throw new Error("Só orçamento aprovado pode virar OS.");
  const number = await nextNumber("os");
  const os = await prisma.workOrder.create({
    data: {
      number,
      customerId: q.customerId,
      attendantId: user.id,
      status: "APROVADA",
      approvedAt: new Date(),
      serviceType: q.serviceType,
      measurements: q.measurements,
      material: q.material,
      installAddress: q.installAddress,
      visitId: q.visitId,
      reportedIssue: [q.items.map((i) => `${i.qty} ${i.unit} - ${i.description}`).join("\n"), q.notes].filter(Boolean).join("\n") || `Serviço do orçamento ${q.number}`,
      laborTotal: q.laborCost,
      partsTotal: q.materialCost,
      discount: q.discount,
      total: q.total,
      downPaymentPercent: q.downPaymentPercent,
      paymentStatus: "PENDENTE",
      items: {
        create: q.items.map((i) => ({ type: i.type, description: i.description, productId: null, qty: i.qty, unitPrice: 0, cost: 0 })),
      },
      events: { create: { userId: user.id, type: "CRIADA", message: `OS gerada a partir do orçamento ${q.number} aprovado.` } },
    },
  });
  await prisma.quote.update({ where: { id }, data: { workOrderId: os.id, status: "APROVADO" } });
  revalidatePath("/os");
  revalidatePath("/orcamentos");
  revalidatePath(`/orcamentos/${id}`);
  redirect(`/os/${os.id}`);
}
