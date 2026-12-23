"use client";

import { addWorkOrderItem, removeWorkOrderItem, setWorkOrderStatus, updateWorkOrderMeta } from "@/lib/actions/orders";
import { registerPayment } from "@/lib/actions/finance";
import { issueInvoiceFromOrder } from "@/lib/actions/invoices";
import { Button, Field, Input, Select, Textarea } from "@/components/ui";
import { OS_FLOW, OS_STATUS, ORIGIN, PAYMENT_KINDS, PAYMENT_METHODS, PRIORITY, SERVICE_TYPES } from "@/lib/constants";
import { money } from "@/lib/format";

export function StatusPipeline({ id, current }: { id: string; current: string }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {OS_FLOW.map((s) => (
        <form key={s} action={setWorkOrderStatus.bind(null, id, s)}>
          <button className={`rounded-full px-3 py-1 text-[11px] font-semibold ${current === s ? "bg-brass text-white" : "bg-paper-2 text-ink hover:bg-line"}`}>
            {OS_STATUS[s].label}
          </button>
        </form>
      ))}
      <form action={setWorkOrderStatus.bind(null, id, "GARANTIA")}>
        <button className="rounded-full bg-rose-50 px-3 py-1 text-[11px] font-semibold text-rose-800">Garantia / retorno</button>
      </form>
      <form action={setWorkOrderStatus.bind(null, id, "CANCELADA")}>
        <button className="rounded-full bg-zinc-200 px-3 py-1 text-[11px] font-semibold text-zinc-700">Cancelar</button>
      </form>
    </div>
  );
}

export function OsMetaForm({
  os,
  techs,
}: {
  os: {
    id: string;
    reportedIssue: string;
    serviceType: string;
    measurements: string | null;
    material: string | null;
    installAddress: string | null;
    diagnosis: string | null;
    solution: string | null;
    internalNotes: string | null;
    accessoriesIn: string | null;
    technicianId: string | null;
    priority: string;
    origin: string;
    warrantyDays: number;
    discount: number;
    partsTotal: number;
    laborTotal: number;
    downPaymentPercent: number;
    estimatedReadyAt: Date | string | null;
  };
  techs: { id: string; name: string }[];
}) {
  const est = os.estimatedReadyAt ? new Date(os.estimatedReadyAt).toISOString().slice(0, 16) : "";
  return (
    <form action={updateWorkOrderMeta} className="space-y-3">
      <input type="hidden" name="id" value={os.id} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Tipo de serviço">
          <Select name="serviceType" defaultValue={os.serviceType || "OUTRO"}>
            {Object.entries(SERVICE_TYPES).map(([k, v]) => (<option key={k} value={k}>{v}</option>))}
          </Select>
        </Field>
        <Field label="Responsável">
          <Select name="technicianId" defaultValue={os.technicianId || ""}>
            <option value="">—</option>
            {techs.map((t) => (<option key={t.id} value={t.id}>{t.name}</option>))}
          </Select>
        </Field>
        <Field label="Prioridade">
          <Select name="priority" defaultValue={os.priority}>
            {Object.entries(PRIORITY).map(([k, v]) => (<option key={k} value={k}>{v.label}</option>))}
          </Select>
        </Field>
        <Field label="Origem">
          <Select name="origin" defaultValue={os.origin}>
            {Object.entries(ORIGIN).map(([k, v]) => (<option key={k} value={k}>{v}</option>))}
          </Select>
        </Field>
        <Field label="Previsão instalação/entrega">
          <Input type="datetime-local" name="estimatedReadyAt" defaultValue={est} />
        </Field>
        <Field label="Garantia (dias)">
          <Input type="number" name="warrantyDays" defaultValue={os.warrantyDays} />
        </Field>
        <Field label="Custo do material (R$)">
          <Input type="number" step="0.01" name="materialCost" defaultValue={os.partsTotal} />
        </Field>
        <Field label="Mão de obra (R$)">
          <Input type="number" step="0.01" name="laborCost" defaultValue={os.laborTotal} />
        </Field>
        <Field label="Desconto (R$)">
          <Input type="number" step="0.01" name="discount" defaultValue={os.discount} />
        </Field>
        <Field label="Entrada (%)">
          <Input type="number" step="0.01" name="downPaymentPercent" defaultValue={os.downPaymentPercent} />
        </Field>
        <Field label="Medidas">
          <Input name="measurements" defaultValue={os.measurements || ""} />
        </Field>
        <Field label="Material">
          <Input name="material" defaultValue={os.material || ""} />
        </Field>
        <Field label="Local de instalação" className="sm:col-span-2">
          <Input name="installAddress" defaultValue={os.installAddress || ""} />
        </Field>
      </div>
      <Field label="Descrição do serviço">
        <Textarea name="reportedIssue" defaultValue={os.reportedIssue} />
      </Field>
      <Field label="Observações da medição / produção">
        <Textarea name="diagnosis" defaultValue={os.diagnosis || ""} placeholder="Detalhes de corte, solda, acabamento…" />
      </Field>
      <Field label="Serviço executado / instalação">
        <Textarea name="solution" defaultValue={os.solution || ""} />
      </Field>
      <Field label="Combinados do local">
        <Input name="accessoriesIn" defaultValue={os.accessoriesIn || ""} placeholder="Horário permitido, síndico, acesso…" />
      </Field>
      <Field label="Notas internas">
        <Textarea name="internalNotes" defaultValue={os.internalNotes || ""} />
      </Field>
      <Button type="submit" variant="outline">Salvar dados da OS</Button>
    </form>
  );
}

