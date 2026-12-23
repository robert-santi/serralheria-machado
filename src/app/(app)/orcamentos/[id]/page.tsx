import { notFound } from "next/navigation";
import { PrintFormatButton } from "@/components/print-format-button";
import { prisma } from "@/lib/prisma";
import { Button, Card, Field, Input, PageHeader, Select, Textarea } from "@/components/ui";
import { money, dateOnly } from "@/lib/format";
import { QUOTE_STATUS, SERVICE_TYPES } from "@/lib/constants";
import { setQuoteStatus, convertQuoteToOrder, updateQuote } from "@/lib/actions/quotes";
import { createContract } from "@/lib/actions/serralheria";
import Link from "next/link";

export default async function OrcamentoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const q = await prisma.quote.findUnique({
    where: { id },
    include: { customer: true, items: true, workOrder: true, visit: true, contracts: true },
  });
  if (!q) notFound();
  const down = (q.total * q.downPaymentPercent) / 100;
  return (
    <div>
      <PageHeader
        kicker="Orçamento"
        title={q.number}
        subtitle={`${q.customer.name} · ${SERVICE_TYPES[q.serviceType as keyof typeof SERVICE_TYPES] || q.serviceType} · válido até ${dateOnly(q.validUntil)}`}
        actions={<><Button href="/orcamentos" variant="outline">Voltar</Button><PrintFormatButton href={`/api/pdf/orcamento/${q.id}`} label="Imprimir" /></>}
      />
      <div className="mb-4 flex flex-wrap gap-2">
        <form action={setQuoteStatus.bind(null, q.id, "ENVIADO")}><Button variant="outline" size="sm">Marcar enviado</Button></form>
        <form action={setQuoteStatus.bind(null, q.id, "APROVADO")}><Button variant="secondary" size="sm">Aprovado pelo cliente</Button></form>
        <form action={setQuoteStatus.bind(null, q.id, "RECUSADO")}><Button variant="danger" size="sm">Recusado</Button></form>
        {q.workOrder ? (
          <Button href={`/os/${q.workOrder.id}`} size="sm">Ver OS {q.workOrder.number}</Button>
        ) : q.status === "APROVADO" ? (
          <form action={convertQuoteToOrder.bind(null, q.id)}><Button size="sm">Converter em OS (produção)</Button></form>
        ) : null}
        <form action={createContract}>
          <input type="hidden" name="quoteId" value={q.id} />
          <input type="hidden" name="customerId" value={q.customerId} />
          <Button variant="outline" size="sm">Gerar contrato</Button>
        </form>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-muted">Itens do serviço</p>
            <span className="rounded-full bg-brass/10 px-2.5 py-0.5 text-[11px] font-semibold text-brass ring-1 ring-inset ring-brass/25">
              {QUOTE_STATUS[q.status as keyof typeof QUOTE_STATUS] || q.status}
            </span>
          </div>
          <ul className="divide-y divide-line/60 text-sm">
            {q.items.length === 0 && <li className="py-2 text-muted">Sem itens descritivos.</li>}
            {q.items.map((i) => (
              <li key={i.id} className="flex justify-between gap-3 py-2.5">
                <span>{i.description}</span>
                <span className="tnum font-medium">{i.qty} {i.unit}</span>
              </li>
            ))}
          </ul>
          {q.measurements && <p className="mt-3 text-sm"><span className="text-muted">Medidas:</span> {q.measurements}</p>}
          {q.material && <p className="text-sm"><span className="text-muted">Material:</span> {q.material}</p>}
          {q.installAddress && <p className="text-sm"><span className="text-muted">Local:</span> {q.installAddress}</p>}
          {q.visit && <p className="mt-2 text-sm">Visita <Link className="text-brass underline" href={`/visitas/${q.visit.id}`}>{q.visit.number}</Link></p>}
          <div className="mt-4 space-y-1 border-t border-line pt-3 text-sm">
            <p className="flex justify-between"><span>Custo do material</span><strong>{money(q.materialCost)}</strong></p>
            <p className="flex justify-between"><span>Mão de obra</span><strong>{money(q.laborCost)}</strong></p>
            <p className="flex justify-between text-muted"><span>Desconto</span><span>{money(q.discount)}</span></p>
            <p className="display tnum pt-1 text-3xl">{money(q.total)}</p>
            <p className="text-sm">Entrada ({q.downPaymentPercent}%): <strong>{money(down)}</strong> · restante: <strong>{money(q.total - down)}</strong></p>
          </div>
          {q.notes && <p className="mt-3 text-sm text-muted">{q.notes}</p>}
          {q.contracts.map((c) => (
            <p key={c.id} className="mt-2 text-sm">Contrato <Link className="text-brass underline" href={`/contratos/${c.id}`}>{c.number}</Link></p>
          ))}
        </Card>
        <Card>
          <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.16em] text-muted">Ajustar valores (manual)</p>
          <form action={updateQuote} className="grid gap-3 sm:grid-cols-2">
            <input type="hidden" name="id" value={q.id} />
            <Field label="Tipo de serviço">
              <Select name="serviceType" defaultValue={q.serviceType}>
                {Object.entries(SERVICE_TYPES).map(([k, v]) => (<option key={k} value={k}>{v}</option>))}
              </Select>
            </Field>
            <Field label="Validade"><Input type="date" name="validUntil" defaultValue={q.validUntil ? q.validUntil.toISOString().slice(0, 10) : ""} /></Field>
            <Field label="Medidas"><Input name="measurements" defaultValue={q.measurements || ""} /></Field>
            <Field label="Material"><Input name="material" defaultValue={q.material || ""} /></Field>
            <Field label="Local de instalação" className="sm:col-span-2"><Input name="installAddress" defaultValue={q.installAddress || ""} /></Field>
            <Field label="Custo do material (R$)"><Input type="number" step="0.01" name="materialCost" defaultValue={q.materialCost} /></Field>
            <Field label="Mão de obra (R$)"><Input type="number" step="0.01" name="laborCost" defaultValue={q.laborCost} /></Field>
            <Field label="Desconto (R$)"><Input type="number" step="0.01" name="discount" defaultValue={q.discount} /></Field>
            <Field label="Entrada (%)"><Input type="number" step="0.01" name="downPaymentPercent" defaultValue={q.downPaymentPercent} /></Field>
            <Field label="Observações" className="sm:col-span-2"><Textarea name="notes" defaultValue={q.notes || ""} /></Field>
            <div className="sm:col-span-2"><Button type="submit" variant="outline">Salvar ajustes</Button></div>
          </form>
        </Card>
      </div>
    </div>
  );
}
