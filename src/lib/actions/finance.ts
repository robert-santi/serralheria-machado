"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { currentUser, formNum, formOpt, formStr, requireFinance } from "./helpers";
import { recalcOrder } from "@/lib/order-totals";

// Pagamento de OS/orçamento: entrada (padrão 60%), saldo ou parcela.
// status PAGO entra no caixa aberto (movimento RECEBIMENTO_OS);
// status PENDENTE é o saldo/parcela a receber, com vencimento opcional.
export async function registerPayment(formData: FormData) {
  const user = await currentUser();
  const workOrderId = formOpt(formData, "workOrderId");
  const invoiceId = formOpt(formData, "invoiceId");
  let customerId = formOpt(formData, "customerId");
  const amount = formNum(formData, "amount");
  const method = formStr(formData, "method") || "PIX";
  const kind = formStr(formData, "kind") || "AVULSO";
  const status = formStr(formData, "status") === "PENDENTE" ? "PENDENTE" : "PAGO";
  if (amount <= 0) throw new Error("Valor inválido.");
  if (workOrderId && !customerId) {
    const os = await prisma.workOrder.findUnique({ where: { id: workOrderId }, select: { customerId: true, number: true } });
    customerId = os?.customerId ?? null;
  }
  const payment = await prisma.payment.create({
    data: {
      customerId,
      workOrderId,
      invoiceId,
      userId: user.id,
      method,
      amount,
      kind,
      installments: formNum(formData, "installments") || 1,
      status,
      dueDate: formStr(formData, "dueDate") ? new Date(formStr(formData, "dueDate")) : null,
      notes: formOpt(formData, "notes"),
      paidAt: formStr(formData, "paidAt") ? new Date(formStr(formData, "paidAt")) : new Date(),
    },
  });
  if (status === "PAGO") {
    const reg = await prisma.cashRegister.findFirst({ where: { status: "ABERTO" }, orderBy: { openedAt: "desc" } });
    if (reg) {
      await prisma.cashMovement.create({
        data: {
          registerId: reg.id,
          userId: user.id,
          type: "RECEBIMENTO_OS",
          method,
          amount,
          notes: `Recebimento ${kind.toLowerCase()}${workOrderId ? " de OS" : ""} (${payment.id.slice(-6)})`,
        },
      });
    }
  }
  if (workOrderId) {
    await recalcOrder(workOrderId);
    await prisma.workOrderEvent.create({
      data: {
        workOrderId,
        userId: user.id,
        type: "PAGAMENTO",
        message: `${status === "PAGO" ? "Pagamento" : "Saldo/parcela a receber"} de ${amount.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })} via ${method} (${kind.toLowerCase()}).`,
      },
    });
    revalidatePath(`/os/${workOrderId}`);
  }
  revalidatePath("/financeiro");
  revalidatePath("/caixa");
  revalidatePath("/notas");
}

// Baixa de saldo/parcela pendente: vira PAGO e entra no caixa aberto.
export async function settlePendingPayment(id: string, formData: FormData) {
  const user = await currentUser();
  const method = formStr(formData, "method") || "PIX";
  const payment = await prisma.payment.findUnique({ where: { id } });
  if (!payment || payment.status !== "PENDENTE") throw new Error("Lançamento pendente não encontrado.");
  await prisma.payment.update({ where: { id }, data: { status: "PAGO", method, paidAt: new Date() } });
  const reg = await prisma.cashRegister.findFirst({ where: { status: "ABERTO" }, orderBy: { openedAt: "desc" } });
  if (reg) {
    await prisma.cashMovement.create({
      data: { registerId: reg.id, userId: user.id, type: "RECEBIMENTO_OS", method, amount: payment.amount, notes: `Baixa de saldo/parcela (${payment.id.slice(-6)})` },
    });
  }
  if (payment.workOrderId) {
    await recalcOrder(payment.workOrderId);
    revalidatePath(`/os/${payment.workOrderId}`);
  }
  revalidatePath("/financeiro");
  revalidatePath("/caixa");
}

export async function deletePayment(id: string, _form?: FormData) {
  await currentUser();
  const payment = await prisma.payment.findUnique({ where: { id } });
  if (!payment) return;
  await prisma.payment.delete({ where: { id } });
  if (payment.workOrderId) {
    await recalcOrder(payment.workOrderId);
    revalidatePath(`/os/${payment.workOrderId}`);
  }
  revalidatePath("/financeiro");
  revalidatePath("/caixa");
}

export async function upsertPayable(formData: FormData) {
  await requireFinance();
  const id = formStr(formData, "id");
  const data = {
    supplierId: formOpt(formData, "supplierId"),
    description: formStr(formData, "description"),
    amount: formNum(formData, "amount"),
    dueDate: new Date(formStr(formData, "dueDate") || Date.now()),
    notes: formOpt(formData, "notes"),
  };
  if (!data.description || !data.amount) throw new Error("Descrição e valor obrigatórios.");
  if (id) await prisma.payable.update({ where: { id }, data });
  else await prisma.payable.create({ data });
  revalidatePath("/financeiro");
}

export async function payPayable(id: string, _form?: FormData) {
  await requireFinance();
  await prisma.payable.update({ where: { id }, data: { status: "PAGO", paidAt: new Date() } });
  revalidatePath("/financeiro");
}
