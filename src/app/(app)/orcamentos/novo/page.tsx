import { QuoteForm } from "@/components/forms/simple-forms";
import { Button, Card, PageHeader } from "@/components/ui";
import { prisma } from "@/lib/prisma";

export default async function NovoOrcamentoPage({ searchParams }: { searchParams: Promise<{ visita?: string }> }) {
  const { visita } = await searchParams;
  const [customers, visits, settings, visit] = await Promise.all([
    prisma.customer.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
    prisma.visit.findMany({ orderBy: { createdAt: "desc" }, include: { customer: { select: { name: true } } }, take: 100 }),
    prisma.settings.findUnique({ where: { id: "main" } }),
    visita ? prisma.visit.findUnique({ where: { id: visita } }) : null,
  ]);
  return (
    <div>
      <PageHeader kicker="Orçamentos" title="Novo orçamento manual" subtitle="Itens livres + custo do material e mão de obra digitados." actions={<Button href="/orcamentos" variant="outline">Voltar</Button>} />
      <Card>
        {customers.length === 0 ? (
          <p className="text-sm text-muted">Cadastre um cliente primeiro.</p>
        ) : (
          <QuoteForm
            customers={customers}
            visits={visits.map((v) => ({ id: v.id, number: v.number, customerId: v.customerId, customerName: v.customer.name }))}
            preset={visit ? { customerId: visit.customerId, visitId: visit.id, serviceType: visit.serviceType, measurements: visit.measurements || "", material: visit.material || "", installAddress: visit.address || "" } : undefined}
            defaultDownPaymentPercent={settings?.defaultDownPaymentPercent ?? 60}
          />
        )}
      </Card>
    </div>
  );
}
