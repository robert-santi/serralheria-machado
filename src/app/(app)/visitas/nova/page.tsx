import { Button, Card, Field, Input, PageHeader, Select, Textarea } from "@/components/ui";
import { prisma } from "@/lib/prisma";
import { SERVICE_TYPES, VISIT_STATUS } from "@/lib/constants";
import { createVisit } from "@/lib/actions/serralheria";

export default async function NovaVisitaPage() {
  const customers = await prisma.customer.findMany({ where: { active: true }, orderBy: { name: "asc" } });
  return (
    <div>
      <PageHeader kicker="Visitas" title="Nova visita / medição" subtitle="Agende ou já registre a medição feita no local." actions={<Button href="/visitas" variant="outline">Voltar</Button>} />
      <Card>
        <form action={createVisit} className="grid gap-4 sm:grid-cols-2">
          <Field label="Cliente">
            <Select name="customerId" defaultValue={customers[0]?.id || "__new__"} required>
              <option value="__new__">+ Novo cliente</option>
              {customers.map((c) => (<option key={c.id} value={c.id}>{c.name}</option>))}
            </Select>
          </Field>
          <Field label="Tipo de serviço">
            <Select name="serviceType" defaultValue="PORTAO">
              {Object.entries(SERVICE_TYPES).map(([k, v]) => (<option key={k} value={k}>{v}</option>))}
            </Select>
          </Field>
          <Field label="Nome do novo cliente (se for novo)"><Input name="newCustomerName" placeholder="Nome completo" /></Field>
          <Field label="Telefone / WhatsApp do novo cliente"><Input name="newCustomerPhone" /></Field>
          <Field label="Data e hora da visita"><Input type="datetime-local" name="scheduledAt" /></Field>
          <Field label="Status">
            <Select name="status" defaultValue="AGENDADA">
              {Object.entries(VISIT_STATUS).map(([k, v]) => (<option key={k} value={k}>{v}</option>))}
            </Select>
          </Field>
          <Field label="Endereço da visita / instalação" className="sm:col-span-2"><Input name="address" placeholder="Rua, número, bairro, cidade — condomínio/bloco se houver" /></Field>
          <Field label="Medidas"><Input name="measurements" placeholder="Ex.: vão 3,20 m x 2,10 m" /></Field>
          <Field label="Material previsto"><Input name="material" placeholder="Ex.: metalon 30x20, chapa 18" /></Field>
          <Field label="Observações" className="sm:col-span-2"><Textarea name="notes" placeholder="O que o cliente quer, condições do local, combinados…" /></Field>
          <div className="sm:col-span-2"><Button type="submit">Salvar visita</Button></div>
        </form>
      </Card>
    </div>
  );
}
