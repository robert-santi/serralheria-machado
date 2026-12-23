// Serralheria Machado — constantes do sistema interno.
// Sem papéis/permissões por função: quem tem login usa tudo (donos).
export const ROLES = {
  ADMIN: "Usuário",
  ATENDENTE: "Usuário",
  TECNICO: "Usuário",
  FINANCEIRO: "Usuário",
} as const;
export type Role = keyof typeof ROLES;

// Fluxo: visita/medição → orçamento → aprovação → produção → instalação/entrega.
export const OS_STATUS = {
  VISITA: { label: "Visita / medição", color: "sky", step: 0 },
  ORCAMENTO: { label: "Orçamento", color: "indigo", step: 1 },
  AGUARDANDO_APROVACAO: { label: "Aguardando aprovação", color: "amber", step: 2 },
  APROVADA: { label: "Aprovada", color: "teal", step: 3 },
  PRODUCAO: { label: "Em produção", color: "blue", step: 4 },
  PRONTA: { label: "Pronta p/ instalar", color: "emerald", step: 5 },
  INSTALACAO: { label: "Instalação / entrega", color: "violet", step: 6 },
  ENTREGUE: { label: "Entregue", color: "teal", step: 7 },
  GARANTIA: { label: "Garantia / retorno", color: "rose", step: 8 },
  CANCELADA: { label: "Cancelada", color: "zinc", step: 9 },
} as const;
export type OsStatus = keyof typeof OS_STATUS;
export const OS_FLOW: OsStatus[] = ["VISITA","ORCAMENTO","AGUARDANDO_APROVACAO","APROVADA","PRODUCAO","PRONTA","INSTALACAO","ENTREGUE"];

export const PHOTO_KINDS = {
  MEDICAO: "Medição / local",
  ANTES: "Antes",
  PRODUCAO: "Produção",
  DEPOIS: "Instalado / depois",
  OUTRO: "Outro",
} as const;

export const PRIORITY = {
  BAIXA: { label: "Baixa", color: "zinc" },
  NORMAL: { label: "Normal", color: "sky" },
  ALTA: { label: "Alta", color: "amber" },
  URGENTE: { label: "Urgente", color: "rose" },
} as const;

export const ORIGIN = {
  BALCAO: "Balcão / loja",
  WHATSAPP: "WhatsApp",
  TELEFONE: "Telefone",
  INDICACAO: "Indicação",
  CONDOMINIO: "Condomínio",
  OUTRO: "Outro",
} as const;

export const SERVICE_TYPES = {
  PORTAO: "Portão",
  GRADE: "Grade",
  ESTRUTURA: "Estrutura metálica",
  ESQUADRIA: "Esquadria",
  SOLDAGEM: "Soldagem",
  MANUTENCAO: "Manutenção / reparo",
  OUTRO: "Outro",
} as const;
export type ServiceType = keyof typeof SERVICE_TYPES;
export const DEVICE_TYPES = SERVICE_TYPES;

export const PRODUCT_CATEGORIES = {
  BARRA: "Barra / perfil",
  CHAPA: "Chapa",
  TUBO: "Tubo",
  CONSUMIVEL: "Consumível (eletrodo, disco…)",
  TINTA: "Tinta / fundo",
  FERRAGEM: "Ferragem / fechadura",
  OUTRO: "Outro material",
} as const;

export const STOCK_UNITS = ["un","barra","m","kg","chapa","lata","caixa","par","jogo"] as const;

export const STOCK_MOVE_TYPES = {
  ENTRADA: { label: "Entrada", color: "emerald", sign: 1 },
  SAIDA: { label: "Saída", color: "rose", sign: -1 },
  AJUSTE: { label: "Ajuste para mais", color: "sky", sign: 1 },
  AJUSTE_MENOS: { label: "Ajuste para menos", color: "amber", sign: -1 },
} as const;
export type StockMoveType = keyof typeof STOCK_MOVE_TYPES;

export const PAYMENT_METHODS = {
  PIX: "Pix",
  DINHEIRO: "Dinheiro",
  DEBITO: "Cartão de débito",
  CREDITO: "Cartão de crédito",
  BOLETO: "Boleto",
  TRANSFERENCIA: "Transferência",
} as const;

export const PAYMENT_KINDS = {
  ENTRADA: "Entrada",
  SALDO: "Saldo / restante",
  PARCELA: "Parcela",
  AVULSO: "Avulso",
} as const;

export const QUOTE_STATUS = {
  RASCUNHO: "Rascunho",
  ENVIADO: "Enviado",
  APROVADO: "Aprovado",
  RECUSADO: "Recusado",
  EXPIRADO: "Expirado",
} as const;

export const VISIT_STATUS = {
  AGENDADA: "Agendada",
  REALIZADA: "Realizada",
  CANCELADA: "Cancelada",
} as const;

export const CONTRACT_STATUS = {
  RASCUNHO: "Rascunho",
  ASSINADO: "Assinado",
  CONCLUIDO: "Concluído",
  CANCELADO: "Cancelado",
} as const;

export const INVOICE_TYPES = {
  RECIBO: "Recibo",
  VENDA: "Nota de venda (interna)",
  NFS: "Nota de serviço (interna)",
} as const;

export const INVOICE_STATUS = {
  RASCUNHO: "Rascunho",
  EMITIDA: "Emitida",
  CANCELADA: "Cancelada",
} as const;

export const CONDITION_FIELDS = [
  { key: "medidasConferidas", label: "Medidas conferidas no local" },
  { key: "vaoLivre", label: "Vão livre / sem obstrução" },
  { key: "pisoNivelado", label: "Piso / base nivelada" },
  { key: "pontoEnergia", label: "Ponto de energia próximo" },
  { key: "acessoVeiculo", label: "Acesso p/ entrega do material" },
  { key: "fotoLocal", label: "Foto do local registrada" },
] as const;

export const DAMAGE_FIELDS = [
  { key: "ferrugem", label: "Ferrugem / corrosão" },
  { key: "estruturaDanificada", label: "Estrutura existente danificada" },
  { key: "paredeFragil", label: "Parede / fixação frágil" },
  { key: "desnivel", label: "Desnível no vão" },
] as const;

export const NAV = [
  { href: "/", label: "Início", icon: "LayoutDashboard" },
  { href: "/caixa", label: "Caixa", icon: "ShoppingCart" },
  { href: "/os", label: "Ordens de serviço", icon: "ClipboardList" },
  { href: "/visitas", label: "Visitas e medições", icon: "Ruler" },
  { href: "/orcamentos", label: "Orçamentos", icon: "FileSpreadsheet" },
  { href: "/contratos", label: "Contratos", icon: "FilePenLine" },
  { href: "/clientes", label: "Clientes", icon: "Users" },
  { href: "/estoque", label: "Estoque de material", icon: "Package" },
  { href: "/equipe", label: "Funcionários", icon: "HardHat" },
  { href: "/catalogo", label: "Catálogo de serviços", icon: "ListChecks" },
  { href: "/financeiro", label: "Financeiro", icon: "Wallet" },
  { href: "/fornecedores", label: "Fornecedores", icon: "Truck" },
  { href: "/notas", label: "Notas e recibos", icon: "FileText" },
  { href: "/relatorios", label: "Relatórios", icon: "BarChart3" },
  { href: "/configuracoes", label: "Configurações", icon: "Settings" },
] as const;
