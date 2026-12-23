# Serralheria Machado — desktop e publicação

Aplicativo Electron offline com servidor Next embutido e SQLite local. O `userData` e o banco (`serralheria.db`) são próprios da Serralheria Machado e não compartilham dados com nenhum outro sistema.

## Uso

- Primeira abertura: criar o primeiro login.
- Configurações: preencher dados da empresa, logo, horário, entrada padrão (60% inicialmente) e cláusulas do contrato.
- Fluxo: visita/medição → orçamento → aprovação → produção → instalação/entrega.
- Orçamento: material e mão de obra digitados separadamente; total é a soma menos desconto.
- Estoque: material bruto; a baixa na OS é opcional e só acontece se marcada.
- Pagamentos: Pix, dinheiro, débito, crédito, boleto ou transferência; saldo/parcelas podem ficar “a receber” e ser baixados no Financeiro/OS, entrando no caixa aberto.
- Impressos: A4, 80 mm, 58 mm e 54 mm; contrato em A4.

## Atualização

O feed de atualização aponta para `robert-santi/serralheria-machado` em `desktop/update.json` e no `publish` do `package.json`. Para uma nova versão: aumentar `version`, testar o app empacotado, gerar o instalador e publicar uma release com `.exe`, `.blockmap` e `latest.yml`.

## Build enxuto

```bash
TMPDIR=$HOME/workspace/.tmp-build NODE_OPTIONS=--max-old-space-size=1536 npx next build
node scripts/desktop-prepare.mjs
TMPDIR=$HOME/workspace/.tmp-build npm run dist:win
```

Não rode `npm install/ci` sem necessidade neste ambiente: o patch NSIS em `node_modules` e os engines do Prisma podem ser perdidos. O `desktop-prepare` regenera `prisma/init.sql`, copia o standalone, Prisma Client, seed e inicializador do banco.

## Limites

Instalação/atualização no Windows, impressora térmica física (80/58/54 mm) e comportamento em outro PC só são provados no PC real. Notas/recibos internos não são emissão fiscal oficial.
