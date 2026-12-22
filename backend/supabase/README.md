# Registro de la web en Supabase

Aquí se guardan las respuestas de [`frontend/registro.html`](../../frontend/registro.html): la encuesta de validación y el contacto.

La consola no usa Supabase: sigue con su propia base SQLite.

Ya está conectado al proyecto `pacifics` de Supabase, en São Paulo.

## Conectarlo a otro proyecto

1. Crea en Supabase un proyecto solo para Pacifics, en la región de São Paulo. La página de privacidad nombra esa región: si eliges otra, cámbiala también allí.
2. Abre **SQL Editor**, pega el archivo de [`migrations/`](migrations) y ejecútalo una vez.
3. En **Project Settings → API Keys** copia la clave **publishable**. Escríbela, junto con la URL del proyecto, al principio de [`registro-envio.js`](../../frontend/assets/js/registro-envio.js).
4. En [`frontend/vercel.json`](../../frontend/vercel.json) cambia la dirección de `connect-src` por la URL del proyecto. Sin eso, el navegador bloquea el envío.
5. Publica la web, envía un registro de prueba y bórralo desde **Table Editor**.

La clave publishable está pensada para ser pública. La clave `secret` (o `service_role`) lo puede leer todo: no la pongas nunca en el frontend ni en el repositorio.

## Ver las respuestas

En **Table Editor → encuesta_validacion**, con el botón de exportar a CSV. O en **SQL Editor**:

```sql
-- Quién pidió un piloto o una demo
select creado_en, email, nombre, empresa, telefono, compromiso
from encuesta_validacion
where compromiso in ('piloto', 'demo')
order by creado_en desc;

-- Qué parte del trabajo les cuesta más
select trabajo, count(*) as respuestas
from encuesta_validacion, unnest(mas_trabajo) as trabajo
group by trabajo
order by respuestas desc;

-- Cuánto pagarían, según su puesto
select rol, pago_mensual, count(*) as respuestas
from encuesta_validacion
where pago_mensual is not null
group by rol, pago_mensual
order by rol, respuestas desc;
```

El texto de cada opción está en [`registro-preguntas.js`](../../frontend/assets/js/registro-preguntas.js).

## Saber de dónde llegan

Comparte el enlace con `?ref=` y una palabra en minúsculas: `registro.html?ref=evento-diciembre`. Esa palabra se guarda en la columna `fuente`.

## Borrar datos

La página de privacidad promete conservar las respuestas hasta 12 meses y borrarlas antes si alguien lo pide.

```sql
delete from encuesta_validacion where lower(email) = lower('persona@empresa.com');
delete from encuesta_validacion where creado_en < now() - interval '12 months';
```

Lo de los 12 meses no se borra solo: apunta una fecha para ejecutarlo. Borra también los CSV que hayas exportado.

## Límites

- 300 respuestas por hora en total. Quien quiera molestar puede gastar ese cupo enviando 300 peticiones, y el registro avisaría de que hay que esperar. Si ocurre, el siguiente paso es un control antirrobots (Cloudflare Turnstile) delante de la tabla. Para cambiar el tope, edita `maximo_por_hora` en `privado.limitar_encuesta`.
- Nada impide que alguien escriba el correo de otra persona. En tu primer mensaje pregunta si se registró, y no escribas más si no responde.
- Una misma persona puede responder más de una vez. No se avisa de correos repetidos, porque eso permitiría averiguar quién está registrado.
- Un proyecto gratuito de Supabase se pausa tras una semana sin uso. Entra antes de una presentación y comprueba que sigue activo.
