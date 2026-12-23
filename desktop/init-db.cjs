// Inicializa/migra o banco SQLite da Serralheria Machado.
// Aplica o init.sql (gerado do schema Prisma em build) de forma
// idempotente: tabelas/índices com IF NOT EXISTS e colunas novas
// conferidas uma a uma. Nunca apaga dados.
const fs = require("fs");
const path = require("path");

// Colunas adicionadas depois da primeira versão (tabela, coluna, tipo SQL).
const ADDED_COLUMNS = [
  ["WorkOrder", "serviceType", "TEXT NOT NULL DEFAULT 'OUTRO'"],
  ["WorkOrder", "measurements", "TEXT"],
  ["WorkOrder", "material", "TEXT"],
  ["WorkOrder", "installAddress", "TEXT"],
  ["WorkOrder", "downPaymentPercent", "REAL NOT NULL DEFAULT 60"],
  ["WorkOrder", "visitId", "TEXT"],
  ["Quote", "serviceType", "TEXT NOT NULL DEFAULT 'OUTRO'"],
  ["Quote", "measurements", "TEXT"],
  ["Quote", "material", "TEXT"],
  ["Quote", "installAddress", "TEXT"],
  ["Quote", "materialCost", "REAL NOT NULL DEFAULT 0"],
  ["Quote", "laborCost", "REAL NOT NULL DEFAULT 0"],
  ["Quote", "downPaymentPercent", "REAL NOT NULL DEFAULT 60"],
  ["Quote", "visitId", "TEXT"],
  ["QuoteItem", "unit", "TEXT NOT NULL DEFAULT 'un'"],
  ["Product", "unit", "TEXT NOT NULL DEFAULT 'un'"],
  ["Product", "supplierCode", "TEXT"],
  ["Service", "serviceType", "TEXT NOT NULL DEFAULT 'OUTRO'"],
  ["Service", "description", "TEXT"],
  ["Payment", "kind", "TEXT NOT NULL DEFAULT 'AVULSO'"],
  ["Payment", "dueDate", "DATETIME"],
  ["User", "mustChangePassword", "BOOLEAN NOT NULL DEFAULT false"],
  ["Settings", "shopLogo", "TEXT NOT NULL DEFAULT ''"],
  ["Settings", "businessHours", "TEXT NOT NULL DEFAULT ''"],
  ["Settings", "nextVisitNumber", "INTEGER NOT NULL DEFAULT 1"],
  ["Settings", "nextContractNumber", "INTEGER NOT NULL DEFAULT 1"],
  ["Settings", "nextReceiptNumber", "INTEGER NOT NULL DEFAULT 1"],
  ["Settings", "defaultDownPaymentPercent", "REAL NOT NULL DEFAULT 60"],
  ["Settings", "contractClauses", "TEXT NOT NULL DEFAULT ''"],
];

async function main() {
  const { PrismaClient } = require("@prisma/client");
  const prisma = new PrismaClient({ datasourceUrl: process.env.DATABASE_URL });

  const raw = fs.readFileSync(path.join(__dirname, "init.sql"), "utf8");
  const statements = raw
    .split("\n")
    .filter((line) => !line.trim().startsWith("--"))
    .join("\n")
    .split(/;\s*\n/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) =>
      s
        .replace(/^CREATE TABLE /i, "CREATE TABLE IF NOT EXISTS ")
        .replace(/^CREATE UNIQUE INDEX /i, "CREATE UNIQUE INDEX IF NOT EXISTS ")
        .replace(/^CREATE INDEX /i, "CREATE INDEX IF NOT EXISTS ")
    );
  for (const stmt of statements) {
    await prisma.$executeRawUnsafe(stmt);
  }

  for (const [table, column, type] of ADDED_COLUMNS) {
    const cols = await prisma.$queryRawUnsafe(`PRAGMA table_info("${table}")`);
    const names = new Set((cols || []).map((c) => c.name));
    if (names.size && !names.has(column)) {
      await prisma.$executeRawUnsafe(`ALTER TABLE "${table}" ADD COLUMN "${column}" ${type}`);
      console.log(`Migração: ${table}.${column} adicionada.`);
    }
  }
  console.log("Banco conferido/inicializado.");
  await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
