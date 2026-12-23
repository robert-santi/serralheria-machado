"use client";

import { upsertCustomer } from "@/lib/actions/customers";
import { upsertProduct } from "@/lib/actions/inventory";
import { createQuote } from "@/lib/actions/quotes";
import { createInvoice } from "@/lib/actions/invoices";
import { registerPayment, upsertPayable } from "@/lib/actions/finance";
import { upsertUser, upsertSupplier, upsertService, saveSettings } from "@/lib/actions/misc";
import { Button, Field, Input, Select, Textarea } from "@/components/ui";
import {
  SERVICE_TYPES,
  STOCK_UNITS,
  PAYMENT_METHODS,
  PRODUCT_CATEGORIES,
  INVOICE_TYPES,
} from "@/lib/constants";
import { useState } from "react";

export function CustomerForm({
  customer,
}: {
  customer?: {
    id: string;
    type: string;
    name: string;
    tradeName: string | null;
    document: string;
    ie: string | null;
    email: string | null;
    phone: string | null;
    whatsapp: string | null;
    zip: string | null;
    street: string | null;
    number: string | null;
    complement: string | null;
    neighborhood: string | null;
    city: string | null;
    state: string | null;
    notes: string | null;
    tags: string | null;
  };
}) {
  return (
    <form action={upsertCustomer} className="grid gap-4 sm:grid-cols-2">
      {customer && <input type="hidden" name="id" value={customer.id} />}
      <Field label="Tipo">
        <Select name="type" defaultValue={customer?.type || "PF"}>
          <option value="PF">Pessoa física</option>
          <option value="PJ">Pessoa jurídica</option>
        </Select>
      </Field>
      <Field label="Nome / razão social">
        <Input name="name" required defaultValue={customer?.name} />
      </Field>
      <Field label="Nome fantasia">
        <Input name="tradeName" defaultValue={customer?.tradeName || ""} />
      </Field>
      <Field label="CPF / CNPJ">
        <Input name="document" defaultValue={customer?.document} placeholder="CPF/CNPJ (opcional)" />
      </Field>
      <Field label="IE">
        <Input name="ie" defaultValue={customer?.ie || ""} />
      </Field>
      <Field label="E-mail">
        <Input name="email" type="email" defaultValue={customer?.email || ""} />
      </Field>
      <Field label="Telefone">
        <Input name="phone" defaultValue={customer?.phone || ""} />
      </Field>
      <Field label="WhatsApp">
        <Input name="whatsapp" defaultValue={customer?.whatsapp || ""} />
      </Field>
      <Field label="CEP">
        <Input name="zip" defaultValue={customer?.zip || ""} />
      </Field>
      <Field label="Logradouro">
        <Input name="street" defaultValue={customer?.street || ""} />
      </Field>
      <Field label="Número">
        <Input name="number" defaultValue={customer?.number || ""} />
      </Field>
      <Field label="Complemento">
        <Input name="complement" defaultValue={customer?.complement || ""} />
      </Field>
      <Field label="Bairro">
        <Input name="neighborhood" defaultValue={customer?.neighborhood || ""} />
      </Field>
      <Field label="Cidade">
        <Input name="city" defaultValue={customer?.city || ""} />
      </Field>
      <Field label="UF">
        <Input name="state" defaultValue={customer?.state || ""} />
      </Field>
      <Field label="Tags">
        <Input name="tags" placeholder="condomínio, empresa, recorrente" defaultValue={customer?.tags || ""} />
      </Field>
      <Field label="Observações" className="sm:col-span-2">
        <Textarea name="notes" defaultValue={customer?.notes || ""} />
      </Field>
      <div className="sm:col-span-2">
        <Button type="submit">{customer ? "Salvar cliente" : "Cadastrar cliente"}</Button>
      </div>
    </form>
  );
}

