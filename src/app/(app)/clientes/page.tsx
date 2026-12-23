import { Button, Card, Empty, PageHeader, TableWrap, Td, Th } from "@/components/ui";
import { prisma } from "@/lib/prisma";
import { documentBr, phone } from "@/lib/format";
import Link from "next/link";

export default async function ClientesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const customers = await prisma.customer.findMany({
    where: q
      ? {
          OR: [
            { name: { contains: q } },
            { document: { contains: q } },
            { phone: { contains: q } },
            { email: { contains: q } },
          ],
        }
      : undefined,
    orderBy: { name: "asc" },
    include: { _count: { select: { workOrders: true, visits: true, quotes: true } } },
  });
  return (
    <div>
      <PageHeader
        kicker="Cadastros"
        title="Clientes"
        subtitle="Pessoa física, empresa e condomínio — visitas, orçamentos e OS."
        actions={<Button href="/clientes/novo">Novo cliente</Button>}
      />
      <form className="mb-4">
        <input
          name="q"
          defaultValue={q}
          placeholder="Nome, CPF/CNPJ, telefone…"
          className="h-10 w-full max-w-md rounded-xl border border-line bg-card px-3 text-sm"
        />
      </form>
      <Card pad={false}>
        {customers.length === 0 ? (
          <Empty title="Nenhum cliente" text="Cadastre o primeiro cliente da serralheria." action={<Button href="/clientes/novo">Cadastrar</Button>} />
        ) : (
          <TableWrap>
            <thead>
              <tr>
                <Th>Cliente</Th>
                <Th>Documento</Th>
                <Th>Contato</Th>
                <Th>Cidade</Th>
                <Th>Visitas</Th>
                <Th>Orçamentos</Th>
                <Th>OS</Th>
              </tr>
            </thead>
            <tbody>
              {customers.map((c) => (
                <tr key={c.id} className="hover:bg-paper/50">
                  <Td>
                    <Link href={`/clientes/${c.id}`} className="font-semibold hover:underline">
                      {c.name}
                    </Link>
                    <p className="text-xs text-muted">
                      {c.type === "PJ" ? "Pessoa jurídica" : "Pessoa física"}
                      {!c.active ? " · inativo" : ""}
                    </p>
                  </Td>
                  <Td>{documentBr(c.document)}</Td>
                  <Td>
                    {phone(c.phone)}
                    <p className="text-xs text-muted">{c.email}</p>
                  </Td>
                  <Td>
                    {c.city || "—"}
                    {c.state ? `/${c.state}` : ""}
                  </Td>
                  <Td>{c._count.visits}</Td>
                  <Td>{c._count.quotes}</Td>
                  <Td>{c._count.workOrders}</Td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
        )}
      </Card>
    </div>
  );
}
