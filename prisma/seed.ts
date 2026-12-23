import { PrismaClient } from "@prisma/client";
import { DEFAULT_CONTRACT_CLAUSES } from "../src/lib/contract-default";

const prisma = new PrismaClient();

// Catálogo inicial de serviços da serralheria (editável em Catálogo).
// Preço zerado de propósito: orçamento é manual (material + mão de obra).
const SERVICES: { name: string; category: string; serviceType: string }[] = [
  { name: "Portão basculante", category: "Portões", serviceType: "PORTAO" },
  { name: "Portão deslizante", category: "Portões", serviceType: "PORTAO" },
  { name: "Portão social / pedestre", category: "Portões", serviceType: "PORTAO" },
  { name: "Grade de janela", category: "Grades", serviceType: "GRADE" },
  { name: "Grade de porta / proteção", category: "Grades", serviceType: "GRADE" },
  { name: "Estrutura metálica / cobertura", category: "Estruturas", serviceType: "ESTRUTURA" },
  { name: "Escada metálica", category: "Estruturas", serviceType: "ESTRUTURA" },
  { name: "Esquadria de ferro", category: "Esquadrias", serviceType: "ESQUADRIA" },
  { name: "Esquadria de alumínio", category: "Esquadrias", serviceType: "ESQUADRIA" },
  { name: "Soldagem em geral", category: "Soldagem", serviceType: "SOLDAGEM" },
  { name: "Manutenção / reparo em portão", category: "Manutenção", serviceType: "MANUTENCAO" },
  { name: "Troca de fechadura / ferragem", category: "Manutenção", serviceType: "MANUTENCAO" },
];

async function main() {
  // Só garante configurações iniciais. NÃO cria usuário: no primeiro
  // acesso o programa abre a tela de configuração inicial (login simples,
  // sem papéis). Dados da empresa (endereço/telefone/CNPJ) ficam vazios
  // para preencher em Configurações — nada é inventado.
  await prisma.settings.upsert({
    where: { id: "main" },
    update: {},
    create: {
      id: "main",
      companyName: "Serralheria Machado",
      tradeName: "Serralheria Machado",
      document: "",
      phone: "",
      email: "",
      website: "",
      city: "",
      state: "",
      contractClauses: DEFAULT_CONTRACT_CLAUSES,
      defaultDownPaymentPercent: 60,
    },
  });
  const s = await prisma.settings.findUnique({ where: { id: "main" } });
  if (s && !s.contractClauses) {
    await prisma.settings.update({ where: { id: "main" }, data: { contractClauses: DEFAULT_CONTRACT_CLAUSES } });
  }
  const count = await prisma.service.count();
  if (count === 0) {
    for (const svc of SERVICES) {
      await prisma.service.create({ data: { ...svc, defaultPrice: 0, estimatedMinutes: 480, active: true } });
    }
  }
  console.log("Configurações iniciais garantidas.");
}

main()
  .then(() => prisma.$disconnect())
  .catch((e) => {
    console.error(e);
    prisma.$disconnect();
    process.exit(1);
  });