export function ProductForm({
  product,
  suppliers,
}: {
  product?: {
    id: string;
    sku: string;
    name: string;
    brand: string | null;
    category: string;
    unit?: string;
    ncm: string | null;
    barcode: string | null;
    tags: string | null;
    costPrice: number;
    salePrice: number;
    stock: number;
    minStock: number;
    location: string | null;
    supplierId: string | null;
  };
  suppliers: { id: string; name: string }[];
}) {
  return (
    <form action={upsertProduct} className="grid gap-4 sm:grid-cols-2">
      {product && <input type="hidden" name="id" value={product.id} />}
      <Field label="Código (SKU)">
        <Input name="sku" defaultValue={product?.sku} placeholder="automático se vazio" />
      </Field>
      <Field label="Material">
        <Input name="name" required defaultValue={product?.name} placeholder="Ex.: Barra chata 1/4 x 1 pol. 6m" />
      </Field>
      <Field label="Marca">
        <Input name="brand" defaultValue={product?.brand || ""} />
      </Field>
      <Field label="Categoria">
        <Select name="category" defaultValue={product?.category || "BARRA"}>
          {Object.entries(PRODUCT_CATEGORIES).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Unidade">
        <Select name="unit" defaultValue={product?.unit || "un"}>
          {STOCK_UNITS.map((u) => (<option key={u} value={u}>{u}</option>))}
        </Select>
      </Field>
      <Field label="NCM">
        <Input name="ncm" defaultValue={product?.ncm || ""} />
      </Field>
      <Field label="Código de barras (bipa na venda)">
        <Input name="barcode" defaultValue={product?.barcode || ""} placeholder="EAN / GTIN" />
      </Field>
      <Field label="Etiquetas / tags">
        <Input name="tags" defaultValue={product?.tags || ""} placeholder="portão, grade, galvanizado" />
      </Field>
      <Field label="Custo">
        <Input name="costPrice" type="number" step="0.01" defaultValue={product?.costPrice ?? 0} />
      </Field>
      <Field label="Preço de venda (se vender avulso)">
        <Input name="salePrice" type="number" step="0.01" defaultValue={product?.salePrice ?? 0} />
      </Field>
      {!product && (
        <Field label="Estoque inicial">
          <Input name="stock" type="number" step="0.01" defaultValue={0} />
        </Field>
      )}
      <Field label="Estoque mínimo">
        <Input name="minStock" type="number" step="0.01" defaultValue={product?.minStock ?? 1} />
      </Field>
      <Field label="Localização">
        <Input name="location" placeholder="Prateleira / galpão" defaultValue={product?.location || ""} />
      </Field>
      <Field label="Fornecedor">
        <Select name="supplierId" defaultValue={product?.supplierId || ""}>
          <option value="">—</option>
          {suppliers.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </Select>
      </Field>
      <div className="sm:col-span-2">
        <Button type="submit">Salvar material</Button>
      </div>
    </form>
  );
}

type Line = { type: string; description: string; qty: number; unit: string; unitPrice: number };

const moneyBr = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

// Orçamento manual digitado: custo do material + mão de obra somam o
// total (sem cálculo fixo automático). Itens livres descrevem o escopo.
export function QuoteForm({
  customers,
  visits = [],
  preset,
  defaultDownPaymentPercent = 60,
}: {
  customers: { id: string; name: string }[];
  visits?: { id: string; number: string; customerId: string; customerName: string }[];
  preset?: { customerId?: string; visitId?: string; serviceType?: string; measurements?: string; material?: string; installAddress?: string };
  defaultDownPaymentPercent?: number;
}) {
  const [lines, setLines] = useState<Line[]>([{ type: "ITEM", description: "", qty: 1, unit: "un", unitPrice: 0 }]);
  const [materialCost, setMaterialCost] = useState(0);
  const [laborCost, setLaborCost] = useState(0);
  const [discount, setDiscount] = useState(0);
  const [downPct, setDownPct] = useState(defaultDownPaymentPercent);
  const total = Math.max(0, materialCost + laborCost - discount);
  const down = (total * downPct) / 100;
  return (
    <form action={createQuote} className="space-y-4">
      <input type="hidden" name="itemsJson" value={JSON.stringify(lines)} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Cliente">
          <Select name="customerId" defaultValue={preset?.customerId || customers[0]?.id || ""} required>
            {customers.map((c) => (<option key={c.id} value={c.id}>{c.name}</option>))}
          </Select>
        </Field>
        <Field label="Visita / medição (opcional)">
          <Select name="visitId" defaultValue={preset?.visitId || ""}>
            <option value="">— sem visita vinculada —</option>
            {visits.map((v) => (<option key={v.id} value={v.id}>{v.number} · {v.customerName}</option>))}
          </Select>
        </Field>
        <Field label="Tipo de serviço">
          <Select name="serviceType" defaultValue={preset?.serviceType || "PORTAO"}>
            {Object.entries(SERVICE_TYPES).map(([k, v]) => (<option key={k} value={k}>{v}</option>))}
          </Select>
        </Field>
        <Field label="Validade do orçamento">
          <Input type="date" name="validUntil" />
        </Field>
        <Field label="Medidas">
          <Input name="measurements" defaultValue={preset?.measurements || ""} placeholder="Ex.: vão 3,20 m x 2,10 m" />
        </Field>
        <Field label="Material previsto">
          <Input name="material" defaultValue={preset?.material || ""} placeholder="Ex.: metalon 30x20, chapa 18, fundo + tinta" />
        </Field>
        <Field label="Local de instalação" className="sm:col-span-2">
          <Input name="installAddress" defaultValue={preset?.installAddress || ""} placeholder="Endereço onde o serviço será instalado" />
        </Field>
      </div>
      <div className="space-y-2">
        <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted">Itens do serviço (livres)</p>
        {lines.map((l, i) => (
          <div key={i} className="grid gap-2 sm:grid-cols-12">
            <Input className="sm:col-span-7" placeholder="Descrição livre — ex.: portão basculante com motor" value={l.description}
              onChange={(e) => { const n = [...lines]; n[i] = { ...n[i], description: e.target.value }; setLines(n); }} />
            <Input className="sm:col-span-2" type="number" step="0.01" aria-label="Quantidade" value={l.qty}
              onChange={(e) => { const n = [...lines]; n[i] = { ...n[i], qty: Number(e.target.value) }; setLines(n); }} />
            <Select className="sm:col-span-2" aria-label="Unidade" value={l.unit}
              onChange={(e) => { const n = [...lines]; n[i] = { ...n[i], unit: e.target.value }; setLines(n); }}>
              {STOCK_UNITS.map((u) => (<option key={u} value={u}>{u}</option>))}
              <option value="m2">m²</option>
            </Select>
            <Button type="button" variant="outline" size="sm" className="sm:col-span-1" onClick={() => setLines(lines.filter((_, j) => j !== i))}>×</Button>
          </div>
        ))}
        <Button type="button" variant="outline" size="sm" onClick={() => setLines([...lines, { type: "ITEM", description: "", qty: 1, unit: "un", unitPrice: 0 }])}>
          Adicionar item
        </Button>
      </div>
      <div className="grid gap-4 rounded-2xl border border-line bg-card p-4 sm:grid-cols-4">
        <Field label="Custo do material (R$)">
          <Input type="number" step="0.01" min={0} name="materialCost" value={materialCost} onChange={(e) => setMaterialCost(Number(e.target.value) || 0)} />
        </Field>
        <Field label="Mão de obra (R$)">
          <Input type="number" step="0.01" min={0} name="laborCost" value={laborCost} onChange={(e) => setLaborCost(Number(e.target.value) || 0)} />
        </Field>
        <Field label="Desconto (R$)">
          <Input type="number" step="0.01" min={0} name="discount" value={discount} onChange={(e) => setDiscount(Number(e.target.value) || 0)} />
        </Field>
        <Field label="Entrada (%)">
          <Input type="number" step="0.01" min={0} max={100} name="downPaymentPercent" value={downPct} onChange={(e) => setDownPct(Number(e.target.value) || 0)} />
        </Field>
        <p className="text-sm sm:col-span-4">
          Total <strong>{moneyBr(total)}</strong> · Entrada ({downPct}%) <strong>{moneyBr(down)}</strong> · Restante <strong>{moneyBr(total - down)}</strong>
          <span className="block text-xs text-muted">Material + mão de obra − desconto. O restante é negociado (antes ou depois da instalação) e controlado no caixa/financeiro.</span>
        </p>
      </div>
      <Field label="Observações">
        <Textarea name="notes" placeholder="Prazo, acabamento, o que está incluso…" />
      </Field>
      <Button type="submit">Salvar orçamento</Button>
    </form>
  );
}

export function InvoiceForm({ customers }: { customers: { id: string; name: string }[] }) {
  const [lines, setLines] = useState<Line[]>([
    { type: "SERVICO", description: "Serviço de serralheria", qty: 1, unit: "un", unitPrice: 0 },
  ]);
  return (
    <form action={createInvoice} className="space-y-4">
      <input type="hidden" name="itemsJson" value={JSON.stringify(lines)} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Cliente">
          <Select name="customerId" required>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Tipo">
          <Select name="type" defaultValue="RECIBO">
            {Object.entries(INVOICE_TYPES).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Desconto">
          <Input name="discount" type="number" step="0.01" defaultValue={0} />
        </Field>
        <Field label="Impostos">
          <Input name="tax" type="number" step="0.01" defaultValue={0} />
        </Field>
        <Field label="Observações" className="sm:col-span-2">
          <Textarea name="notes" />
        </Field>
      </div>
      {lines.map((l, i) => (
        <div key={i} className="grid gap-2 sm:grid-cols-12">
          <Input
            className="sm:col-span-7"
            placeholder="Descrição"
            value={l.description}
            onChange={(e) => {
              const n = [...lines];
              n[i] = { ...n[i], description: e.target.value };
              setLines(n);
            }}
          />
          <Input
            className="sm:col-span-2"
            type="number"
            value={l.qty}
            onChange={(e) => {
              const n = [...lines];
              n[i] = { ...n[i], qty: Number(e.target.value) };
              setLines(n);
            }}
          />
          <Input
            className="sm:col-span-3"
            type="number"
            step="0.01"
            value={l.unitPrice}
            onChange={(e) => {
              const n = [...lines];
              n[i] = { ...n[i], unitPrice: Number(e.target.value) };
              setLines(n);
            }}
          />
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => setLines([...lines, { type: "SERVICO", description: "", qty: 1, unit: "un", unitPrice: 0 }])}
      >
        Linha
      </Button>
      <div>
        <Button type="submit">Emitir documento</Button>
      </div>
    </form>
  );
}

export function UserForm({
  user,
}: {
  user?: {
    id: string;
    name: string;
    email: string;
    role: string;
    phone: string | null;
    commissionPercent: number;
  };
}) {
  return (
    <form action={upsertUser} className="grid gap-4 sm:grid-cols-2">
      {user && <input type="hidden" name="id" value={user.id} />}
      <Field label="Nome">
        <Input name="name" required defaultValue={user?.name} />
      </Field>
      <Field label="E-mail">
        <Input name="email" type="email" required defaultValue={user?.email} />
      </Field>
      <Field label="Telefone">
        <Input name="phone" defaultValue={user?.phone || ""} />
      </Field>
      <Field label={user ? "Nova senha (opcional)" : "Senha"}>
        <Input name="password" type="password" required={!user} />
      </Field>
      <div className="sm:col-span-2">
        <Button type="submit">Salvar usuário</Button>
      </div>
    </form>
  );
}

export function SupplierForm({
  supplier,
}: {
  supplier?: {
    id: string;
    name: string;
    document: string | null;
    contact: string | null;
    phone: string | null;
    email: string | null;
    notes: string | null;
  };
}) {
  return (
    <form action={upsertSupplier} className="grid gap-4 sm:grid-cols-2">
      {supplier && <input type="hidden" name="id" value={supplier.id} />}
      <Field label="Nome">
        <Input name="name" required defaultValue={supplier?.name} />
      </Field>
      <Field label="CNPJ">
        <Input name="document" defaultValue={supplier?.document || ""} />
      </Field>
      <Field label="Contato">
        <Input name="contact" defaultValue={supplier?.contact || ""} />
      </Field>
      <Field label="Telefone">
        <Input name="phone" defaultValue={supplier?.phone || ""} />
      </Field>
      <Field label="E-mail">
        <Input name="email" defaultValue={supplier?.email || ""} />
      </Field>
      <Field label="Notas" className="sm:col-span-2">
        <Textarea name="notes" defaultValue={supplier?.notes || ""} />
      </Field>
      <div className="sm:col-span-2">
        <Button type="submit">Salvar fornecedor</Button>
      </div>
    </form>
  );
}

export function ServiceForm({
  service,
}: {
  service?: {
    id: string;
    name: string;
    category: string;
    serviceType: string;
    description?: string | null;
    defaultPrice: number;
    estimatedMinutes: number;
  };
}) {
  return (
    <form action={upsertService} className="grid gap-3 sm:grid-cols-5">
      {service && <input type="hidden" name="id" value={service.id} />}
      <Field label="Serviço">
        <Input name="name" required defaultValue={service?.name} />
      </Field>
      <Field label="Categoria">
        <Input name="category" defaultValue={service?.category || "Serralheria"} />
      </Field>
      <Field label="Tipo de serviço">
        <Select name="serviceType" defaultValue={service?.serviceType || "OUTRO"}>
          {Object.entries(SERVICE_TYPES).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Preço de referência (opcional)">
        <Input name="defaultPrice" type="number" step="0.01" defaultValue={service?.defaultPrice} />
      </Field>
      <Field label="Tempo estimado (min)">
        <Input name="estimatedMinutes" type="number" defaultValue={service?.estimatedMinutes ?? 60} />
      </Field>
      <div className="sm:col-span-5">
        <Button type="submit" size="sm">
          {service ? "Salvar serviço" : "Adicionar serviço"}
        </Button>
      </div>
    </form>
  );
}

export function PayableForm({ suppliers }: { suppliers: { id: string; name: string }[] }) {
  return (
    <form action={upsertPayable} className="grid gap-3 sm:grid-cols-4">
      <Field label="Fornecedor">
        <Select name="supplierId">
          <option value="">—</option>
          {suppliers.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Descrição">
        <Input name="description" required />
      </Field>
      <Field label="Valor">
        <Input name="amount" type="number" step="0.01" required />
      </Field>
      <Field label="Vencimento">
        <Input name="dueDate" type="date" required />
      </Field>
      <div className="sm:col-span-4">
        <Button type="submit" size="sm">
          Lançar conta
        </Button>
      </div>
    </form>
  );
}

export function QuickPaymentForm({ customers }: { customers: { id: string; name: string }[] }) {
  return (
    <form action={registerPayment} className="grid gap-3 sm:grid-cols-4">
      <Field label="Cliente">
        <Select name="customerId">
          <option value="">—</option>
          {customers.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Valor">
        <Input name="amount" type="number" step="0.01" required />
      </Field>
      <Field label="Forma">
        <Select name="method" defaultValue="PIX">
          {Object.entries(PAYMENT_METHODS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Obs.">
        <Input name="notes" />
      </Field>
      <div className="sm:col-span-4">
        <Button type="submit" size="sm">
          Entrada avulsa
        </Button>
      </div>
    </form>
  );
}

export function SettingsForm({ s }: { s: Record<string, string | number> }) {
  const fields: [string, string][] = [
    ["companyName", "Razão social"],
    ["tradeName", "Nome fantasia"],
    ["document", "CNPJ"],
    ["ie", "Inscrição estadual"],
    ["im", "Inscrição municipal"],
    ["phone", "Telefone"],
    ["email", "E-mail"],
    ["website", "Site"],
    ["zip", "CEP"],
    ["street", "Logradouro"],
    ["number", "Número"],
    ["complement", "Complemento"],
    ["neighborhood", "Bairro"],
    ["city", "Cidade"],
    ["state", "UF"],
    ["pixKey", "Chave PIX"],
    ["googleReviewUrl", "Link da avaliação no Google"],
  ];
  return (
    <form action={saveSettings} className="grid gap-4 sm:grid-cols-2">
      {fields.map(([k, label]) => (
        <Field key={k} label={label}>
          <Input name={k} defaultValue={String(s[k] ?? "")} />
        </Field>
      ))}
      <Field label="Garantia padrão (dias)">
        <Input name="warrantyDefaultDays" type="number" defaultValue={Number(s.warrantyDefaultDays || 90)} />
      </Field>
      <Field label="Entrada padrão (%)">
        <Input name="defaultDownPaymentPercent" type="number" step="0.01" min={0} max={100} defaultValue={Number(s.defaultDownPaymentPercent ?? 60)} />
      </Field>
      <Field label="Termos da OS" className="sm:col-span-2">
        <Textarea name="osTerms" defaultValue={String(s.osTerms || "")} className="min-h-32" />
      </Field>
      <Field label="Cláusulas padrão do contrato (editável)" className="sm:col-span-2">
        <Textarea name="contractClauses" defaultValue={String(s.contractClauses || "")} className="min-h-64" />
      </Field>
      <div className="sm:col-span-2">
        <Button type="submit">Salvar configurações</Button>
      </div>
    </form>
  );
}
