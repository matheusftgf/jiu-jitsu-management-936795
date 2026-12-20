# MD Gestão BJJ

Sistema de uma única academia, em português do Brasil. Usa TanStack Start, React, Netlify Identity e Netlify Database com Drizzle.

- `src/routes/` contém a página inicial, metadados e a rota HTTP `/api/academy`.
- `src/components/` contém o painel, as áreas operacionais e os formulários.
- `src/server/academy.server.ts` valida o usuário, a origem das alterações e o conteúdo das requisições. O papel `admin` é obrigatório para ler e escrever dados financeiros. `professor` pode administrar alunos, chamadas e graduações. Não derive permissões de dados fornecidos pelo navegador.
- `db/schema.ts` define o esquema. Gere uma migração com `pnpm exec drizzle-kit generate --name <nome_descritivo>` sempre que ele mudar. Não edite migrações geradas diretamente.
- `src/lib/academy.ts` tem regras de domínio compartilhadas; `src/lib/demo.ts` contém apenas dados fictícios. Nunca preencha a base operacional com esses dados e nunca envie dados financeiros reais para a demonstração.
- `src/styles.css` define os tokens e o layout. Prefira reutilizar os componentes e estados disponíveis antes de adicionar novas variações.

Datas operacionais usam `YYYY-MM-DD` e America/Sao_Paulo. Valores em reais são armazenados em centavos. Chamadas são únicas por turma e dia. O histórico de graduações é atualizado na mesma transação que o perfil do aluno. O saldo financeiro usa a data da baixa; pendências usam a data de vencimento. A academia revisa os critérios federativos manualmente: o sistema não certifica graduações junto à CBJJ.
