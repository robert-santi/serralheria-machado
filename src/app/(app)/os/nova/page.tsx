import { OsForm } from "@/components/forms/os-form";
import { Button, PageHeader } from "@/components/ui";
import { prisma } from "@/lib/prisma";

export default async function NovaOsPage({ searchParams }: { searchParams: Promise<{ visita?: string }> }) {
  const { visita } = await searchParams;
  const [customers, techs, visits, settings, visit] = await Promise.all([
    prisma.customer.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
    prisma.user.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
    prisma.visit.findMany({ orderBy: { createdAt: "desc" }, include: { customer: { select: { name: true } } }, take: 100 }),
    prisma.settings.findUnique({ where: { id: "main" } }),
    visita ? prisma.visit.findUnique({ where: { id: visita } }) : null,
  ]);
  return (
    <div>
      <PageHeader kicker="Nova OS" title="Abrir ordem de serviço" subtitle="Cliente, tipo de serviço, medidas, material e local de instalação." actions={<Button href="/os" variant="outline">Voltar</Button>} />
      <OsForm
        customers={customers}
        techs={techs}
        visits={visits.map((v) => ({ id: v.id, number: v.number, customerName: v.customer.name }))}
        preset={visit ? { customerId: visit.customerId, visitId: visit.id, serviceType: visit.serviceType, measurements: visit.measurements || "", material: visit.material || "", installAddress: visit.address || "", description: visit.notes || "" } : undefined}
        defaultDownPaymentPercent={settings?.defaultDownPaymentPercent ?? 60}
      />
    </div>
  );
}
