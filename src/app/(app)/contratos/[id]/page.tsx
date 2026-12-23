import { notFound } from "next/navigation";
import Link from "next/link";
import { Button, Card, Field, Input, PageHeader, Select, Textarea } from "@/components/ui";
import { prisma } from "@/lib/prisma";
import { money } from "@/lib/format";
import { CONTRACT_STATUS } from "@/lib/constants";
import { updateContract, setContractStatus } from "@/lib/actions/serralheria";

export default async function ContratoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const c = await prisma.contract.findUnique({
    where: { id },
    include: { customer: true, quote: true, workOrder: true },
  });
  if (!c) notFound();
  const down = (c.total * c.downPaymentPercent) / 100;
  return (
    <div>
      <PageHeader
        kicker="Contrato"
        title={c.number}
        subtitle={`${c.customer.name} · ${money(c.total)} · entrada ${money(down)} (${c.downPaymentPercent}%)`}
        actions={<><Button href="/contratos" variant="outline">Voltar</Button><a href={`/api/pdf/contrato/${c.id}?format=a4`} className="inline-flex h-10 items-center rounded-xl bg-ink px-4 text-sm font-medium text-ink-2">Imprimir A4</a></>}
      />
      <div className="mb-4 flex flex-wrap gap-2">
        {Object.entries(CONTRACT_STATUS).map(([k, v]) => (
          <form key={k} action={setContractStatus.bind(null, c.id, k)}>
            <Button size="sm" variant={c.status === k ? "primary" : "outline"}>{v}</Button>
          </form>
        ))}
        {c.quote && <Link href={`/orcamentos/${c.quote.id}`} className="self-center text-xs font-semibold text-brass hover:underline">Orçamento {c.quote.number}</Link>}
        {c.workOrder && <Link href={`/os/${c.workOrder.id}`} className="self-center text-xs font-semibold text-brass hover:underline">OS {c.workOrder.number}</Link>}
      </div>
      <Card>
        <form action={updateContract} className="grid gap-4 sm:grid-cols-2">
          <input type="hidden" name="id" value={c.id} />
          <Field label="Título" className="sm:col-span-2"><Input name="title" defaultValue={c.title} /></Field>
          <Field label="Valor total (R$)"><Input type="number" step="0.01" name="total" defaultValue={c.total} /></Field>
          <Field label="Entrada (%)"><Input type="number" step="0.01" name="downPaymentPercent" defaultValue={c.downPaymentPercent} /></Field>
          <Field label="Prazo"><Input name="deadline" defaultValue={c.deadline || ""} placeholder="Ex.: 20 dias úteis após a entrada" /></Field>
          <Field label="Status">
            <Select name="status" defaultValue={c.status}>
              {Object.entries(CONTRACT_STATUS).map(([k, v]) => (<option key={k} value={k}>{v}</option>))}
            </Select>
          </Field>
          <Field label="Descrição do serviço (cliente, medidas, local)" className="sm:col-span-2">
            <Textarea name="serviceDescription" defaultValue={c.serviceDescription || ""} className="min-h-24" />
          </Field>
          <Field label="Cláusulas (editáveis)" className="sm:col-span-2">
            <Textarea name="clauses" defaultValue={c.clauses} className="min-h-96 font-mono text-[13px]" />
          </Field>
          <div className="sm:col-span-2"><Button type="submit">Salvar contrato</Button></div>
        </form>
      </Card>
    </div>
  );
}
