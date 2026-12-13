-- Cadastrador de Votos — atualização 1.2 (RCMsistemas)
-- Bairros por localidade (Sede e São João do Abade), novas localidades e Pauxis.

create table if not exists public.bairros (
  id             bigserial primary key,
  localidade_id  bigint not null references public.localidades(id) on delete cascade,
  nome           text not null,
  unique (localidade_id, nome)
);
alter table public.eleitores add column if not exists bairro_id bigint references public.bairros(id) on delete set null;
create index if not exists eleitores_bairro_idx on public.eleitores(bairro_id);

alter table public.bairros enable row level security;
drop policy if exists bai_ler on public.bairros;
create policy bai_ler on public.bairros for select using (is_ativo());
drop policy if exists bai_admin on public.bairros;
create policy bai_admin on public.bairros for all using (is_admin()) with check (is_admin());
grant select, insert, update, delete on public.bairros to authenticated;
grant usage, select on sequence public.bairros_id_seq to authenticated;
revoke all on public.bairros from anon;
do $$ begin
  alter publication supabase_realtime add table public.bairros;
exception when duplicate_object then null; end $$;

-- Pau-x passa a se chamar Pauxis
update public.localidades set nome = 'Pauxis'
 where nome = 'Pau-x' and not exists (select 1 from public.localidades where nome = 'Pauxis');
delete from public.localidades p
 where p.nome = 'Pau-x' and exists (select 1 from public.localidades where nome = 'Pauxis')
   and not exists (select 1 from public.eleitores e where e.localidade_id = p.id);

-- Novas localidades (as que já existem não são duplicadas)
insert into public.localidades (nome, zona, ordem) values
  ('Pindorama','rural',300), ('Flexeira','rural',300), ('Ilha de Fora — Algodoal','rural',300),
  ('Ilha de Fora — Pindobal','rural',300), ('Ilha de Fora — Recreio','rural',300),
  ('Ilha de Fora — Arapiranga de Fora','rural',300), ('Pingo D''água','rural',300), ('Arupí','rural',300),
  ('Ananin','rural',300), ('Ponta da Rua','rural',300), ('Acaputeuazinho','rural',300), ('Boa Fé','rural',300),
  ('Muriazinho','rural',300), ('Cajazeira','rural',300), ('Santa Maria','rural',300), ('Prauajó','rural',300),
  ('Acapuzinho','rural',300)
on conflict (nome) do nothing;

-- Bairros da Sede (Lei Municipal nº 2.206/2022)
insert into public.bairros (localidade_id, nome)
select l.id, b.nome from public.localidades l,
  (values ('Centro'),('Piauí'),('Marambaia'),('Moreirão'),('Brasília'),('Acanpa'),
          ('Rodoviário'),('Umarizal'),('Barro Alto'),('Novo'),('União')) as b(nome)
where l.nome = 'Sede (zona urbana)'
on conflict (localidade_id, nome) do nothing;

-- Bairros da Vila de São João do Abade (Lei Municipal nº 2.206/2022)
insert into public.bairros (localidade_id, nome)
select l.id, b.nome from public.localidades l,
  (values ('Coera'),('Bênção de Deus'),('Cariri'),('Sertãozinho'),('Pedreira')) as b(nome)
where l.nome = 'São João do Abade'
on conflict (localidade_id, nome) do nothing;
