import { AppShell } from "@/components/app-shell";
import { getSession } from "@/lib/auth";
import { ROLES, type Role } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session) redirect("/login");
  // Senha temporária: troca obrigatória antes de usar.
  const me = await prisma.user.findUnique({
    where: { id: session.id },
    select: { mustChangePassword: true, role: true },
  });
  if (me?.mustChangePassword) redirect("/trocar-senha");
  const [settings, users] = await Promise.all([
    prisma.settings.findUnique({
      where: { id: "main" },
      select: { tradeName: true, businessHours: true },
    }),
    // Logins ativos para o seletor/troca de usuário do cabeçalho.
    prisma.user.findMany({
      where: { active: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true, role: true },
    }),
  ]);
  return (
    <AppShell
      user={{
        id: session.id,
        name: session.name,
        role: ROLES[(me?.role || session.role) as Role] || session.role,
        roleKey: me?.role || session.role,
      }}
      users={users}
      companyName={settings?.tradeName?.trim() || "Serralheria Machado"}
      businessHours={settings?.businessHours || ""}
    >
      {children}
    </AppShell>
  );
}
