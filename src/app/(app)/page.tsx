import Link from "next/link";
import { BarChart3, ClipboardList, FilePenLine, FileSpreadsheet, HardHat, Package, Ruler, Settings, ShoppingCart, Users, Wallet, Wrench } from "lucide-react";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { money } from "@/lib/format";

const TILES = [
  { href: "/caixa", label: "Caixa", icon: ShoppingCart, color: "from-[#1f8a4d] to-[#3ddc97]", featured: true },
  { href: "/visitas/nova", label: "Nova visita", icon: Ruler, color: "from-[#b45309] to-[#f59e0b]" },
  { href: "/orcamentos/novo", label: "Orçamento", icon: FileSpreadsheet, color: "from-[#1e3a8a] to-[#60a5fa]" },
  { href: "/os/nova", label: "Nova OS", icon: Wrench, color: "from-[#9a3412] to-[#f97316]" },
  { href: "/os?view=kanban", label: "Produção", icon: ClipboardList, color: "from-[#5b4bdb] to-[#8b7cff]" },
  { href: "/clientes", label: "Clientes", icon: Users, color: "from-[#b45309] to-[#f5c518]" },
  { href: "/estoque", label: "Material", icon: Package, color: "from-[#0f6e6b] to-[#2dd4bf]" },
  { href: "/contratos", label: "Contratos", icon: FilePenLine, color: "from-[#334155] to-[#94a3b8]" },
  { href: "/equipe", label: "Funcionários", icon: HardHat, color: "from-[#7c2d12] to-[#fb923c]" },
  { href: "/financeiro", label: "Financeiro", icon: Wallet, color: "from-[#365314] to-[#a3e635]" },
  { href: "/relatorios", label: "Relatórios", icon: BarChart3, color: "from-[#4c1d95] to-[#c4b5fd]" },
  { href: "/configuracoes", label: "Ajustes", icon: Settings, color: "from-[#3f3f46] to-[#a1a1aa]" },
];

export default async function HomeLauncher() {
  const session = await getSession();
  const first = session?.name.split(" ")[0] || "aí";
  const [visitas, producao, aguardando, pendentes, baixo] = await Promise.all([
    prisma.visit.count({ where: { status: "AGENDADA" } }),
    prisma.workOrder.count({ where: { status: "PRODUCAO" } }),
    prisma.workOrder.count({ where: { status: "AGUARDANDO_APROVACAO" } }),
    prisma.payment.aggregate({ where: { status: "PENDENTE" }, _sum: { amount: true }, _count: true }),
    prisma.product.findMany({ where: { active: true }, select: { stock: true, minStock: true } }),
  ]);
  const lowStock = baixo.filter((p) => p.stock <= p.minStock).length;
  const stats = [
    { label: "Visitas agendadas", value: String(visitas), href: "/visitas" },
    { label: "Aguardando aprovação", value: String(aguardando), href: "/os?status=AGUARDANDO_APROVACAO" },
    { label: "Em produção", value: String(producao), href: "/os?view=kanban" },
    { label: "Saldo a receber", value: money(pendentes._sum.amount || 0), href: "/financeiro" },
    { label: "Material em estoque baixo", value: String(lowStock), href: "/estoque" },
  ];
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-2 py-4">
      <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-brass">Serralheria Machado</p>
      <h1 className="display mt-2 text-center text-3xl text-ink sm:text-4xl">Olá, {first}</h1>
      <p className="mt-1 text-center text-sm text-muted">Visita, orçamento, produção e instalação — o que você vai fazer agora?</p>
      <div className="mt-6 flex w-full max-w-3xl flex-wrap justify-center gap-2">
        {stats.map((s) => (
          <Link key={s.label} href={s.href} className="rounded-2xl border border-line bg-card px-4 py-2 text-center hover:border-brass">
            <span className="block text-lg font-bold text-ink">{s.value}</span>
            <span className="block text-[11px] font-semibold uppercase tracking-wide text-muted">{s.label}</span>
          </Link>
        ))}
      </div>
      <div className="mt-8 grid w-full max-w-3xl grid-cols-3 gap-3 sm:grid-cols-4 sm:gap-4">
        {TILES.map((t) => {
          const Icon = t.icon;
          return (
            <Link key={t.href + t.label} href={t.href} className="group flex flex-col items-center gap-2 rounded-3xl p-1">
              <span className={`flex size-[4.6rem] items-center justify-center rounded-[1.6rem] bg-gradient-to-br shadow-[0_10px_28px_rgba(0,0,0,.28)] transition group-active:scale-95 sm:size-24 ${t.color} ${t.featured ? "ring-2 ring-white/40" : ""}`}>
                <Icon className="size-8 text-white sm:size-10" strokeWidth={1.75} />
              </span>
              <span className="text-center text-[11px] font-semibold text-ink sm:text-sm">{t.label}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
