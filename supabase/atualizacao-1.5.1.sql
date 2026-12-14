-- Cadastrador de Votos — atualização 1.5.1 (RCMsistemas)
-- O cadastro nunca se perde: incompleto pode ficar sem celular (ou com celular errado);
-- o finalizado continua exigindo celular certo (DDD + número).
alter table public.eleitores alter column celular drop not null;
alter table public.eleitores drop constraint if exists eleitores_completo_check;
alter table public.eleitores add constraint eleitores_completo_check
  check (incompleto or (localidade_id is not null and zona is not null and intencao in ('sim','nao','talvez')
         and celular ~ '^[0-9]{10,11}$'));

-- celular repetido só é conferido quando o celular está completo
create or replace function public.eleitores_regras() returns trigger
language plpgsql security definer set search_path = public as $$
declare outro record; adm boolean := is_admin(); det text;
begin
  if (tg_op = 'INSERT' or new.celular is distinct from old.celular) and new.celular ~ '^[0-9]{10,11}$' then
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
  if not adm then
    new.ja_votou := old.ja_votou; new.votou_em := old.votou_em; new.votou_marcado_por := old.votou_marcado_por;
    new.cadastrado_por := old.cadastrado_por; new.cadastrado_em := old.cadastrado_em;
    if not old.incompleto and new.incompleto then new.incompleto := false; end if;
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
