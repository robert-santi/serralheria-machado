import { notFound } from "next/navigation";
import Link from "next/link";
import { Button, Card, Field, Input, PageHeader, Select, Textarea, Badge } from "@/components/ui";
import { prisma } from "@/lib/prisma";
import { SERVICE_TYPES, VISIT_STATUS } from "@/lib/constants";
import { dateTime, phone } from "@/lib/format";
import { updateVisit, setVisitStatus } from "@/lib/actions/serralheria";
import { VisitPhotos } from "@/components/os-photos";

export default async function VisitaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const v = await prisma.visit.findUnique({
    where: { id },
    include: { customer: true, photos: { select: { id: true, kind: true }, orderBy: { createdAt: "desc" } }, quotes: true, workOrders: true },
  });
  if (!v) notFound();
  return (
    <div>
      <PageHeader
        kicker="Visita / medição"
        title={v.number}
        subtitle={`${v.customer.name} · ${SERVICE_TYPES[v.serviceType as keyof typeof SERVICE_TYPES] || v.serviceType}${v.scheduledAt ? ` · ${dateTime(v.scheduledAt)}` : ""}`}
        actions={<><Button href="/visitas" variant="outline">Voltar</Button><Button href={`/orcamentos/novo?visita=${v.id}`}>Gerar orçamento</Button><Button href={`/os/nova?visita=${v.id}`} variant="secondary">Abrir OS</Button></>}
      />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Badge color={v.status === "REALIZADA" ? "emerald" : v.status === "CANCELADA" ? "zinc" : "amber"}>{VISIT_STATUS[v.status as keyof typeof VISIT_STATUS] || v.status}</Badge>
        <form action={setVisitStatus.bind(null, v.id, "REALIZADA")}><Button size="sm" variant="outline">Marcar realizada</Button></form>
        <form action={setVisitStatus.bind(null, v.id, "AGENDADA")}><Button size="sm" variant="outline">Reagendar (agendada)</Button></form>
        <form action={setVisitStatus.bind(null, v.id, "CANCELADA")}><Button size="sm" variant="danger">Cancelar</Button></form>
        {v.quotes.map((q) => (<Link key={q.id} href={`/orcamentos/${q.id}`} className="text-xs font-semibold text-brass hover:underline">Orçamento {q.number}</Link>))}
        {v.workOrders.map((o) => (<Link key={o.id} href={`/os/${o.id}`} className="text-xs font-semibold text-brass hover:underline">OS {o.number}</Link>))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.16em] text-muted">Dados da medição</p>
          <p className="mb-3 text-sm">Cliente: <Link href={`/clientes/${v.customer.id}`} className="font-semibold hover:underline">{v.customer.name}</Link> · {phone(v.customer.phone)}</p>
          <form action={updateVisit} className="grid gap-3 sm:grid-cols-2">
            <input type="hidden" name="id" value={v.id} />
            <Field label="Tipo de serviço">
              <Select name="serviceType" defaultValue={v.serviceType}>
                {Object.entries(SERVICE_TYPES).map(([k, val]) => (<option key={k} value={k}>{val}</option>))}
              </Select>
            </Field>
            <Field label="Status">
              <Select name="status" defaultValue={v.status}>
                {Object.entries(VISIT_STATUS).map(([k, val]) => (<option key={k} value={k}>{val}</option>))}
              </Select>
            </Field>
            <Field label="Data e hora"><Input type="datetime-local" name="scheduledAt" defaultValue={v.scheduledAt ? v.scheduledAt.toISOString().slice(0, 16) : ""} /></Field>
            <Field label="Medidas"><Input name="measurements" defaultValue={v.measurements || ""} placeholder="Ex.: vão 3,20 m x 2,10 m" /></Field>
            <Field label="Endereço" className="sm:col-span-2"><Input name="address" defaultValue={v.address || ""} /></Field>
            <Field label="Material previsto" className="sm:col-span-2"><Input name="material" defaultValue={v.material || ""} /></Field>
            <Field label="Observações" className="sm:col-span-2"><Textarea name="notes" defaultValue={v.notes || ""} /></Field>
            <div className="sm:col-span-2"><Button type="submit" variant="outline">Salvar medição</Button></div>
          </form>
        </Card>
        <Card><VisitPhotos visitId={v.id} photos={v.photos} /></Card>
      </div>
    </div>
  );
}
