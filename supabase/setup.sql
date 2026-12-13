-- =====================================================================
--  CADASTRADOR DE VOTOS — Eleição do Conselho Tutelar 2027 · Curuçá/PA
--  Banco de dados (Supabase). Rode este arquivo UMA vez no SQL Editor
--  de um projeto NOVO, só desta campanha (nunca no projeto do Rede Protege).
--  RCMsistemas
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------- TABELAS ----------
create table if not exists public.perfis (
  id          uuid primary key references auth.users(id) on delete cascade,
  nome        text not null,
  usuario     text not null unique,
  papel       text not null default 'equipe' check (papel in ('admin','equipe')),
  ativo       boolean not null default true,
  criado_em   timestamptz not null default now()
);

create table if not exists public.localidades (
  id             bigserial primary key,
  nome           text not null unique,
  zona           text not null check (zona in ('urbana','rural')),
  eleitores_tse  integer,
  lat            double precision,
  lng            double precision,
  ordem          integer not null default 100
);

create table if not exists public.eleitores (
  id                 uuid primary key default gen_random_uuid(),
  nome               text not null,
  celular            text not null,
  zona               text not null check (zona in ('urbana','rural')),
  endereco           text,
  numero             text,
  bairro             text,
  referencia         text,
  localidade_id      bigint references public.localidades(id),
  lat                double precision,
  lng                double precision,
  votantes_casa      integer not null default 0 check (votantes_casa between 0 and 30),
  intencao           text not null default 'sim' check (intencao in ('sim','talvez','nao')),
  consentimento      boolean not null check (consentimento),
  ja_votou           boolean not null default false,
  votou_em           timestamptz,
  votou_marcado_por  uuid references public.perfis(id),
  cadastrado_por     uuid not null default auth.uid() references public.perfis(id),
  cadastrado_em      timestamptz not null default now(),
  atualizado_em      timestamptz not null default now()
);
create index if not exists eleitores_celular_idx on public.eleitores(celular);
create index if not exists eleitores_localidade_idx on public.eleitores(localidade_id);

create table if not exists public.veiculos (
  id          bigserial primary key,
  tipo        text not null check (tipo in ('passeio','van','microonibus','onibus')),
  modelo      text,
  placa       text,
  motorista   text,
  contato     text,
  observacao  text,
  criado_em   timestamptz not null default now()
);

create table if not exists public.candidato (
  id            integer primary key default 1 check (id = 1),
  nome          text not null default 'Ricardo Monteiro',
  numero        text default '',
  telefone      text not null default '(91) 99240-8878',
  meta          integer not null default 800,
  bio           text default '',
  sobre_ct      text default '',
  foto          text,
  atualizado_em timestamptz not null default now()
);
insert into public.candidato (id) values (1) on conflict (id) do nothing;

create table if not exists public.presenca (
  usuario_id   uuid primary key references public.perfis(id) on delete cascade,
  dispositivo  text,
  pendentes    integer not null default 0,
  visto_em     timestamptz not null default now()
);

create table if not exists public.ocorrencias (
  id          bigserial primary key,
  usuario_id  uuid not null default auth.uid() references public.perfis(id) on delete cascade,
  acao        text not null,
  eleitor_id  uuid,
  detalhe     text,
  em          timestamptz not null default now()
);

-- ---------- FUNÇÕES DE APOIO ----------
create or replace function public.is_ativo() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from perfis where id = auth.uid() and ativo);
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from perfis where id = auth.uid() and ativo and papel = 'admin');
$$;

