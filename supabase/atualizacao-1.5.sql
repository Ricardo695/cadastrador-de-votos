-- Cadastrador de Votos — atualização 1.5 (RCMsistemas)
-- Rascunho "incompleto", correção pela equipe (só os próprios, até 24h depois de finalizar),
-- cada membro da equipe vê só os cadastros que fez, placar da meta para todos, on-line para todos.

-- ---------- colunas ----------
alter table public.eleitores add column if not exists incompleto boolean not null default false;
alter table public.eleitores add column if not exists finalizado_em timestamptz;
update public.eleitores set finalizado_em = cadastrado_em where finalizado_em is null and not incompleto;
alter table public.eleitores alter column zona drop not null;
alter table public.eleitores alter column intencao drop not null;
alter table public.eleitores alter column intencao drop default;

-- cadastro finalizado precisa estar completo
alter table public.eleitores drop constraint if exists eleitores_completo_check;
alter table public.eleitores add constraint eleitores_completo_check
  check (incompleto or (localidade_id is not null and zona is not null and intencao in ('sim','nao','talvez')));

-- ---------- regras na gravação ----------
create or replace function public.eleitores_regras() returns trigger
language plpgsql security definer set search_path = public as $$
declare outro record; adm boolean := is_admin(); det text;
begin
  -- celular repetido = mesma pessoa (vale para todos, também no rascunho)
  if tg_op = 'INSERT' or new.celular is distinct from old.celular then
    select e.nome, p.nome as por into outro
      from eleitores e left join perfis p on p.id = e.cadastrado_por
     where e.celular = new.celular and e.id <> new.id limit 1;
    if found then
      raise exception 'CELULAR_REPETIDO|%|%', coalesce(outro.por, 'outra pessoa'), outro.nome using errcode = 'P0001';
    end if;
  end if;

  if tg_op = 'INSERT' then
    if not adm then new.cadastrado_por := auth.uid(); end if;
    new.finalizado_em := case when new.incompleto then null else now() end;
    if not adm then new.ja_votou := false; new.votou_em := null; new.votou_marcado_por := null; end if;
    return new;
  end if;

  -- UPDATE
  if not adm then
    -- equipe não mexe em "já votou", em quem cadastrou nem nas datas
    new.ja_votou := old.ja_votou; new.votou_em := old.votou_em; new.votou_marcado_por := old.votou_marcado_por;
    new.cadastrado_por := old.cadastrado_por; new.cadastrado_em := old.cadastrado_em;
    if not old.incompleto and new.incompleto then new.incompleto := false; end if; -- finalizado não volta a rascunho
  end if;
  if old.incompleto and not new.incompleto then new.finalizado_em := now();
  elsif new.incompleto then new.finalizado_em := null;
  else new.finalizado_em := old.finalizado_em; end if;

  if not adm then
    det := concat_ws(', ',
              case when new.nome is distinct from old.nome then 'nome (era ' || old.nome || ')' end,
              case when new.celular is distinct from old.celular then 'celular' end,
              case when new.endereco is distinct from old.endereco then 'endereço' end,
              case when new.localidade_id is distinct from old.localidade_id or new.bairro_id is distinct from old.bairro_id then 'bairro/interior' end,
              case when new.referencia is distinct from old.referencia then 'referência' end,
              case when new.lat is distinct from old.lat or new.lng is distinct from old.lng then 'localização' end,
              case when new.intencao is distinct from old.intencao then 'vai votar' end,
              case when new.votos_casa is distinct from old.votos_casa or new.vao_votar is distinct from old.vao_votar then 'votos da casa' end);
    if det <> '' or old.incompleto <> new.incompleto then
      insert into ocorrencias (usuario_id, acao, eleitor_id, detalhe)
      values (auth.uid(),
              case when old.incompleto and not new.incompleto then 'Finalizou um rascunho'
                   when new.incompleto then 'Alterou um rascunho' else 'Corrigiu um cadastro' end,
              new.id, new.nome || case when det <> '' then ' · ' || det else '' end);
    end if;
  end if;
  return new;
