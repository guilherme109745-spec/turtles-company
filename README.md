# Provisionamento aplicado (histórico técnico)

Estas etapas **já foram executadas** no projeto Supabase `jblniwriyvowrknquhcw`.
O arquivo é mantido apenas como registro de auditoria técnica; nada aqui precisa ser
rodado novamente.

1. As quatro migrations em `supabase/migrations/` foram aplicadas na ordem dos nomes.
2. `smoke_test.sql` foi executado dentro de uma transação com `ROLLBACK` para validar
   classificação de campeonato (pontos, saldo, mata-mata fora da tabela), quadro de
   medalhas, voto único por pessoa, bloqueio de voto duplicado, bloqueio de resultado
   antes do encerramento, bloqueio de INSERT direto em `election_ballots` e bloqueio de
   membro duplicado. Nenhum registro permaneceu no banco.
3. Função temporária `apply-sql-migration` foi usada para aplicar SQL pelo banco.
   Ela foi apagada e o segredo `MIGRATION_TOKEN` removido no fim do provisionamento.

Para reaplicar em outro projeto, use o painel (SQL Editor) ou `supabase db push`.
