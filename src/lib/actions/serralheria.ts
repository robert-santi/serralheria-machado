"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { currentUser, formNum, formOpt, formStr, nextNumber } from "./helpers";
import { DEFAULT_CONTRACT_CLAUSES } from "@/lib/contract-default";

// ---------- Visitas / medições ----------
export async function createVisit(formData: FormData) {
  await currentUser();
  let customerId = formStr(formData, "customerId");
  if (customerId === "__new__" || !customerId) {
    const name = formStr(formData, "newCustomerName");
    if (!name) throw new Error("Cliente obrigatório (ou nome do novo cliente).");
    const created = await prisma.customer.create({
      data: { type: formStr(formData, "newCustomerType") || "PF", name, document: formStr(formData, "newCustomerDocument") || "", phone: formOpt(formData, "newCustomerPhone"), whatsapp: formOpt(formData, "newCustomerPhone") },
    });
    customerId = created.id;
  }
  const number = await nextNumber("visit");
  const visit = await prisma.visit.create({
    data: {
      number,
      customerId,
      status: formStr(formData, "status") || "AGENDADA",
      serviceType: formStr(formData, "serviceType") || "OUTRO",
      scheduledAt: formStr(formData, "scheduledAt") ? new Date(formStr(formData, "scheduledAt")) : null,
      address: formOpt(formData, "address"),
      measurements: formOpt(formData, "measurements"),
      material: formOpt(formData, "material"),
      notes: formOpt(formData, "notes"),
    },
  });
  revalidatePath("/visitas");
  redirect(`/visitas/${visit.id}`);
}

export async function updateVisit(formData: FormData) {
  await currentUser();
  const id = formStr(formData, "id");
  await prisma.visit.update({
    where: { id },
    data: {
      status: formStr(formData, "status") || "AGENDADA",
      serviceType: formStr(formData, "serviceType") || "OUTRO",
      scheduledAt: formStr(formData, "scheduledAt") ? new Date(formStr(formData, "scheduledAt")) : null,
      address: formOpt(formData, "address"),
      measurements: formOpt(formData, "measurements"),
      material: formOpt(formData, "material"),
      notes: formOpt(formData, "notes"),
    },
  });
  revalidatePath("/visitas");
  revalidatePath(`/visitas/${id}`);
}

export async function setVisitStatus(id: string, status: string, _form?: FormData) {
  await currentUser();
  await prisma.visit.update({ where: { id }, data: { status } });
  revalidatePath("/visitas");
  revalidatePath(`/visitas/${id}`);
}

export async function addVisitPhoto(formData: FormData) {
  await currentUser();
  const visitId = formStr(formData, "visitId");
  const file = formData.get("file");
  if (!visitId || !(file instanceof File) || file.size === 0) throw new Error("Selecione uma foto.");
  if (file.size > 3_500_000) throw new Error("Foto grande demais (máx. 3,5 MB).");
  const count = await prisma.visitPhoto.count({ where: { visitId } });
  if (count >= 24) throw new Error("Limite de 24 fotos nesta visita.");
  const data = Buffer.from(await file.arrayBuffer());
  await prisma.visitPhoto.create({ data: { visitId, kind: formStr(formData, "kind") || "MEDICAO", mime: file.type || "image/jpeg", data } });
  revalidatePath(`/visitas/${visitId}`);
}

export async function deleteVisitPhoto(id: string, _form?: FormData) {
  await currentUser();
  const photo = await prisma.visitPhoto.findUnique({ where: { id } });
  if (!photo) return;
  await prisma.visitPhoto.delete({ where: { id } });
  revalidatePath(`/visitas/${photo.visitId}`);
}

// ---------- Funcionários ----------
export async function upsertEmployee(formData: FormData) {
  await currentUser();
  const id = formStr(formData, "id");
  const data = {
    name: formStr(formData, "name"),
    document: formOpt(formData, "document"),
    phone: formOpt(formData, "phone"),
    jobTitle: formOpt(formData, "jobTitle"),
    services: formOpt(formData, "services"),
    notes: formOpt(formData, "notes"),
    active: formStr(formData, "active") !== "false",
  };
  if (!data.name) throw new Error("Nome do funcionário obrigatório.");
  if (id) await prisma.employee.update({ where: { id }, data });
  else await prisma.employee.create({ data });
  revalidatePath("/equipe");
  redirect("/equipe");
}

export async function setEmployeeActive(id: string, active: boolean, _form?: FormData) {
  await currentUser();
  await prisma.employee.update({ where: { id }, data: { active } });
  revalidatePath("/equipe");
}

export async function addEmployeeEntry(formData: FormData) {
  await currentUser();
  const employeeId = formStr(formData, "employeeId");
  const description = formStr(formData, "description");
  const amount = formNum(formData, "amount");
  if (!employeeId || !description) throw new Error("Funcionário e descrição do serviço obrigatórios.");
  await prisma.employeeEntry.create({
    data: {
      employeeId,
      workOrderId: formOpt(formData, "workOrderId"),
      description,
      amount,
      date: formStr(formData, "date") ? new Date(formStr(formData, "date")) : new Date(),
    },
  });
  revalidatePath("/equipe");
}

export async function deleteEmployeeEntry(id: string, _form?: FormData) {
  await currentUser();
  const entry = await prisma.employeeEntry.findUnique({ where: { id } });
  if (!entry || entry.paid) return;
  await prisma.employeeEntry.delete({ where: { id } });
  revalidatePath("/equipe");
}

