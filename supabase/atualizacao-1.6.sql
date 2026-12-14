-- Cadastrador de Votos — atualização 1.6 (RCMsistemas)
-- Mensagens no WhatsApp (boas-vindas e lembretes), enviadas uma a uma pelo celular de quem cadastrou.

alter table public.candidato add column if not exists data_eleicao date not null default '2027-10-03';
alter table public.candidato add column if not exists msg_boasvindas text;
alter table public.candidato add column if not exists msg_lembrete text;
alter table public.candidato add column if not exists msg_dia text;

alter table public.eleitores add column if not exists aceita_whatsapp boolean not null default false;
alter table public.eleitores add column if not exists msg_enviadas jsonb not null default '{}'::jsonb;

-- número do candidato fica em branco até ser liberado (o administrador preenche em "Editar candidato")
update public.candidato set numero = '' where id = 1;

-- marcar que a mensagem foi enviada: quem cadastrou (a qualquer tempo) ou o administrador
create or replace function public.marcar_mensagem(p_id uuid, p_tipo text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r jsonb;
begin
  if p_tipo not in ('boas','l1','l2','dia') then raise exception 'Tipo de mensagem inválido.'; end if;
  update eleitores set msg_enviadas = msg_enviadas || jsonb_build_object(p_tipo, now())
   where id = p_id and is_ativo() and (is_admin() or cadastrado_por = auth.uid())
   returning msg_enviadas into r;
  if r is null then raise exception 'Sem permissão para este cadastro.'; end if;
  return r;
end $$;
grant execute on function public.marcar_mensagem(uuid, text) to authenticated;
