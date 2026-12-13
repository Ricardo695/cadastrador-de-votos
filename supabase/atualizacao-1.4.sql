-- Cadastrador de Votos — atualização 1.4 (RCMsistemas)
-- Limite (contorno) e cor de cada bairro no mapa; votos da casa x quantos vão votar.

alter table public.bairros add column if not exists limite jsonb;   -- lista de pontos [[lat,lng], ...]
alter table public.bairros add column if not exists cor text;

alter table public.eleitores add column if not exists votos_casa integer;   -- total de eleitores da casa (contando a pessoa)
alter table public.eleitores add column if not exists vao_votar integer;    -- quantos desses vão votar no candidato (é o que conta)

-- cadastros antigos: "além do seu voto" + 1 = total da casa; se disse Sim, todos contavam
update public.eleitores set votos_casa = coalesce(votantes_casa, 0) + 1 where votos_casa is null;
update public.eleitores set vao_votar = case when intencao = 'sim' then votos_casa else 0 end where vao_votar is null;

alter table public.eleitores drop constraint if exists eleitores_votos_casa_check;
alter table public.eleitores add constraint eleitores_votos_casa_check check (votos_casa is null or votos_casa between 1 and 40);
alter table public.eleitores drop constraint if exists eleitores_vao_votar_check;
alter table public.eleitores add constraint eleitores_vao_votar_check check (vao_votar is null or (vao_votar >= 0 and vao_votar <= coalesce(votos_casa, 40)));
alter table public.eleitores drop constraint if exists eleitores_votantes_casa_check;
alter table public.eleitores add constraint eleitores_votantes_casa_check check (votantes_casa between 0 and 39);
