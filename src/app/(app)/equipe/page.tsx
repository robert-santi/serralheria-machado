import { Badge, Button, Card, Field, Input, PageHeader, Select, TableWrap, Td, Textarea, Th } from "@/components/ui";
import { UserForm } from "@/components/forms/simple-forms";
import { RecordActions } from "@/components/record-actions";
import { PrintFormatButton } from "@/components/print-format-button";
import { prisma } from "@/lib/prisma";
import { dateOnly, money } from "@/lib/format";
import { PAYMENT_METHODS } from "@/lib/constants";
import { deleteUser, setUserActive } from "@/lib/actions/misc";
import { upsertEmployee, setEmployeeActive, addEmployeeEntry, deleteEmployeeEntry, createEmployeeReceipt } from "@/lib/actions/serralheria";
import { ResetUserPasswordForm } from "@/components/password-forms";
import Link from "next/link";

export default async function EquipePage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string; editUser?: string; recibo?: string }>;
}) {
  const { edit, editUser, recibo } = await searchParams;
  const [employees, users, orders, receipts] = await Promise.all([
    prisma.employee.findMany({
      orderBy: { name: "asc" },
      include: { entries: { orderBy: { date: "desc" }, include: { workOrder: { select: { number: true } } } } },
    }),
    prisma.user.findMany({ orderBy: { name: "asc" } }),
    prisma.workOrder.findMany({ where: { status: { notIn: ["ENTREGUE", "CANCELADA"] } }, orderBy: { createdAt: "desc" }, select: { id: true, number: true }, take: 100 }),
    prisma.employeeReceipt.findMany({ orderBy: { createdAt: "desc" }, include: { employee: true, entries: true }, take: 20 }),
  ]);
  const editing = employees.find((e) => e.id === edit);
  const editingUser = users.find((u) => u.id === editUser);
  const newReceipt = receipts.find((r) => r.id === recibo);

  return (
    <div>
      <PageHeader kicker="Pessoas" title="Funcionários" subtitle="Cadastro, serviços que cada um presta e recibo de pagamento (A4/80/54mm)." />
      {newReceipt && (
        <Card className="mb-4 border-ok/50">
          <p className="text-sm">
            Recibo <strong>{newReceipt.number}</strong> gerado para <strong>{newReceipt.employee.name}</strong> — {money(newReceipt.total)}.
          </p>
          <div className="mt-2">
            <PrintFormatButton href={`/api/pdf/recibo-funcionario/${newReceipt.id}`} label="Imprimir recibo" />
          </div>
        </Card>
      )}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {employees.length === 0 && (
            <Card><p className="text-sm text-muted">Nenhum funcionário cadastrado ainda. Cadastre ao lado (ex.: soldador, ajudante, instalador).</p></Card>
          )}
          {employees.map((emp) => {
            const open = emp.entries.filter((e) => !e.paid);
            const openTotal = open.reduce((s, e) => s + e.amount, 0);
            return (
              <Card key={emp.id} className={!emp.active ? "opacity-60" : ""}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold">{emp.name} {!emp.active && <Badge color="zinc">Inativo</Badge>}</p>
                    <p className="text-xs text-muted">
                      {[emp.jobTitle, emp.phone, emp.document].filter(Boolean).join(" · ") || "—"}
                    </p>
                    {emp.services && <p className="mt-1 text-sm"><span className="text-muted">Serviços:</span> {emp.services}</p>}
                    {emp.notes && <p className="text-xs text-muted">{emp.notes}</p>}
                  </div>
                  <div className="space-y-1 text-right">
                    <Link href={`/equipe?edit=${emp.id}`} className="block text-xs font-semibold text-brass hover:underline">Editar</Link>
                    <RecordActions
                      active={emp.active}
                      inactivate={setEmployeeActive.bind(null, emp.id, false)}
                      activate={setEmployeeActive.bind(null, emp.id, true)}
                      destroy={setEmployeeActive.bind(null, emp.id, false)}
                    />
                  </div>
                </div>

                <div className="mt-4 border-t border-line pt-3">
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted">
                    Serviços em aberto — {money(openTotal)}
                  </p>
                  <ul className="mt-2 divide-y divide-line/60 text-sm">
                    {open.length === 0 && <li className="py-1 text-muted">Nada em aberto.</li>}
                    {open.map((e) => (
                      <li key={e.id} className="flex items-center justify-between gap-2 py-1.5">
                        <span>{e.description}{e.workOrder ? ` · ${e.workOrder.number}` : ""} <span className="text-xs text-muted">{dateOnly(e.date)}</span></span>
                        <span className="flex items-center gap-3">
                          <strong>{money(e.amount)}</strong>
                          <form action={deleteEmployeeEntry.bind(null, e.id)}>
                            <button className="text-xs text-danger hover:underline">excluir</button>
                          </form>
                        </span>
                      </li>
                    ))}
                  </ul>
                  <form action={addEmployeeEntry} className="mt-3 grid gap-2 sm:grid-cols-4">
                    <input type="hidden" name="employeeId" value={emp.id} />
                    <Field label="Serviço prestado"><Input name="description" required placeholder="Ex.: solda do portão X" /></Field>
                    <Field label="Valor a pagar (R$)"><Input name="amount" type="number" step="0.01" required /></Field>
                    <Field label="OS (opcional)">
                      <Select name="workOrderId">
                        <option value="">—</option>
                        {orders.map((o) => (<option key={o.id} value={o.id}>{o.number}</option>))}
                      </Select>
                    </Field>
                    <Field label="Data"><Input name="date" type="date" /></Field>
                    <div className="sm:col-span-4"><Button type="submit" size="sm" variant="outline">Lançar serviço</Button></div>
                  </form>
                  {open.length > 0 && (
                    <form action={createEmployeeReceipt} className="mt-3 flex flex-wrap items-end gap-2 rounded-xl bg-paper-2 p-3">
                      <input type="hidden" name="employeeId" value={emp.id} />
                      <Field label="Forma de pagamento">
                        <Select name="method" defaultValue="PIX">
                          {Object.entries(PAYMENT_METHODS).map(([k, v]) => (<option key={k} value={k}>{v}</option>))}
                        </Select>
                      </Field>
                      <Button type="submit" size="sm">Pagar e gerar recibo ({money(openTotal)})</Button>
                      <span className="text-xs text-muted">Fecha todos os serviços em aberto e lança a saída no caixa aberto.</span>
                    </form>
                  )}
                </div>
              </Card>
            );
          })}

          {receipts.length > 0 && (
            <Card pad={false}>
              <p className="px-4 pt-4 text-[11px] font-bold uppercase tracking-[0.14em] text-muted">Recibos de funcionários</p>
              <TableWrap>
                <thead><tr><Th>Recibo</Th><Th>Funcionário</Th><Th>Serviços</Th><Th>Total</Th><Th>Data</Th><Th>Imprimir</Th></tr></thead>
                <tbody>
                  {receipts.map((r) => (
                    <tr key={r.id}>
                      <Td className="font-medium">{r.number}</Td>
                      <Td>{r.employee.name}</Td>
                      <Td>{r.entries.length}</Td>
                      <Td>{money(r.total)}</Td>
                      <Td>{dateOnly(r.createdAt)}</Td>
                      <Td><PrintFormatButton href={`/api/pdf/recibo-funcionario/${r.id}`} label="Recibo" /></Td>
                    </tr>
                  ))}
                </tbody>
              </TableWrap>
            </Card>
          )}
        </div>

        <div className="space-y-4">
          <Card>
            <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
              {editing ? "Editar funcionário" : "Novo funcionário"}
            </p>
            <form action={upsertEmployee} className="grid gap-3">
              {editing && <input type="hidden" name="id" value={editing.id} />}
              <Field label="Nome"><Input name="name" required defaultValue={editing?.name} /></Field>
              <Field label="Função"><Input name="jobTitle" defaultValue={editing?.jobTitle || ""} placeholder="Soldador, ajudante, instalador…" /></Field>
              <Field label="Serviços que presta"><Textarea name="services" defaultValue={editing?.services || ""} placeholder="Ex.: portões, grades, instalação, pintura" /></Field>
              <Field label="Telefone / WhatsApp"><Input name="phone" defaultValue={editing?.phone || ""} /></Field>
              <Field label="CPF (opcional)"><Input name="document" defaultValue={editing?.document || ""} /></Field>
              <Field label="Observações"><Textarea name="notes" defaultValue={editing?.notes || ""} /></Field>
              <Button type="submit">{editing ? "Salvar funcionário" : "Cadastrar funcionário"}</Button>
              {editing && <Link href="/equipe" className="text-xs text-brass underline">Cancelar edição</Link>}
            </form>
          </Card>

          <Card>
            <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">Logins do sistema</p>
            <p className="mb-3 text-xs text-muted">Uso interno: todos os logins têm acesso igual, sem papéis.</p>
            <ul className="mb-4 space-y-2 text-sm">
              {users.map((u) => (
                <li key={u.id} className={!u.active ? "opacity-60" : ""}>
                  <p className="font-medium">{u.name} {!u.active && <Badge color="zinc">Inativo</Badge>}</p>
                  <p className="text-xs text-muted">{u.email}</p>
                  <div className="mt-1 flex flex-wrap gap-3">
                    <Link href={`/equipe?editUser=${u.id}`} className="text-xs font-semibold text-brass hover:underline">Editar</Link>
                    <ResetUserPasswordForm userId={u.id} userName={u.name} />
                    <RecordActions active={u.active} inactivate={setUserActive.bind(null, u.id, false)} activate={setUserActive.bind(null, u.id, true)} destroy={deleteUser.bind(null, u.id)} />
                  </div>
                </li>
              ))}
            </ul>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">{editingUser ? "Editar login" : "Novo login"}</p>
            <UserForm user={editingUser} />
            {editingUser && <Link href="/equipe" className="mt-2 inline-block text-xs text-brass underline">Cancelar edição</Link>}
          </Card>
        </div>
      </div>
    </div>
  );
}
