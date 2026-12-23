import path from "path";
import { Card, PageHeader } from "@/components/ui";
import { SettingsForm } from "@/components/forms/simple-forms";
import { ThemePicker } from "@/components/theme-picker";
import { UpdateCheck } from "@/components/update-check";
import { BackupCard } from "@/components/system-cards";
import { BusinessHoursCard } from "@/components/business-hours";
import { ShopLogoCard } from "@/components/shop-logo-card";
import { ChangeOwnPasswordForm } from "@/components/password-forms";
import { prisma } from "@/lib/prisma";
import { dataDir, listBackups, readBackupConfig } from "@/lib/backup";
import { dateTime } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function ConfigPage() {
  const s =
    (await prisma.settings.findUnique({ where: { id: "main" } })) ??
    (await prisma.settings.create({ data: { id: "main" } }));
  const cfg = readBackupConfig();
  const backups = listBackups().map((b) => ({
    name: b.name,
    path: b.path,
    sizeKb: Math.round(b.size / 1024),
    when: dateTime(b.modifiedAt),
  }));
  return (
    <div>
      <PageHeader
        kicker="Sistema"
        title="Configurações da serralheria"
        subtitle="Dados da empresa (preencha endereço, telefone e CNPJ), entrada padrão, cláusulas do contrato, backup local e tema."
      />
      <Card>
        <SettingsForm s={s as unknown as Record<string, string | number>} />
      </Card>
      <Card className="mt-4">
        <ShopLogoCard shopLogo={s.shopLogo || ""} />
      </Card>
      <Card className="mt-4">
        <BusinessHoursCard businessHours={s.businessHours || ""} />
      </Card>
      <Card className="mt-4">
        <BackupCard
          dir={cfg.dir ?? ""}
          defaultDir={path.join(dataDir(), "backups")}
          lastBackup={cfg.lastBackupAt ? dateTime(cfg.lastBackupAt) : null}
          lastError={cfg.lastError || null}
          backups={backups}
        />
      </Card>
      <Card className="mt-4">
        <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">Minha senha</p>
        <p className="mb-3 text-sm text-muted">
          Troque a senha do seu login. Para redefinir a senha de outro login, use a tela Funcionários.
        </p>
        <div className="max-w-sm">
          <ChangeOwnPasswordForm />
        </div>
      </Card>
      <Card className="mt-4">
        <ThemePicker />
      </Card>
      <Card className="mt-4">
        <UpdateCheck />
      </Card>
    </div>
  );
}
