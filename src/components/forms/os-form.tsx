"use client";

import { createWorkOrder } from "@/lib/actions/orders";
import { Button, Card, Field, Input, Select, Textarea } from "@/components/ui";
import { CONDITION_FIELDS, DAMAGE_FIELDS, ORIGIN, OS_STATUS, PRIORITY, SERVICE_TYPES } from "@/lib/constants";
import { useState } from "react";

type Customer = { id: string; name: string; document: string };
type Tech = { id: string; name: string };

export function OsForm({
  customers,
  techs,
  visits = [],
  preset,
  defaultDownPaymentPercent = 60,
}: {
  customers: Customer[];
  techs: Tech[];
  visits?: { id: string; number: string; customerName: string }[];
  preset?: { customerId?: string; visitId?: string; serviceType?: string; measurements?: string; material?: string; installAddress?: string; description?: string };
  defaultDownPaymentPercent?: number;
}) {
  const [customerId, setCustomerId] = useState(preset?.customerId || customers[0]?.id || "__new__");
  const [checks, setChecks] = useState<Record<string, boolean>>({});
  const [materialCost, setMaterialCost] = useState(0);
  const [laborCost, setLaborCost] = useState(0);
  const newCustomer = customerId === "__new__";
  const total = materialCost + laborCost;

  return (
    <form action={createWorkOrder} className="grid gap-4 lg:grid-cols-3">
      <input type="hidden" name="conditionChecklist" value={JSON.stringify(checks)} />
      <Card className="lg:col-span-2 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Cliente">
            <Select name="customerId" value={customerId} onChange={(e) => setCustomerId(e.target.value)} required>
              <option value="__new__">+ Novo cliente</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>{c.name}{c.document ? ` · ${c.document}` : ""}</option>
              ))}
            </Select>
          </Field>
          <Field label="Tipo de serviço">
            <Select name="serviceType" defaultValue={preset?.serviceType || "PORTAO"}>
              {Object.entries(SERVICE_TYPES).map(([k, v]) => (<option key={k} value={k}>{v}</option>))}
            </Select>
          </Field>
          <Field label="Status inicial">
            <Select name="status" defaultValue="VISITA">
              {Object.entries(OS_STATUS).filter(([k]) => k !== "CANCELADA" && k !== "GARANTIA").map(([k, v]) => (
                <option key={k} value={k}>{v.label}</option>
              ))}
            </Select>
          </Field>
          <Field label="Visita / medição (opcional)">
            <Select name="visitId" defaultValue={preset?.visitId || ""}>
              <option value="">— sem visita vinculada —</option>
              {visits.map((v) => (<option key={v.id} value={v.id}>{v.number} · {v.customerName}</option>))}
            </Select>
          </Field>
        </div>

        {newCustomer && (
          <div className="grid gap-4 rounded-xl border border-line bg-sidebar/40 p-4 sm:grid-cols-2">
            <p className="sm:col-span-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-brass">Dados do novo cliente</p>
            <Field label="Tipo">
              <Select name="newCustomerType" defaultValue="PF">
                <option value="PF">Pessoa física</option>
                <option value="PJ">Pessoa jurídica / condomínio</option>
              </Select>
            </Field>
            <Field label="Nome">
              <Input name="newCustomerName" required={newCustomer} placeholder="Nome completo" />
            </Field>
            <Field label="CPF / CNPJ (opcional)">
              <Input name="newCustomerDocument" />
            </Field>
            <Field label="Telefone / WhatsApp">
              <Input name="newCustomerPhone" placeholder="(51) 9xxxx-xxxx" />
            </Field>
            <Field label="E-mail" className="sm:col-span-2">
              <Input name="newCustomerEmail" type="email" />
            </Field>
          </div>
        )}

        <Field label="Descrição do serviço">
          <Textarea name="reportedIssue" required defaultValue={preset?.description || ""} placeholder="Ex.: fabricar e instalar portão basculante com motor, pintura eletrostática…" />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Medidas">
            <Input name="measurements" defaultValue={preset?.measurements || ""} placeholder="Ex.: vão 3,20 m x 2,10 m" />
          </Field>
          <Field label="Material">
            <Input name="material" defaultValue={preset?.material || ""} placeholder="Ex.: metalon 30x20, chapa 18" />
          </Field>
          <Field label="Local de instalação" className="sm:col-span-2">
            <Input name="installAddress" defaultValue={preset?.installAddress || ""} placeholder="Endereço da instalação" />
          </Field>
          <Field label="Origem">
            <Select name="origin" defaultValue="WHATSAPP">
              {Object.entries(ORIGIN).map(([k, v]) => (<option key={k} value={k}>{v}</option>))}
            </Select>
          </Field>
          <Field label="Prioridade">
            <Select name="priority" defaultValue="NORMAL">
              {Object.entries(PRIORITY).map(([k, v]) => (<option key={k} value={k}>{v.label}</option>))}
            </Select>
          </Field>
          <Field label="Responsável">
            <Select name="technicianId">
              <option value="">Atribuir depois</option>
              {techs.map((t) => (<option key={t.id} value={t.id}>{t.name}</option>))}
            </Select>
          </Field>
          <Field label="Previsão de instalação/entrega">
            <Input type="datetime-local" name="estimatedReadyAt" />
          </Field>
          <Field label="Garantia (dias)">
            <Input type="number" name="warrantyDays" defaultValue={90} />
          </Field>
          <Field label="Combinados / observações do local">
            <Input name="accessoriesIn" placeholder="Horário permitido, síndico, acesso…" />
          </Field>
        </div>
        <div className="grid gap-4 rounded-2xl border border-line bg-card p-4 sm:grid-cols-4">
          <Field label="Custo do material (R$)">
            <Input type="number" step="0.01" min={0} name="materialCost" value={materialCost} onChange={(e) => setMaterialCost(Number(e.target.value) || 0)} />
          </Field>
          <Field label="Mão de obra (R$)">
            <Input type="number" step="0.01" min={0} name="laborCost" value={laborCost} onChange={(e) => setLaborCost(Number(e.target.value) || 0)} />
          </Field>
          <Field label="Entrada (%)">
            <Input type="number" step="0.01" min={0} max={100} name="downPaymentPercent" defaultValue={defaultDownPaymentPercent} />
          </Field>
          <p className="self-end text-sm">Total <strong>{total.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}</strong></p>
        </div>
        <Field label="Observações internas">
          <Textarea name="internalNotes" placeholder="Combinados, prazo prometido, detalhes da produção…" />
        </Field>
      </Card>

      <div className="space-y-4">
        <Card>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">Checklist da medição</p>
          <div className="mt-3 space-y-2">
            {CONDITION_FIELDS.map((f) => (
              <label key={f.key} className="flex items-center justify-between text-sm">
                {f.label}
                <input type="checkbox" checked={!!checks[f.key]} onChange={(e) => setChecks({ ...checks, [f.key]: e.target.checked })} />
              </label>
            ))}
          </div>
        </Card>
        <Card>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">Condições do local</p>
          <div className="mt-3 space-y-2">
            {DAMAGE_FIELDS.map((f) => (
              <label key={f.key} className="flex items-center justify-between text-sm">
                {f.label}
                <input type="checkbox" checked={!!checks[f.key]} onChange={(e) => setChecks({ ...checks, [f.key]: e.target.checked })} />
              </label>
            ))}
          </div>
        </Card>
        <Button className="w-full">Abrir ordem de serviço</Button>
      </div>
    </form>
  );
}
