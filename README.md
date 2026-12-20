# MD Gestão BJJ

Painel privado para a equipe de uma academia de Jiu-Jitsu. Reúne cadastro de alunos, chamada manual por turma, histórico de faixas e graus, controle de mensalidades, receitas e despesas, e exportação financeira em CSV. Não processa pagamentos nem envia graduações à CBJJ.

O painel usa React e TanStack Start. Os registros são armazenados no Postgres do Netlify Database com Drizzle ORM. O Netlify Identity autentica os usuários e fornece os papéis usados pela API. Antes do login, o painel exibe uma demonstração somente leitura, com dados fictícios separados da base da academia.

## Acesso da equipe

O primeiro administrador precisa de uma conta convidada no Netlify Identity, com o papel `admin`. Use `professor` nas contas que podem registrar alunos, chamadas e graduações, sem acesso ao financeiro. O convite de aplicativo não substitui o acesso à equipe Netlify se o projeto estiver privado. Não existem senhas padrão ou contas de teste na base.

A graduação aplica referências de idade, faixa e grau; o responsável revisa a carência, a atividade federativa e as demais exceções no regulamento oficial antes de salvar. No financeiro, a baixa é manual e as somas de caixa refletem a data em que o pagamento foi recebido ou efetuado.

## Desenvolvimento local

Com Node 22.13+ ou 24 e pnpm, instale as dependências com `pnpm install`. Para trabalhar apenas na interface e na demonstração, use `pnpm dev`. Trabalhe em um deploy de teste vinculado ao Netlify para verificar login, autorização e operações no Postgres; o Netlify Identity não é executado pelo servidor local.

Ao alterar `db/schema.ts`, gere uma migração com `pnpm exec drizzle-kit generate --name <nome_descritivo>` e inclua-a junto à alteração. `pnpm test` executa os testes unitários e de autorização simulada. `pnpm test:browser` usa o preview do build para verificar navegação e apresentação da demonstração.
