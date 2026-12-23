# Serralheria Machado — sistema desktop

Sistema interno da Serralheria Machado para Windows (com build Linux quando gerado no mesmo fluxo): visitas e medições, orçamentos manuais com material + mão de obra, entrada padrão de 60%, ordens de serviço/Kanban, produção e instalação, clientes, estoque de material bruto com baixa opcional, caixa, saldo/parcelas, contratos editáveis, funcionários e recibos, relatórios, backup local, temas e busca.

O banco é local (SQLite) e próprio deste programa. Não há licença, período de teste, painel do administrador, link de acompanhamento nem permissões por função: todo login cadastrado usa o sistema inteiro.

## Instalar

1. Baixe o instalador `.exe` na página de Releases: https://github.com/robert-santi/serralheria-machado/releases
2. Execute `Serralheria Machado Setup <versão>.exe`.
3. Na primeira abertura, crie o primeiro login (nome, e-mail e senha). Não existe login padrão.
4. Em **Configurações**, preencha os dados reais da empresa (endereço, telefone, CNPJ, Pix e logo). Eles começam vazios de propósito e aparecem nos impressos depois de salvos.

Impressões em A4, 80 mm, 58 mm e 54 mm. Contratos são gerados em A4 a partir de orçamento/OS, com cláusulas editáveis. O texto-base do contrato é genérico e deve ser revisado antes de assinar, principalmente com condomínios.

## Dados e backup

No Windows, o banco fica em `%APPDATA%\Serralheria Machado\serralheria.db`. Use o backup local em **Configurações** e guarde uma cópia fora do PC. Fotos de visita/OS ficam somente no banco local.

## Desenvolvimento

```bash
npm install
npm run db:setup
npm run dev
npm run desktop:build
npx electron .
npm run dist:win
```

Detalhes de empacotamento e atualização: [README-DESKTOP.md](README-DESKTOP.md).
