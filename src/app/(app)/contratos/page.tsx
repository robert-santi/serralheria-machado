import { Badge, Button, Card, Empty, Field, Input, PageHeader, Select, TableWrap, Td, Th } from "@/components/ui";
import { prisma } from "@/lib/prisma";
import { dateOnly, money } from "@/lib/format";
import { CONTRACT_STATUS } from "@/lib/constants";
import { createContract } from "@/lib/actions/serralheria";
import Link from "next/link";

export default async function ContratosPage() {
  const [contracts, customers, quotes] = await Promise.all([
    prisma.contract.findMany({ orderBy: { createdAt: "desc" }, include: { customer: true } }),
    prisma.customer.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
    prisma.quote.findMany({ orderBy: { createdAt: "desc" }, include: { customer: true }, take: 100 }),
  ]);
  return (
    <div>
      <PageHeader kicker="Documentos" title="Contratos" subtitle="Cláusulas editáveis (modelo padrão em Configurações), pensado também para condomínios. Imprime em A4." />
      <Card className="mb-4">
        <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.16em] text-muted">Novo contrato</p>
        <form action={createContract} className="grid gap-3 sm:grid-cols-4">
          <Field label="Cliente">
            <Select name="customerId" required>
              {customers.map((c) => (<option key={c.id} value={c.id}>{c.name}</option>))}
            </Select>
          </Field>
          <Field label="A partir do orçamento (opcional)">
            <Select name="quoteId">
              <option value="">— manual —</option>
              {quotes.map((q) => (<option key={q.id} value={q.id}>{q.number} · {q.customer.name} · {money(q.total)}</option>))}
            </Select>
          </Field>
          <Field label="Valor total (R$)"><Input type="number" step="0.01" name="total" placeholder="do orçamento se vazio" /></Field>
          <Field label="Prazo"><Input name="deadline" placeholder="Ex.: 20 dias úteis após a entrada" /></Field>
          <div className="sm:col-span-4"><Button type="submit" size="sm">Criar contrato</Button></div>
        </form>
      </Card>
      <Card pad={false}>
        {contracts.length === 0 ? (
          <Empty title="Nenhum contrato" text="Crie o primeiro contrato acima ou a partir de um orçamento/OS." />
        ) : (
          <TableWrap>
            <thead><tr><Th>Número</Th><Th>Cliente</Th><Th>Status</Th><Th>Valor</Th><Th>Entrada</Th><Th>Criado</Th></tr></thead>
            <tbody>
              {contracts.map((c) => (
                <tr key={c.id} className="hover:bg-paper/50">
                  <Td><Link href={`/contratos/${c.id}`} className="font-semibold hover:underline">{c.number}</Link></Td>
                  <Td>{c.customer.name}</Td>
                  <Td><Badge color={c.status === "ASSINADO" ? "emerald" : c.status === "CANCELADO" ? "zinc" : "amber"}>{CONTRACT_STATUS[c.status as keyof typeof CONTRACT_STATUS] || c.status}</Badge></Td>
                  <Td className="font-medium">{money(c.total)}</Td>
                  <Td>{money((c.total * c.downPaymentPercent) / 100)} ({c.downPaymentPercent}%)</Td>
                  <Td>{dateOnly(c.createdAt)}</Td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
        )}
      </Card>
    </div>
  );
}
