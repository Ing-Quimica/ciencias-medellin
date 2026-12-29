-- Contadores de Ciencias Medellín: conectados ahora y horarios armados.
-- Viven en el proyecto de Supabase de la web de Sistemas, en un esquema propio que la API no expone:
-- desde la web solo se puede llamar a public.ciencias_pulso, que devuelve dos números.
-- No guarda nombres, correos, IP ni materias: solo un código al azar por dispositivo y la carrera.
create schema if not exists ciencias;
revoke all on schema ciencias from public, anon, authenticated;

-- Quién dio señal hace poco. Sin registro de cambios en disco (unlogged) y sin índice en la hora: cada señal es una escritura mínima.
create unlogged table if not exists ciencias.presencia (
  id uuid primary key,
  visto timestamptz not null default now()
) with (fillfactor = 50);
drop index if exists ciencias.presencia_visto;

create table if not exists ciencias.horarios (
  id uuid not null,
  carrera text not null check (carrera in ('computacion','estadistica','biologica','fisica','matematicas','quimica')),
  desde timestamptz not null default now(),
  primary key (id, carrera)
);
-- Los dos números ya sumados. Se vuelven a contar máximo una vez por minuto, entren diez personas o diez mil.
create table if not exists ciencias.totales (
  unica boolean primary key default true check (unica),
  conectados int not null default 0,
  armados int not null default 0,
  contado timestamptz not null default '-infinity'
) with (fillfactor = 50);
insert into ciencias.totales default values on conflict do nothing;
alter table ciencias.presencia enable row level security;
alter table ciencias.horarios enable row level security;
alter table ciencias.totales enable row level security;

-- Conectado: dio señal en los últimos 6 minutos (la web la da cada 5). Un horario cuenta una vez por dispositivo y carrera.
-- Los topes evitan que alguien llene la base a punta de códigos inventados.
create or replace function public.ciencias_pulso(aparato uuid default null, carreras text[] default '{}')
returns json language plpgsql volatile security definer set search_path = '' as $$
declare t ciencias.totales; nuevos int;
begin
  select * into t from ciencias.totales;
  if aparato is not null and t.conectados < 5000 then
    insert into ciencias.presencia (id) values (aparato) on conflict (id) do update set visto = now()
      where presencia.visto < now() - interval '1 minute';
  end if;
  if aparato is not null and cardinality(carreras) between 1 and 6 and t.armados < 50000 then
    insert into ciencias.horarios (id, carrera)
      select distinct aparato, c from unnest(carreras) c
      where c in ('computacion','estadistica','biologica','fisica','matematicas','quimica')
      on conflict do nothing;
    get diagnostics nuevos = row_count;
    if nuevos > 0 then update ciencias.totales set armados = armados + nuevos where unica returning * into t; end if;
  end if;
  -- «where unica»: la API de Supabase rechaza un update sin where. Solo cuenta quien llega primero después de un minuto; los demás no esperan y leen lo que haya
  if t.contado < now() - interval '1 minute' then
    perform from ciencias.totales where contado < now() - interval '1 minute' for update skip locked;
    if found then
      delete from ciencias.presencia where visto < now() - interval '6 minutes';
      update ciencias.totales set contado = now(),
        conectados = (select count(*) from ciencias.presencia),
        armados = (select count(*) from ciencias.horarios)
      where unica returning * into t;
    end if;
  end if;
  return json_build_object('conectados', t.conectados, 'armados', t.armados);
end $$;
revoke all on function public.ciencias_pulso(uuid, text[]) from public;
grant execute on function public.ciencias_pulso(uuid, text[]) to anon, authenticated;