// Gera recibo de pagamento do funcionário a partir dos serviços em aberto
// selecionados (ou todos os em aberto, se nenhum marcado).
export async function createEmployeeReceipt(formData: FormData) {
  await currentUser();
  const employeeId = formStr(formData, "employeeId");
  if (!employeeId) throw new Error("Selecione o funcionário.");
  const selected = formData.getAll("entryIds").map(String).filter(Boolean);
  const entries = await prisma.employeeEntry.findMany({
    where: { employeeId, paid: false, ...(selected.length ? { id: { in: selected } } : {}) },
    orderBy: { date: "asc" },
  });
  if (entries.length === 0) throw new Error("Nenhum serviço em aberto para este funcionário.");
  const total = entries.reduce((s, e) => s + e.amount, 0);
  const number = await nextNumber("receipt");
  const receipt = await prisma.employeeReceipt.create({
    data: { number, employeeId, total, method: formStr(formData, "method") || "PIX", notes: formOpt(formData, "notes") },
  });
  for (const e of entries) {
    await prisma.employeeEntry.update({ where: { id: e.id }, data: { paid: true, receiptId: receipt.id } });
  }
  // Pagamento ao funcionário também aparece no caixa aberto como saída.
  const reg = await prisma.cashRegister.findFirst({ where: { status: "ABERTO" }, orderBy: { openedAt: "desc" } });
  if (reg && total > 0) {
    const user = await currentUser();
    await prisma.cashMovement.create({
      data: { registerId: reg.id, userId: user.id, type: "SANGRIA", method: receipt.method, amount: total, notes: `Pagamento funcionário ${number}` },
    });
  }
  revalidatePath("/equipe");
  revalidatePath("/caixa");
  redirect(`/equipe?recibo=${receipt.id}`);
}

// ---------- Contratos ----------
export async function createContract(formData: FormData) {
  await currentUser();
  const quoteId = formOpt(formData, "quoteId");
  const workOrderId = formOpt(formData, "workOrderId");
  let customerId = formStr(formData, "customerId");
  let total = formNum(formData, "total");
  let downPaymentPercent = formNum(formData, "downPaymentPercent");
  let serviceDescription = formOpt(formData, "serviceDescription");
  if (quoteId) {
    const q = await prisma.quote.findUnique({ where: { id: quoteId }, include: { items: true } });
    if (q) {
      customerId = customerId || q.customerId;
      if (!total) total = q.total;
      if (!downPaymentPercent) downPaymentPercent = q.downPaymentPercent;
      serviceDescription = serviceDescription || [q.items.map((i) => `${i.qty} ${i.unit} - ${i.description}`).join("\n"), q.notes, q.measurements ? `Medidas: ${q.measurements}` : "", q.material ? `Material: ${q.material}` : "", q.installAddress ? `Local: ${q.installAddress}` : ""].filter(Boolean).join("\n");
    }
  }
  if (workOrderId) {
    const os = await prisma.workOrder.findUnique({ where: { id: workOrderId } });
    if (os) {
      customerId = customerId || os.customerId;
      if (!total) total = os.total;
      if (!downPaymentPercent) downPaymentPercent = os.downPaymentPercent;
      serviceDescription = serviceDescription || [os.reportedIssue, os.measurements ? `Medidas: ${os.measurements}` : "", os.material ? `Material: ${os.material}` : "", os.installAddress ? `Local: ${os.installAddress}` : ""].filter(Boolean).join("\n");
    }
  }
  if (!customerId) throw new Error("Cliente obrigatório para o contrato.");
  const settings = await prisma.settings.findUnique({ where: { id: "main" } });
  const number = await nextNumber("contract");
  const contract = await prisma.contract.create({
    data: {
      number,
      customerId,
      quoteId,
      workOrderId,
      title: formStr(formData, "title") || "Contrato de prestação de serviços de serralheria",
      serviceDescription,
      clauses: formStr(formData, "clauses") || settings?.contractClauses || DEFAULT_CONTRACT_CLAUSES,
      total,
      downPaymentPercent: downPaymentPercent || settings?.defaultDownPaymentPercent || 60,
      deadline: formOpt(formData, "deadline"),
      status: "RASCUNHO",
    },
  });
  revalidatePath("/contratos");
  redirect(`/contratos/${contract.id}`);
}

export async function updateContract(formData: FormData) {
  await currentUser();
  const id = formStr(formData, "id");
  const status = formStr(formData, "status") || "RASCUNHO";
  await prisma.contract.update({
    where: { id },
    data: {
      title: formStr(formData, "title") || "Contrato de prestação de serviços de serralheria",
      serviceDescription: formOpt(formData, "serviceDescription"),
      clauses: formStr(formData, "clauses"),
      total: formNum(formData, "total"),
      downPaymentPercent: formNum(formData, "downPaymentPercent") || 60,
      deadline: formOpt(formData, "deadline"),
      status,
      signedAt: status === "ASSINADO" ? new Date() : undefined,
    },
  });
  revalidatePath("/contratos");
  revalidatePath(`/contratos/${id}`);
}

export async function setContractStatus(id: string, status: string, _form?: FormData) {
  await currentUser();
  await prisma.contract.update({ where: { id }, data: { status, signedAt: status === "ASSINADO" ? new Date() : undefined } });
  revalidatePath("/contratos");
  revalidatePath(`/contratos/${id}`);
}
