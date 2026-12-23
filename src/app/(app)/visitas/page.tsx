import { Badge, Button, Card, Empty, PageHeader, TableWrap, Td, Th } from "@/components/ui";
import { prisma } from "@/lib/prisma";
import { dateTime } from "@/lib/format";
import { SERVICE_TYPES, VISIT_STATUS } from "@/lib/constants";
import Link from "next/link";

export default async function VisitasPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams;
  const visits = await prisma.visit.findMany({
    where: status ? { status } : {},
    orderBy: [{ scheduledAt: "asc" }, { createdAt: "desc" }],
    include: { customer: true, _count: { select: { photos: true, quotes: true, workOrders: true } } },
  });
  return (
    <div>
      <PageHeader kicker="Campo" title="Visitas e medições" subtitle="Endereço, medidas, observações e fotos do local — depois vira orçamento e OS." actions={<Button href="/visitas/nova">Nova visita</Button>} />
      <div className="mb-4 flex flex-wrap gap-2">
        <Link href="/visitas" className={`rounded-full px-3 py-1 text-xs font-semibold ${!status ? "bg-brass text-white" : "bg-paper-2 text-ink"}`}>Todas</Link>
        {Object.entries(VISIT_STATUS).map(([k, v]) => (
          <Link key={k} href={`/visitas?status=${k}`} className={`rounded-full px-3 py-1 text-xs font-semibold ${status === k ? "bg-brass text-white" : "bg-paper-2 text-ink"}`}>{v}</Link>
        ))}
      </div>
      <Card pad={false}>
        {visits.length === 0 ? (
          <Empty title="Nenhuma visita" text="Agende a primeira visita de medição." action={<Button href="/visitas/nova">Nova visita</Button>} />
        ) : (
          <TableWrap>
            <thead><tr><Th>Visita</Th><Th>Cliente</Th><Th>Serviço / medidas</Th><Th>Local</Th><Th>Quando</Th><Th>Status</Th></tr></thead>
            <tbody>
              {visits.map((v) => (
                <tr key={v.id} className="hover:bg-paper/50">
                  <Td><Link href={`/visitas/${v.id}`} className="font-semibold hover:underline">{v.number}</Link><span className="block text-xs text-muted">{v._count.photos} foto(s)</span></Td>
                  <Td>{v.customer.name}<span className="block text-xs text-muted">{v.customer.phone || ""}</span></Td>
                  <Td>{SERVICE_TYPES[v.serviceType as keyof typeof SERVICE_TYPES] || v.serviceType}<span className="block text-xs text-muted">{v.measurements || ""}</span></Td>
                  <Td className="max-w-56">{v.address || "—"}</Td>
                  <Td>{v.scheduledAt ? dateTime(v.scheduledAt) : "sem data"}</Td>
                  <Td><Badge color={v.status === "REALIZADA" ? "emerald" : v.status === "CANCELADA" ? "zinc" : "amber"}>{VISIT_STATUS[v.status as keyof typeof VISIT_STATUS] || v.status}</Badge></Td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
        )}
      </Card>
    </div>
  );
}
