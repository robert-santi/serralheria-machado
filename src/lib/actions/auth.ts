"use server";

import {
  login as doLogin,
  loginByUserId,
  clearSession,
  createSession,
  getSession,
  hashPassword,
  normalizePassword,
  verifyPassword,
} from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export type PasswordActionState = {
  ok?: boolean;
  error?: string;
  message?: string;
};

function validateNewPassword(
  password: string,
  confirmPassword: string
): string | null {
  if (normalizePassword(password).length < 6) {
    return "A senha precisa ter pelo menos 6 caracteres.";
  }
  if (password !== confirmPassword) {
    return "As senhas não coincidem.";
  }
  return null;
}

export async function loginAction(prev: { error?: string } | null, formData: FormData) {
  const userId = String(formData.get("userId") || "");
  const email = String(formData.get("email") || "");
  const password = String(formData.get("password") || "");
  // Caminho principal: usuário selecionado pelo nome na tela. E-mail fica
  // como alternativa discreta (ex.: dois funcionários com o mesmo nome).
  const res = userId
    ? await loginByUserId(userId, password)
    : await doLogin(email, password);
  if ("error" in res && res.error) return { error: res.error };
  // Senha temporária definida pelo admin: troca obrigatória antes de usar.
  if ("mustChangePassword" in res && res.mustChangePassword) {
    redirect("/trocar-senha");
  }
  redirect("/");
}

// ---- Trocar de usuário sem fechar o programa (cabeçalho) -------------------
// Quem está atendendo entra com o próprio login: escolher o nome e digitar
// a senha dele troca a sessão na hora (menus/permissões recalculam no
// próximo render). Troca NUNCA é livre: exige a senha do usuário destino,
// com o mesmo limite de tentativas do login.
export async function switchUserAction(
  _prev: { error?: string; ok?: boolean } | null,
  formData: FormData
): Promise<{ error?: string; ok?: boolean }> {
  const session = await getSession();
  if (!session) return { error: "Sua sessão expirou. Faça login novamente." };
  const userId = String(formData.get("userId") || "");
  const password = String(formData.get("password") || "");
  if (!userId) return { error: "Selecione o usuário." };
  if (userId === session.id) return { error: "Você já está usando este usuário." };
  const res = await loginByUserId(userId, password);
  if ("error" in res && res.error) return { error: res.error };
  if ("mustChangePassword" in res && res.mustChangePassword) {
    redirect("/trocar-senha");
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function setupAction(prev: { error?: string } | null, formData: FormData) {
  const name = String(formData.get("name") || "").trim();
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");
  const confirmPassword = String(formData.get("confirmPassword") || "");
  if (!name || !email || !password) {
    return { error: "Preencha nome, e-mail e senha." };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: "Digite um e-mail válido." };
  }
  const passwordError = validateNewPassword(password, confirmPassword);
  if (passwordError) return { error: passwordError };
  const count = await prisma.user.count();
  if (count > 0) {
    return { error: "O acesso inicial já foi configurado. Faça login." };
  }
  const user = await prisma.user.create({
    data: {
      name,
      email,
      passwordHash: await hashPassword(password),
      role: "ADMIN",
    },
  });
  await createSession({
    id: user.id,
    name: user.name,
    email: user.email,
    role: "ADMIN",
  });
  redirect("/");
}

export async function logoutAction() {
  await clearSession();
  redirect("/login");
}

// ---- Trocar a própria senha (logado) ---------------------------------------
// Serve tanto em Configurações quanto na troca obrigatória após senha
// temporária (/trocar-senha): nos dois casos exige a senha atual.
export async function changeOwnPasswordAction(
  _prev: PasswordActionState,
  formData: FormData
): Promise<PasswordActionState> {
  const session = await getSession();
  if (!session) return { error: "Sua sessão expirou. Faça login novamente." };
  const currentPassword = String(formData.get("currentPassword") || "");
  const newPassword = String(formData.get("newPassword") || "");
  const confirmPassword = String(formData.get("confirmPassword") || "");
  const user = await prisma.user.findUnique({ where: { id: session.id } });
  if (!user || !user.active) {
    return { error: "Usuário não encontrado ou inativo." };
  }
  const ok = await verifyPassword(
    normalizePassword(currentPassword),
    user.passwordHash
  );
  if (!ok) return { error: "A senha atual está incorreta." };
  const passwordError = validateNewPassword(newPassword, confirmPassword);
  if (passwordError) return { error: passwordError };
  if (normalizePassword(newPassword) === normalizePassword(currentPassword)) {
    return { error: "A nova senha precisa ser diferente da atual." };
  }
  await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash: await hashPassword(newPassword),
      mustChangePassword: false,
    },
  });
  return { ok: true, message: "Senha alterada com sucesso." };
}

// ---- Redefinir a senha de um usuário (Funcionários) a senha de um usuário (Equipe) --------------------------
// Define uma senha temporária e marca troca obrigatória no próximo login:
// o funcionário entra com a temporária e o programa pede a senha definitiva
// antes de qualquer tela.
export async function resetUserPasswordAction(
  _prev: PasswordActionState,
  formData: FormData
): Promise<PasswordActionState> {
  const session = await getSession();
  if (!session) return { error: "Sua sessão expirou. Faça login novamente." };
  const userId = String(formData.get("userId") || "");
  const tempPassword = String(formData.get("tempPassword") || "");
  const confirmPassword = String(formData.get("confirmPassword") || "");
  const target = await prisma.user.findUnique({ where: { id: userId } });
  if (!target) return { error: "Usuário não encontrado." };
  const passwordError = validateNewPassword(tempPassword, confirmPassword);
  if (passwordError) return { error: passwordError };
  await prisma.user.update({
    where: { id: target.id },
    data: {
      passwordHash: await hashPassword(tempPassword),
      mustChangePassword: true,
    },
  });
  revalidatePath("/equipe");
  return {
    ok: true,
    message: `Senha temporária definida para ${target.name}. No próximo login, o programa vai pedir a troca.`,
  };
}

