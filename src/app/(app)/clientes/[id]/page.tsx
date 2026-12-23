import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Button, Card, PageHeader, Badge } from "@/components/ui";
import { CustomerForm } from "@/components/forms/simple-forms";
import { RecordActions } from "@/components/record-actions";
import { deleteCustomer, setCustomerActive } from "@/lib/actions/customers";
import { StatusBadge } from "@/components/status-badge";
import { dateTime, documentBr, money, phone, waLink } from "@/lib/format";
import { SERVICE_TYPES, VISIT_STATUS } from "@/lib/constants";

export default async function ClientePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const c = await prisma.customer.findUnique({
    where: { id },
    include: {
      visits: { orderBy: { createdAt: "desc" } },
      quotes: { orderBy: { createdAt: "desc" } },
      contracts: { orderBy: { createdAt: "desc" } },
      workOrders: { orderBy: { createdAt: "desc" } },
      payments: { orderBy: { createdAt: "desc" }, take: 10 },
    },
  });
  if (!c) notFound();
  const wa = waLink(c.whatsapp || c.phone);
  const pending = c.payments.filter((p) => p.status === "PENDENTE").reduce((s, p) => s + p.amount, 0);
  return (
    <div>
      <PageHeader
        kicker="Cliente"
        title={c.name}
        subtitle={`${c.type === "PJ" ? "PJ / condomínio" : "PF"} · ${documentBr(c.document)} · ${phone(c.phone)}`}
        actions={
          <>
            <Button href="/clientes" variant="outline">Voltar</Button>
            {wa && (
              <a href={wa} className="inline-flex h-10 items-center rounded-xl bg-ok px-4 text-sm text-white" target="_blank" rel="noreferrer">WhatsApp</a>
            )}
            <Button href="/visitas/nova" variant="secondary">Nova visita</Button>
            <Button href="/os/nova">Nova OS</Button>
          </>
        }
      />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        {!c.active && <Badge color="zinc">Inativo</Badge>}
        <RecordActions active={c.active} inactivate={setCustomerActive.bind(null, c.id, false)} activate={setCustomerActive.bind(null, c.id, true)} destroy={deleteCustomer.bind(null, c.id)} />
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2"><CustomerForm customer={c} /></Card>
        <div className="space-y-4">
          <Card>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">Resumo</p>
            <p className="mt-2 text-sm">{c.email || "sem e-mail"}</p>
            <p className="text-sm text-muted">{[c.street, c.number, c.neighborhood, c.city, c.state].filter(Boolean).join(" · ") || "sem endereço"}</p>
            <p className="mt-2 text-sm">{c.visits.length} visita(s) · {c.quotes.length} orçamento(s) · {c.workOrders.length} OS · {c.contracts.length} contrato(s)</p>
            {pending > 0 && <p className="mt-1 text-sm font-semibold text-warn">Saldo a receber: {money(pending)}</p>}
          </Card>
          <Card>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">Pagamentos recentes</p>
            <ul className="mt-2 space-y-1 text-sm">
              {c.payments.length === 0 && <li className="text-muted">Nenhum</li>}
              {c.payments.map((p) => (
                <li key={p.id}>{dateTime(p.paidAt)} · {p.method} · {money(p.amount)}{p.status === "PENDENTE" ? " (a receber)" : ""}</li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <Card>
          <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">Visitas e medições</p>
          <ul className="divide-y divide-line text-sm">
            {c.visits.map((v) => (
              <li key={v.id} className="flex items-center justify-between py-2">
                <Link href={`/visitas/${v.id}`} className="font-medium hover:underline">{v.number}</Link>
                <span className="text-xs text-muted">{SERVICE_TYPES[v.serviceType as keyof typeof SERVICE_TYPES] || v.serviceType} · {VISIT_STATUS[v.status as keyof typeof VISIT_STATUS] || v.status}</span>
              </li>
            ))}
            {c.visits.length === 0 && <li className="text-muted">Nenhuma visita.</li>}
          </ul>
        </Card>
        <Card>
          <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">Orçamentos e contratos</p>
          <ul className="divide-y divide-line text-sm">
            {c.quotes.map((q) => (
              <li key={q.id} className="flex items-center justify-between py-2">
                <Link href={`/orcamentos/${q.id}`} className="font-medium hover:underline">{q.number}</Link>
                <span>{money(q.total)}</span>
              </li>
            ))}
            {c.contracts.map((ct) => (
              <li key={ct.id} className="flex items-center justify-between py-2">
                <Link href={`/contratos/${ct.id}`} className="font-medium hover:underline">{ct.number}</Link>
                <span>{money(ct.total)}</span>
              </li>
            ))}
            {c.quotes.length + c.contracts.length === 0 && <li className="text-muted">Nada ainda.</li>}
          </ul>
        </Card>
        <Card>
          <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">Histórico de OS</p>
          <ul className="divide-y divide-line">
            {c.workOrders.map((os) => (
              <li key={os.id} className="flex items-center justify-between py-2 text-sm">
                <Link href={`/os/${os.id}`} className="font-medium hover:underline">{os.number}</Link>
                <StatusBadge status={os.status} />
              </li>
            ))}
            {c.workOrders.length === 0 && <li className="text-sm text-muted">Nenhuma OS.</li>}
          </ul>
        </Card>
      </div>
    </div>
  );
}