-- Primeiro acesso: só funciona enquanto NÃO existir nenhum administrador.
create or replace function public.tornar_primeiro_admin(p_nome text, p_usuario text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Entre primeiro.'; end if;
  if exists (select 1 from perfis where papel = 'admin') then
    raise exception 'Já existe um administrador.';
  end if;
  insert into perfis (id, nome, usuario, papel) values (auth.uid(), p_nome, lower(p_usuario), 'admin');
end $$;

-- Qualquer pessoa ativa da equipe pode marcar "já votou" (só esse campo).
create or replace function public.marcar_votou(p_id uuid, p_valor boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_ativo() then raise exception 'Acesso bloqueado.'; end if;
  update eleitores set ja_votou = p_valor,
         votou_em = case when p_valor then now() else null end,
         votou_marcado_por = case when p_valor then auth.uid() else null end,
         atualizado_em = now()
   where id = p_id;
end $$;

-- Só o administrador troca a senha de alguém da equipe.
create or replace function public.redefinir_senha(p_usuario_id uuid, p_senha text) returns void
language plpgsql security definer set search_path = public, auth, extensions as $$
begin
  if not is_admin() then raise exception 'Só o administrador pode fazer isso.'; end if;
  if p_senha !~ '^[A-Za-z0-9]{4}$' then raise exception 'A senha precisa ter 4 letras ou números.'; end if;
  update auth.users set encrypted_password = crypt(p_senha || '#CV27rcm', gen_salt('bf')), updated_at = now()
   where id = p_usuario_id;
end $$;

create or replace function public.tocar_atualizado() returns trigger language plpgsql as $$
begin new.atualizado_em := now(); return new; end $$;
drop trigger if exists eleitores_tocar on public.eleitores;
create trigger eleitores_tocar before update on public.eleitores
  for each row execute function public.tocar_atualizado();
drop trigger if exists candidato_tocar on public.candidato;
create trigger candidato_tocar before update on public.candidato
  for each row execute function public.tocar_atualizado();

-- ---------- SEGURANÇA (RLS) ----------
alter table public.perfis      enable row level security;
alter table public.localidades enable row level security;
alter table public.eleitores   enable row level security;
alter table public.veiculos    enable row level security;
alter table public.candidato   enable row level security;
alter table public.presenca    enable row level security;
alter table public.ocorrencias enable row level security;

drop policy if exists perfis_ler on public.perfis;
create policy perfis_ler on public.perfis for select using (is_ativo() or id = auth.uid());
drop policy if exists perfis_admin on public.perfis;
create policy perfis_admin on public.perfis for all using (is_admin()) with check (is_admin());

drop policy if exists loc_ler on public.localidades;
create policy loc_ler on public.localidades for select using (is_ativo());
drop policy if exists loc_admin on public.localidades;
create policy loc_admin on public.localidades for all using (is_admin()) with check (is_admin());

drop policy if exists ele_ler on public.eleitores;
create policy ele_ler on public.eleitores for select using (is_ativo());
drop policy if exists ele_inserir on public.eleitores;
create policy ele_inserir on public.eleitores for insert
  with check (is_ativo() and cadastrado_por = auth.uid());
drop policy if exists ele_alterar on public.eleitores;
create policy ele_alterar on public.eleitores for update using (is_admin()) with check (is_admin());
drop policy if exists ele_apagar on public.eleitores;
create policy ele_apagar on public.eleitores for delete using (is_admin());

drop policy if exists vei_admin on public.veiculos;
create policy vei_admin on public.veiculos for all using (is_admin()) with check (is_admin());

drop policy if exists cand_ler on public.candidato;
create policy cand_ler on public.candidato for select using (is_ativo());
drop policy if exists cand_admin on public.candidato;
create policy cand_admin on public.candidato for update using (is_admin()) with check (is_admin());

drop policy if exists pres_propria on public.presenca;
create policy pres_propria on public.presenca for all
  using (usuario_id = auth.uid() or is_admin())
  with check (usuario_id = auth.uid() and is_ativo());

drop policy if exists oco_inserir on public.ocorrencias;
create policy oco_inserir on public.ocorrencias for insert with check (usuario_id = auth.uid() and is_ativo());
drop policy if exists oco_admin on public.ocorrencias;
create policy oco_admin on public.ocorrencias for select using (is_admin());

-- ---------- PERMISSÕES DA API (só usuários logados; as regras acima filtram o resto) ----------
grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant execute on function public.is_ativo(), public.is_admin(),
  public.tornar_primeiro_admin(text, text), public.marcar_votou(uuid, boolean),
  public.redefinir_senha(uuid, text) to authenticated;
revoke all on all tables in schema public from anon;

-- ---------- TEMPO REAL ----------
do $$
declare t text;
begin
  foreach t in array array['eleitores','perfis','localidades','candidato','presenca','ocorrencias','veiculos'] loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object then null;
    end;
  end loop;
end $$;

-- ---------- LOCALIDADES (rascunho para o Ricardo conferir) ----------
insert into public.localidades (nome, zona, ordem) values
  ('Sede (zona urbana)', 'urbana', 0),
  ('São João do Abade', 'rural', 10),
  ('Vila de Caratateua', 'rural', 20),
  ('Muriá', 'rural', 30),
  ('Curupere', 'rural', 40),
  ('Beira Mar', 'rural', 50),
  ('Pacamorema', 'rural', 60),
  ('Valentim', 'rural', 70),
  ('Simoa', 'rural', 80),
  ('Vila de Coqueiro', 'rural', 90),
  ('Nazaré do Mocajuba', 'rural', 100),
  ('Ilha de Fora — Iririteua', 'rural', 110),
  ('Ilha de Fora — Mutucal', 'rural', 120)
on conflict (nome) do nothing;
