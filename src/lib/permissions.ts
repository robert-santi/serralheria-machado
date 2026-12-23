import type { Role } from "./constants";
// Uso interno dos donos: sem permissão por função. Quem tem login vê e
// usa tudo; as funções abaixo existem para compatibilidade com as telas.
export const OPERATIONAL_ROLES: Role[] = ["ADMIN", "FINANCEIRO", "ATENDENTE", "TECNICO"];
export const FINANCE_ROLES: Role[] = OPERATIONAL_ROLES;
export const ADMIN_ROLES: Role[] = OPERATIONAL_ROLES;
export function rolesForArea(_href: string): Role[] { return OPERATIONAL_ROLES; }
export function canAccessArea(_role: string, _href: string): boolean { return true; }
export function isAdmin(_role: string): boolean { return true; }
export function canSeeFinance(_role: string): boolean { return true; }
