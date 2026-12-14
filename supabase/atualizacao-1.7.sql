-- Cadastrador de Votos — atualização 1.7 (RCMsistemas)
-- Resultado das eleições: só o administrador vê e altera. 2023 é fixo (611); 2027 é preenchido depois.
create table if not exists public.resultado (
  id          integer primary key default 1 check (id = 1),
  votos_2023  integer not null default 611,
  votos_2027  integer check (votos_2027 is null or votos_2027 >= 0),
  atualizado_em timestamptz not null default now()
);
insert into public.resultado (id) values (1) on conflict (id) do nothing;
alter table public.resultado enable row level security;
drop policy if exists resultado_admin_ler on public.resultado;
create policy resultado_admin_ler on public.resultado for select using (is_admin());
drop policy if exists resultado_admin_alterar on public.resultado;
create policy resultado_admin_alterar on public.resultado for update using (is_admin()) with check (is_admin());
revoke all on public.resultado from authenticated;
grant select, update (votos_2027, atualizado_em) on public.resultado to authenticated;
revoke all on public.resultado from anon;
