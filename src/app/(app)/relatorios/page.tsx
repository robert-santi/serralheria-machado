import { Card, PageHeader, Stat, TableWrap, Td, Th } from "@/components/ui";
import { prisma } from "@/lib/prisma";
import { money } from "@/lib/format";
import { OS_STATUS, SERVICE_TYPES, type OsStatus } from "@/lib/constants";
import { startOfMonth, subMonths } from "date-fns";
import { guardArea } from "@/lib/actions/helpers";

export default async function RelatoriosPage() {
  await guardArea("/relatorios");
  const now = new Date();
  const m0 = startOfMonth(now);
  const m1 = startOfMonth(subMonths(now, 1));
  const [
    byStatus,
    payments0,
    payments1,
    topServices,
    techs,
    avg,
  ] = await Promise.all([
    prisma.workOrder.groupBy({ by: ["status"], _count: true }),
    prisma.payment.aggregate({ _sum: { amount: true }, where: { status: "PAGO", paidAt: { gte: m0 } } }),
    prisma.payment.aggregate({
      _sum: { amount: true },
      where: { status: "PAGO", paidAt: { gte: m1, lt: m0 } },
    }),
    prisma.workOrder.groupBy({
      by: ["serviceType"],
      _count: true,
      _sum: { total: true },
      orderBy: { _count: { serviceType: "desc" } },
      take: 8,
    }),
    prisma.employee.findMany({
      orderBy: { name: "asc" },
      include: { entries: true },
    }),
    prisma.workOrder.findMany({
      where: { finishedAt: { not: null }, startedAt: { not: null } },
      select: { startedAt: true, finishedAt: true, total: true },
    }),
  ]);

  const hours =
    avg.length === 0
      ? 0
      : avg.reduce((s, o) => s + (o.finishedAt!.getTime() - o.startedAt!.getTime()) / 36e5, 0) /
        avg.length;

  return (
    <div>
      <PageHeader
        kicker="Gestão"
        title="Relatórios"
        subtitle="Desempenho da serralheria, tipos de serviço e pagamentos a funcionários."
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Faturamento este mês" value={money(payments0._sum.amount || 0)} tone="brass" />
        <Stat label="Mês anterior" value={money(payments1._sum.amount || 0)} />
        <Stat label="Tempo médio produção→pronta" value={`${hours.toFixed(1)} h`} hint={`${avg.length} OS concluídas`} />
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card pad={false}>
          <div className="px-5 py-4 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
            OS por status
          </div>
          <TableWrap>
            <thead>
              <tr>
                <Th>Status</Th>
                <Th>Qtd</Th>
              </tr>
            </thead>
            <tbody>
              {byStatus.map((s) => (
                <tr key={s.status}>
                  <Td>{OS_STATUS[s.status as OsStatus]?.label || s.status}</Td>
                  <Td>{s._count}</Td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
        </Card>
        <Card pad={false}>
          <div className="px-5 py-4 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
            Tipos de serviço mais feitos
          </div>
          <TableWrap>
            <thead>
              <tr>
                <Th>Serviço</Th>
                <Th>Qtd</Th>
              </tr>
            </thead>
            <tbody>
              {topServices.map((s) => (
                <tr key={s.serviceType}>
                  <Td>{SERVICE_TYPES[s.serviceType as keyof typeof SERVICE_TYPES] || s.serviceType}</Td>
                  <Td>{s._count} · {money(s._sum.total || 0)}</Td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
        </Card>
      </div>
      <Card pad={false} className="mt-4">
        <div className="px-5 py-4 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
          Funcionários
        </div>
        <TableWrap>
          <thead>
            <tr>
              <Th>Funcionário</Th>
              <Th>Serviços lançados</Th>
              <Th>Pago / em aberto</Th>
            </tr>
          </thead>
          <tbody>
            {techs.map((t) => (
              <tr key={t.id}>
                <Td className="font-medium">{t.name}</Td>
                <Td>{t.entries.length}</Td>
                <Td>{money(t.entries.filter((e) => e.paid).reduce((s, e) => s + e.amount, 0))} / {money(t.entries.filter((e) => !e.paid).reduce((s, e) => s + e.amount, 0))}</Td>
              </tr>
            ))}
          </tbody>
        </TableWrap>
      </Card>
    </div>
  );
}
