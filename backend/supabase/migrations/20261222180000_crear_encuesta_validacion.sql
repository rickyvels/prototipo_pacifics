-- Respuestas del registro de la web (frontend/registro.html).
--
-- La web usa la clave pública de Supabase, que cualquiera puede ver. Por eso la seguridad está aquí:
--   · con esa clave solo se pueden AÑADIR respuestas: no se leen, no se cambian y no se borran;
--   · cada columna comprueba lo que recibe, aunque alguien se salte la página;
--   · se guarda una respuesta por petición y hay un tope por hora, para que nadie llene la base.

create table public.encuesta_validacion (
  id bigint generated always as identity primary key,
  creado_en timestamptz not null default now(),

  -- Preguntas. Quien solo deja su correo las envía vacías.
  rol text,
  tamano text,
  escaner text[],
  tiempo_cve text,
  metodo_cve text[],
  mas_trabajo text[],
  cierre text,
  frenos text[],
  decide text,
  pago_mensual text,
  compromiso text,

  -- Contacto. Solo el correo es obligatorio.
  email text not null,
  nombre text,
  empresa text,
  telefono text,
  acepta boolean not null,

  -- De dónde llegó y qué versión de la encuesta contestó.
  idioma text not null,
  fuente text not null,
  version smallint not null,

  constraint opciones_validas check (
    concat_ws(',', rol, tamano, tiempo_cve, cierre, decide, pago_mensual, compromiso, fuente)
      ~ '^[a-z0-9][a-z0-9-]{0,39}(,[a-z0-9][a-z0-9-]{0,39}){0,7}$'
  ),
  constraint listas_validas check (
    (escaner is null or array_to_string(escaner, ',', '?') ~ '^[a-z0-9][a-z0-9-]{0,39}(,[a-z0-9][a-z0-9-]{0,39}){0,7}$')
    and (metodo_cve is null or array_to_string(metodo_cve, ',', '?') ~ '^[a-z0-9][a-z0-9-]{0,39}(,[a-z0-9][a-z0-9-]{0,39}){0,7}$')
    and (mas_trabajo is null or array_to_string(mas_trabajo, ',', '?') ~ '^[a-z0-9][a-z0-9-]{0,39}(,[a-z0-9][a-z0-9-]{0,39}){0,1}$')
    and (frenos is null or array_to_string(frenos, ',', '?') ~ '^[a-z0-9][a-z0-9-]{0,39}(,[a-z0-9][a-z0-9-]{0,39}){0,1}$')
  ),
  constraint idioma_valido check (idioma in ('es', 'en')),
  constraint version_valida check (version between 1 and 99),
  constraint consentimiento check (acepta),

  -- Al abrir el CSV en Excel, una celda que empieza por = + - @ se ejecuta como una fórmula.
  -- Tampoco se admite el punto y coma: Excel en español parte la celda por ahí.
  constraint email_valido check (
    char_length(email) <= 120 and email ~ '^[A-Za-z0-9_][^[:space:]@,;"<>]*@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'
  ),
  constraint nombre_valido check (char_length(nombre) <= 80 and nombre ~ '^[^[:space:][:cntrl:];=+@-][^[:cntrl:];]*$'),
  constraint empresa_valida check (char_length(empresa) <= 80 and empresa ~ '^[^[:space:][:cntrl:];=+@-][^[:cntrl:];]*$'),
  constraint telefono_valido check (telefono ~ '^[0-9(][0-9() .-]{5,19}$')
);

comment on table public.encuesta_validacion is 'Registro de la web de Pacifics: encuesta de validación y contacto.';

create index encuesta_validacion_creado_en_idx on public.encuesta_validacion (creado_en desc);

-- Permisos: solo añadir, y solo estas columnas. La fecha y el número los pone la base.
alter table public.encuesta_validacion enable row level security;

revoke all on public.encuesta_validacion from public, anon, authenticated;
revoke all on sequence public.encuesta_validacion_id_seq from public, anon, authenticated;
grant insert (
  rol, tamano, escaner, tiempo_cve, metodo_cve, mas_trabajo, cierre, frenos, decide, pago_mensual, compromiso,
  email, nombre, empresa, telefono, acepta, idioma, fuente, version
) on public.encuesta_validacion to anon;

create policy "La web solo añade respuestas con consentimiento"
  on public.encuesta_validacion for insert to anon
  with check (acepta);

-- Una respuesta por petición y un tope por hora. La función vive en un esquema que la API no publica.
create schema if not exists privado;
revoke all on schema privado from public, anon, authenticated;

create function privado.limitar_encuesta() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  maximo_por_hora constant integer := 300;
begin
  -- now() no cambia dentro de una petición: si ya hay una fila con esa hora, la mandó la misma.
  if exists (select 1 from public.encuesta_validacion where creado_en = now()) then
    raise exception 'Una respuesta por petición' using errcode = 'PT400';
  end if;

  if (select count(*) from public.encuesta_validacion where creado_en > now() - interval '1 hour') >= maximo_por_hora then
    raise exception 'Demasiadas respuestas en la última hora' using errcode = 'PT429';
  end if;
  return new;
end;
$$;

revoke all on function privado.limitar_encuesta() from public, anon, authenticated;

create trigger limitar_encuesta
  before insert on public.encuesta_validacion
  for each row execute function privado.limitar_encuesta();
