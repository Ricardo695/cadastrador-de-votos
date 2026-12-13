-- Cadastrador de Votos — atualização 1.1 (RCMsistemas)
-- Veículos separados (van ≠ micro-ônibus), senha de 4 caracteres e novas localidades.

alter table public.veiculos drop constraint if exists veiculos_tipo_check;
alter table public.veiculos add constraint veiculos_tipo_check
  check (tipo in ('passeio','van','microonibus','onibus'));

-- Senha de 4 letras/números (o app completa por dentro, porque o servidor exige no mínimo 6).
create or replace function public.redefinir_senha(p_usuario_id uuid, p_senha text) returns void
language plpgsql security definer set search_path = public, auth, extensions as $$
begin
  if not is_admin() then raise exception 'Só o administrador pode fazer isso.'; end if;
  if p_senha !~ '^[A-Za-z0-9]{4}$' then raise exception 'A senha precisa ter 4 letras ou números.'; end if;
  update auth.users set encrypted_password = crypt(p_senha || '#CV27rcm', gen_salt('bf')), updated_at = now()
   where id = p_usuario_id;
end $$;

insert into public.localidades (nome, zona, ordem) values
  ('Vila Ponta de Ramos','rural',200), ('Ilha de Fora — Pedras Grandes','rural',200), ('Arapurí','rural',200),
  ('Pinheiro','rural',200), ('Andirá','rural',200), ('Valério','rural',200), ('Piquiateua','rural',200),
  ('Arapiranga','rural',200), ('Vila Boa Vista do Iririteua','rural',200), ('Livramento','rural',200),
  ('São Pedro','rural',200), ('Km 42','rural',200), ('Km 50','rural',200), ('Santo Antônio do Tijoca','rural',200),
  ('Nazaré do Tijoca','rural',200), ('Marauá','rural',200), ('Fama','rural',200), ('Murajá','rural',200),
  ('Boa Vista do Muriá','rural',200), ('Cumeré','rural',200), ('Taperinha','rural',200), ('Acaputeua','rural',200),
  ('Acaputeua Grande','rural',200), ('Candeua','rural',200), ('Itajuba','rural',200), ('Monteiro','rural',200),
  ('Araquaim','rural',200), ('Caju','rural',200), ('Água Boa','rural',200), ('Vila Lauro Sodré','rural',200),
  ('Marauazinho','rural',200), ('Membeca','rural',200), ('Km 58','rural',200), ('Cabeceiras','rural',200),
  ('Pau Amarelo','rural',200), ('Pau-x','rural',200), ('Nova Canaã','rural',200), ('Nova América','rural',200)
on conflict (nome) do nothing;
