-- Cadastrador de Votos — atualização 1.7.1 (RCMsistemas)
-- "Como é conhecido(a)" (apelido) e novo texto padrão das boas-vindas.
alter table public.eleitores add column if not exists apelido text;
-- se a mensagem salva ainda é o texto sugerido antigo, passa a usar o novo padrão do app
update public.candidato set msg_boasvindas = null
 where id = 1 and msg_boasvindas = 'Olá, {nome}! Obrigado pela conversa e por participar da escolha do Conselho Tutelar de Curuçá, junto com {candidato}. Anote na agenda: a votação será no {data}, das 8h às 17h. Um abraço!';
select msg_boasvindas from public.candidato where id = 1;
