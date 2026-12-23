import { notFound } from "next/navigation";
import { PrintFormatButton } from "@/components/print-format-button";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Button, Card, PageHeader } from "@/components/ui";
import { PayBadge, PriorityBadge, StatusBadge } from "@/components/status-badge";
import { AddItemForm, IssueInvoiceButton, OsMetaForm, PaymentForm, RemoveItemButton, StatusPipeline } from "@/components/forms/os-detail";
import { CONDITION_FIELDS, DAMAGE_FIELDS, PAYMENT_KINDS, PAYMENT_METHODS, SERVICE_TYPES } from "@/lib/constants";
import { dateOnly, dateTime, documentBr, money, phone, waLink } from "@/lib/format";
import { OsPhotos } from "@/components/os-photos";
import { createContract } from "@/lib/actions/serralheria";
import { settlePendingPayment, deletePayment } from "@/lib/actions/finance";

export default async function OsDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const os = await prisma.workOrder.findUnique({
    where: { id },
    include: {
      customer: true,
      technician: true,
      attendant: true,
      visit: true,
      items: true,
      events: { include: { user: true }, orderBy: { createdAt: "desc" } },
      payments: { orderBy: { createdAt: "desc" } },
      invoices: true,
      quotes: true,
      contracts: true,
      photos: { select: { id: true, kind: true }, orderBy: { createdAt: "desc" } },
    },
  });
  if (!os) notFound();
  const [techs, products, services] = await Promise.all([
    prisma.user.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
    prisma.product.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
    prisma.service.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
  ]);
  const paid = os.payments.filter((p) => p.status === "PAGO").reduce((s, p) => s + p.amount, 0);
  const pending = os.payments.filter((p) => p.status === "PENDENTE");
  const balance = Math.max(0, os.total - paid);
  const downSuggested = Math.max(0, Math.min(balance, (os.total * os.downPaymentPercent) / 100 - paid));
  let checklist: Record<string, boolean> = {};
  try { checklist = os.conditionChecklist ? JSON.parse(os.conditionChecklist) : {}; } catch { checklist = {}; }
  const serviceLabel = SERVICE_TYPES[os.serviceType as keyof typeof SERVICE_TYPES] || os.serviceType;
  const wa = waLink(
    os.customer.whatsapp || os.customer.phone,
    `Olá ${os.customer.name.split(" ")[0]}, aqui é da Serralheria Machado. Sobre a ${os.number} (${serviceLabel}).`
  );

  return (
    <div>
      <PageHeader
        kicker="Ordem de serviço"
        title={os.number}
        subtitle={`${os.customer.name} · ${serviceLabel}${os.measurements ? ` · ${os.measurements}` : ""}`}
        actions={
          <>
            <Button href="/os" variant="outline">Voltar</Button>
            <PrintFormatButton href={`/api/pdf/os/${os.id}`} label="Imprimir OS" />
            {wa && (
              <a href={wa} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center rounded-xl bg-ok px-4 text-sm font-medium text-white">WhatsApp</a>
            )}
          </>
        }
      />
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <StatusBadge status={os.status} />
        <PriorityBadge priority={os.priority} />
        <PayBadge status={os.paymentStatus} />
        <span className="text-xs text-muted">Aberta {dateTime(os.createdAt)}</span>
        {os.visit && <Link href={`/visitas/${os.visit.id}`} className="text-xs font-semibold text-brass hover:underline">Visita {os.visit.number}</Link>}
        {os.quotes.map((q) => (
          <Link key={q.id} href={`/orcamentos/${q.id}`} className="text-xs font-semibold text-brass hover:underline">Orçamento {q.number}</Link>
        ))}
      </div>
      <Card className="mb-5">
        <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">Fluxo: visita → orçamento → aprovação → produção → instalação</p>
        <StatusPipeline id={os.id} current={os.status} />
      </Card>

      <div className="grid gap-4 xl:grid-cols-3">
        <div className="space-y-4 xl:col-span-2">
          <Card><OsPhotos workOrderId={os.id} photos={os.photos} /></Card>
          <Card>
            <p className="mb-4 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">Dados do serviço</p>
            <OsMetaForm os={os} techs={techs} />
          </Card>
          <Card>
            <p className="mb-4 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">Itens, material e mão de obra</p>
            <ul className="mb-4 divide-y divide-line">
              {os.items.length === 0 && <li className="py-2 text-sm text-muted">Nenhum item ainda. A baixa de estoque é opcional, item a item.</li>}
              {os.items.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <div>
                    <p className="font-medium">{item.type === "SERVICO" ? "Mão de obra" : item.type === "MATERIAL" ? "Material" : "Item"} · {item.description}</p>
                    <p className="text-xs text-muted">{item.qty} × {money(item.unitPrice)}{item.productId ? " · com baixa de estoque" : ""}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-semibold">{money(item.qty * item.unitPrice)}</span>
                    <RemoveItemButton id={item.id} />
                  </div>
                </li>
              ))}
            </ul>
            <AddItemForm workOrderId={os.id} products={products} services={services} />
            <div className="mt-4 grid grid-cols-2 gap-2 border-t border-line pt-4 text-sm sm:grid-cols-4">
              <div><p className="text-xs text-muted">Material</p><p className="font-semibold">{money(os.partsTotal)}</p></div>
              <div><p className="text-xs text-muted">Mão de obra</p><p className="font-semibold">{money(os.laborTotal)}</p></div>
              <div><p className="text-xs text-muted">Desconto</p><p className="font-semibold">{money(os.discount)}</p></div>
              <div><p className="text-xs text-muted">Total</p><p className="display text-2xl">{money(os.total)}</p></div>
            </div>
          </Card>
          <Card>
            <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">Linha do tempo</p>
            <ol className="space-y-3">
              {os.events.map((e) => (
                <li key={e.id} className="border-l-2 border-brass/40 pl-3 text-sm">
                  <p className="font-medium">{e.message}</p>
                  <p className="text-xs text-muted">{e.user?.name || "Sistema"} · {dateTime(e.createdAt)}</p>
                </li>
              ))}
            </ol>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">Cliente</p>
            <Link href={`/clientes/${os.customer.id}`} className="mt-2 block font-semibold hover:underline">{os.customer.name}</Link>
            <p className="text-sm text-muted">{documentBr(os.customer.document)}</p>
            <p className="text-sm">{phone(os.customer.phone)}</p>
            <p className="text-sm">{os.customer.email}</p>
            {os.installAddress && <p className="mt-2 text-sm"><span className="text-muted">Instalação:</span> {os.installAddress}</p>}
          </Card>
          <Card>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">Serviço</p>
            <p className="mt-2 font-semibold">{serviceLabel}</p>
            {os.measurements && <p className="text-sm text-muted">Medidas: {os.measurements}</p>}
            {os.material && <p className="text-sm text-muted">Material: {os.material}</p>}
            <p className="mt-2 text-sm">{os.reportedIssue}</p>
          </Card>
          <Card>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">Checklist da medição</p>
            <ul className="mt-2 grid grid-cols-1 gap-1 text-xs">
              {[...CONDITION_FIELDS, ...DAMAGE_FIELDS].map((f) => (
                <li key={f.key} className="flex justify-between">
                  <span>{f.label}</span>
                  <span className={checklist[f.key] ? "font-semibold text-ok" : "text-muted"}>{checklist[f.key] ? "sim" : "não"}</span>
                </li>
              ))}
            </ul>
          </Card>
          <Card>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">Financeiro — entrada {os.downPaymentPercent}%</p>
            <p className="display mt-2 text-3xl">{money(os.total)}</p>
            <p className="text-sm text-muted">
              Entrada sugerida {money((os.total * os.downPaymentPercent) / 100)} · pago {money(paid)} · saldo {money(balance)}
            </p>
            <div className="mt-4">
              <PaymentForm workOrderId={os.id} customerId={os.customerId} balance={balance} suggested={downSuggested > 0 ? downSuggested : balance} suggestedKind={paid === 0 ? "ENTRADA" : "SALDO"} />
            </div>
            <ul className="mt-3 space-y-2 text-xs">
              {os.payments.map((p) => (
                <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-paper-2 px-2 py-1.5">
                  <span>
                    {PAYMENT_KINDS[p.kind as keyof typeof PAYMENT_KINDS] || p.kind} · {PAYMENT_METHODS[p.method as keyof typeof PAYMENT_METHODS] || p.method} · <strong>{money(p.amount)}</strong>
                    <span className="block text-muted">{p.status === "PAGO" ? `pago em ${dateTime(p.paidAt)}` : `a receber${p.dueDate ? ` · vence ${dateOnly(p.dueDate)}` : ""}`}{p.notes ? ` · ${p.notes}` : ""}</span>
                  </span>
                  <span className="flex gap-2">
                    {p.status === "PENDENTE" && (
                      <form action={settlePendingPayment.bind(null, p.id)}>
                        <input type="hidden" name="method" value={p.method} />
                        <button className="font-semibold text-ok hover:underline">receber</button>
                      </form>
                    )}
                    <form action={deletePayment.bind(null, p.id)}>
                      <button className="text-danger hover:underline">excluir</button>
                    </form>
                  </span>
                </li>
              ))}
            </ul>
            {pending.length > 0 && <p className="mt-2 text-xs text-warn">{pending.length} saldo/parcela a receber: {money(pending.reduce((s, p) => s + p.amount, 0))}</p>}
            <div className="mt-4 space-y-2">
              <IssueInvoiceButton workOrderId={os.id} />
              {os.invoices.map((inv) => (
                <Link key={inv.id} href={`/notas/${inv.id}`} className="block text-xs text-brass hover:underline">Recibo/nota {inv.number}</Link>
              ))}
              <form action={createContract}>
                <input type="hidden" name="workOrderId" value={os.id} />
                <input type="hidden" name="customerId" value={os.customerId} />
                <Button type="submit" variant="outline" className="w-full">Gerar contrato desta OS</Button>
              </form>
              {os.contracts.map((c) => (
                <Link key={c.id} href={`/contratos/${c.id}`} className="block text-xs text-brass hover:underline">Contrato {c.number}</Link>
              ))}
            </div>
          </Card>
          <Card>
            <p className="text-xs text-muted">
              Aberta por {os.attendant?.name || "—"}
              {os.technician ? ` · responsável ${os.technician.name}` : ""}
              {os.estimatedReadyAt ? ` · previsão ${dateTime(os.estimatedReadyAt)}` : ""}
              {os.warrantyDays ? ` · garantia ${os.warrantyDays} dias` : ""}
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
