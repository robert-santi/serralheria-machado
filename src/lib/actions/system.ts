"use server";

import fs from "fs";
import { revalidatePath } from "next/cache";
import { formStr, requireFinance } from "./helpers";
import { createBackupNow, requestRestore, writeBackupConfig } from "@/lib/backup";
import { prisma } from "@/lib/prisma";

export type ActionState = { ok?: boolean; error?: string; message?: string };

export async function backupNowAction(): Promise<ActionState> {
  await requireFinance();
  try {
    const info = await createBackupNow();
    revalidatePath("/configuracoes");
    return { ok: true, message: `Backup criado: ${info.name}` };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    try {
      writeBackupConfig({ lastError: msg });
    } catch {
      /* ignore */
    }
    return { error: `Não foi possível fazer o backup: ${msg}` };
  }
}

export async function saveBackupDirAction(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  await requireFinance();
  const dir = formStr(formData, "dir");
  try {
    if (dir) fs.mkdirSync(dir, { recursive: true });
    writeBackupConfig({ dir });
    revalidatePath("/configuracoes");
    return { ok: true, message: dir ? `Pasta de backup: ${dir}` : "Pasta padrão restaurada." };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return { error: `Pasta inválida ou sem permissão: ${msg}` };
  }
}

export async function requestRestoreAction(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  await requireFinance();
  const target = formStr(formData, "path");
  try {
    requestRestore(target);
    return {
      ok: true,
      message: "Restauração registrada. O programa vai reiniciar e trocar o banco.",
    };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return { error: msg };
  }
}

// ---- Horário de funcionamento ----------------------------------------------
export async function saveBusinessHoursAction(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  await requireFinance();
  const { parseBusinessHours } = await import("@/lib/business-hours");
  const raw = formStr(formData, "businessHours");
  if (raw && !parseBusinessHours(raw)) {
    return { error: "Horários inválidos. Confira abertura e fechamento de cada dia." };
  }
  await prisma.settings.upsert({
    where: { id: "main" },
    update: { businessHours: raw },
    create: { id: "main", businessHours: raw },
  });
  revalidatePath("/configuracoes");
  revalidatePath("/", "layout");
  return {
    ok: true,
    message: raw
      ? "Horário de funcionamento salvo. O selo do topo já usa ele."
      : "Horário de funcionamento apagado.",
  };
}

// ---- Logo da loja (cabeçalho dos impressos) --------------------------------
// Guardada como data URL no banco: sobrevive a backup local e restauração, sem arquivo solto para perder.
const SHOP_LOGO_MAX = 512 * 1024;

export async function saveShopLogoAction(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  await requireFinance();
  const file = formData.get("logo");
  if (!(file instanceof File) || file.size === 0)
    return { error: "Escolha um arquivo de imagem (PNG ou JPG)." };
  if (file.size > SHOP_LOGO_MAX)
    return {
      error: `Imagem muito grande (${Math.round(file.size / 1024)} KB). O limite é 512 KB — reduza a logo e tente de novo.`,
    };
  const bytes = Buffer.from(await file.arrayBuffer());
  const isPng =
    bytes.length > 8 &&
    bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
  const isJpeg = bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (!isPng && !isJpeg)
    return { error: "Formato não aceito. Envie a logo em PNG ou JPG." };
  const dataUrl = `data:image/${isPng ? "png" : "jpeg"};base64,${bytes.toString("base64")}`;
  await prisma.settings.upsert({
    where: { id: "main" },
    update: { shopLogo: dataUrl },
    create: { id: "main", shopLogo: dataUrl },
  });
  revalidatePath("/configuracoes");
  return { ok: true, message: "Logo salva. Ela já sai no cabeçalho da OS, do orçamento, do contrato e dos recibos." };
}

export async function removeShopLogoAction(
  _prev: ActionState,
  _formData: FormData
): Promise<ActionState> {
  await requireFinance();
  await prisma.settings.updateMany({ where: { id: "main" }, data: { shopLogo: "" } });
  revalidatePath("/configuracoes");
  return { ok: true, message: "Logo removida. Os impressos voltam a sair só com o nome da loja." };
}