end $$;
drop trigger if exists eleitores_regras on public.eleitores;
create trigger eleitores_regras before insert or update on public.eleitores
  for each row execute function public.eleitores_regras();

-- ---------- quem vê e quem altera ----------
drop policy if exists ele_ler on public.eleitores;
create policy ele_ler on public.eleitores for select
  using (is_admin() or (is_ativo() and cadastrado_por = auth.uid()));
drop policy if exists ele_inserir on public.eleitores;
create policy ele_inserir on public.eleitores for insert
  with check (is_ativo() and (is_admin() or cadastrado_por = auth.uid()));
drop policy if exists ele_alterar on public.eleitores;
create policy ele_alterar on public.eleitores for update
  using (is_admin() or (is_ativo() and cadastrado_por = auth.uid()
         and (incompleto or finalizado_em > now() - interval '24 hours')))
  with check (is_admin() or (is_ativo() and cadastrado_por = auth.uid()));

-- só o administrador marca "já votou"
create or replace function public.marcar_votou(p_id uuid, p_valor boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Só o administrador marca quem já votou.'; end if;
  update eleitores set ja_votou = p_valor,
         votou_em = case when p_valor then now() else null end,
         votou_marcado_por = case when p_valor then auth.uid() else null end
   where id = p_id;
end $$;

-- conferir celular antes de salvar (a equipe não enxerga os cadastros dos outros)
create or replace function public.conferir_celular(p_celular text, p_ignorar uuid default null)
returns table (eleitor text, cadastrado_por text, cadastrado_em timestamptz, meu boolean)
language sql security definer set search_path = public stable as $$
  select e.nome, coalesce(p.nome, 'outra pessoa'), e.cadastrado_em, e.cadastrado_por = auth.uid() or is_admin()
    from eleitores e left join perfis p on p.id = e.cadastrado_por
   where is_ativo() and e.celular = p_celular and (p_ignorar is null or e.id <> p_ignorar)
   limit 1;
$$;
grant execute on function public.conferir_celular(text, uuid) to authenticated;

-- ---------- placar da meta (todos veem só o número) ----------
create table if not exists public.placar (
  id integer primary key default 1 check (id = 1),
  conquistados integer not null default 0,
  atualizado_em timestamptz not null default now()
);
insert into public.placar (id) values (1) on conflict (id) do nothing;
alter table public.placar enable row level security;
drop policy if exists placar_ler on public.placar;
create policy placar_ler on public.placar for select using (is_ativo());
grant select on public.placar to authenticated;
revoke insert, update, delete on public.placar from authenticated;
revoke all on public.placar from anon;

create or replace function public.recontar_placar() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update placar set conquistados = (select coalesce(sum(coalesce(vao_votar, 0)), 0) from eleitores where not incompleto),
                    atualizado_em = now()
   where id = 1;
  return null;
end $$;
drop trigger if exists eleitores_placar on public.eleitores;
create trigger eleitores_placar after insert or update or delete on public.eleitores
  for each statement execute function public.recontar_placar();
update public.placar set conquistados = (select coalesce(sum(coalesce(vao_votar, 0)), 0) from public.eleitores where not incompleto) where id = 1;

-- ---------- quem está on-line: todos da equipe enxergam ----------
drop policy if exists pres_propria on public.presenca;
drop policy if exists pres_ler on public.presenca;
create policy pres_ler on public.presenca for select using (is_ativo());
drop policy if exists pres_gravar on public.presenca;
create policy pres_gravar on public.presenca for insert with check (usuario_id = auth.uid() and is_ativo());
drop policy if exists pres_atualizar on public.presenca;
create policy pres_atualizar on public.presenca for update using (usuario_id = auth.uid() or is_admin()) with check (usuario_id = auth.uid() and is_ativo());
drop policy if exists pres_apagar on public.presenca;
create policy pres_apagar on public.presenca for delete using (is_admin());

-- ---------- tempo real ----------
do $$ begin
  begin alter publication supabase_realtime add table public.placar; exception when duplicate_object then null; end;
end $$;
