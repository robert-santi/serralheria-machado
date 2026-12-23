import { prisma } from "@/lib/prisma";
// Total da OS = material (partsTotal) + mão de obra (laborTotal) - desconto.
// Os dois valores são digitados manualmente (sem cálculo fixo automático);
// itens da OS descrevem o escopo e podem dar baixa opcional no estoque.
export async function recalcOrder(id: string) {
  const os = await prisma.workOrder.findUnique({ where: { id }, include: { payments: true } });
  if (!os) return;
  const total = Math.max(0, os.partsTotal + os.laborTotal - os.discount);
  const paid = os.payments.filter((p) => p.status === "PAGO").reduce((s, p) => s + p.amount, 0);
  const paymentStatus = paid <= 0 ? "PENDENTE" : paid + 0.009 >= total ? "PAGO" : "PARCIAL";
  await prisma.workOrder.update({ where: { id }, data: { total, paymentStatus } });
}