export function AddItemForm({
  workOrderId,
  products,
  services,
}: {
  workOrderId: string;
  products: { id: string; name: string; salePrice: number; stock: number; unit?: string }[];
  services: { id: string; name: string; defaultPrice: number }[];
}) {
  return (
    <form action={addWorkOrderItem} className="grid gap-3 sm:grid-cols-2">
      <input type="hidden" name="workOrderId" value={workOrderId} />
      <Field label="Tipo">
        <Select name="type" defaultValue="MATERIAL">
          <option value="MATERIAL">Material</option>
          <option value="SERVICO">Mão de obra / serviço</option>
          <option value="ITEM">Item de escopo (sem valor)</option>
        </Select>
      </Field>
      <Field label="Material do estoque (opcional)">
        <Select name="productId">
          <option value="">— nenhum —</option>
          {products.map((p) => (
            <option key={p.id} value={p.id}>{p.name} · est. {p.stock} {p.unit || "un"}</option>
          ))}
        </Select>
      </Field>
      <label className="flex items-center gap-2 text-sm sm:col-span-2">
        <input type="checkbox" name="deductStock" />
        Dar baixa no estoque deste material (opcional — só baixa se marcar)
      </label>
      <Field label="Serviço do catálogo">
        <Select
          name="servicePick"
          onChange={(e) => {
            const s = services.find((x) => x.id === e.target.value);
            if (!s) return;
            const form = e.currentTarget.form;
            if (!form) return;
            (form.elements.namedItem("description") as HTMLInputElement).value = s.name;
            (form.elements.namedItem("unitPrice") as HTMLInputElement).value = String(s.defaultPrice || 0);
          }}
        >
          <option value="">—</option>
          {services.map((s) => (<option key={s.id} value={s.id}>{s.name}{s.defaultPrice ? ` · ${money(s.defaultPrice)}` : ""}</option>))}
        </Select>
      </Field>
      <Field label="Descrição">
        <Input name="description" placeholder="Ex.: barra chata 1/4, eletrodo 6013, pintura…" />
      </Field>
      <Field label="Qtd">
        <Input name="qty" type="number" step="0.01" defaultValue={1} />
      </Field>
      <Field label="Valor unitário (0 = não soma)">
        <Input name="unitPrice" type="number" step="0.01" defaultValue={0} />
      </Field>
      <div className="sm:col-span-2">
        <Button type="submit" size="sm">Adicionar item</Button>
      </div>
    </form>
  );
}

export function RemoveItemButton({ id }: { id: string }) {
  return (
    <form action={removeWorkOrderItem.bind(null, id)}>
      <button className="text-xs text-danger hover:underline">remover</button>
    </form>
  );
}

export function PaymentForm({
  workOrderId,
  customerId,
  balance,
  suggested,
  suggestedKind = "ENTRADA",
}: {
  workOrderId: string;
  customerId: string;
  balance: number;
  suggested?: number;
  suggestedKind?: string;
}) {
  return (
    <form action={registerPayment} className="space-y-3">
      <input type="hidden" name="workOrderId" value={workOrderId} />
      <input type="hidden" name="customerId" value={customerId} />
      <Field label="Tipo">
        <Select name="kind" defaultValue={suggestedKind}>
          {Object.entries(PAYMENT_KINDS).map(([k, v]) => (<option key={k} value={k}>{v}</option>))}
        </Select>
      </Field>
      <Field label="Situação">
        <Select name="status" defaultValue="PAGO">
          <option value="PAGO">Pago agora (entra no caixa)</option>
          <option value="PENDENTE">A receber (saldo/parcela)</option>
        </Select>
      </Field>
      <Field label="Valor">
        <Input name="amount" type="number" step="0.01" defaultValue={(suggested ?? balance) > 0 ? (suggested ?? balance).toFixed(2) : ""} />
      </Field>
      <Field label="Forma">
        <Select name="method" defaultValue="PIX">
          {Object.entries(PAYMENT_METHODS).map(([k, v]) => (<option key={k} value={k}>{v}</option>))}
        </Select>
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Parcelas (cartão)">
          <Input name="installments" type="number" defaultValue={1} />
        </Field>
        <Field label="Vencimento (se a receber)">
          <Input name="dueDate" type="date" />
        </Field>
      </div>
      <Field label="Observação">
        <Input name="notes" placeholder="Ex.: restante na instalação" />
      </Field>
      <Button type="submit" size="sm" className="w-full">Registrar</Button>
    </form>
  );
}

export function IssueInvoiceButton({ workOrderId }: { workOrderId: string }) {
  return (
    <form action={issueInvoiceFromOrder.bind(null, workOrderId, "RECIBO")}>
      <Button type="submit" variant="secondary" className="w-full">Gerar recibo da OS</Button>
    </form>
  );
}
