/* Envío del registro a Supabase, tabla public.encuesta_validacion.

   La tabla solo permite añadir filas desde la web: con la clave pública no se puede leer,
   cambiar ni borrar nada. Las respuestas se ven en el panel de Supabase.
   Aquí solo va la clave "publishable", pensada para el navegador. Nunca pongas una clave secreta. */
(() => {
  "use strict";

  const SUPABASE_URL = "https://dcjoxwxcotbjegpbqbiu.supabase.co";
  const SUPABASE_CLAVE_PUBLICA = "sb_publishable_7UG5CprghngIKNJ-bZqGYw_NIQlYdyR";

  const TABLA = "encuesta_validacion";
  const ESPERA_MAXIMA = 15000;

  // En el ordenador de quien desarrolla no se envía nada, para no llenar la tabla de pruebas.
  const esLocal = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);

  // De dónde llegó la persona: ?ref=portada, ?utm_source=linkedin…
  function leerFuente() {
    const enlace = new URLSearchParams(location.search);
    const fuente = (enlace.get("ref") || enlace.get("utm_source") || "").toLowerCase();
    return /^[a-z0-9][a-z0-9-]{0,39}$/.test(fuente) ? fuente : "directo";
  }

  // Devuelve true si se guardó y false si es una prueba local. Si algo falla, lanza un error;
  // error.estado lleva el código de Supabase (429: se alcanzó el tope de respuestas por hora).
  async function enviarRegistro(registro) {
    if (esLocal) return false;

    const respuesta = await fetch(`${SUPABASE_URL}/rest/v1/${TABLA}`, {
      method: "POST",
      headers: { apikey: SUPABASE_CLAVE_PUBLICA, "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify(registro),
      signal: AbortSignal.timeout(ESPERA_MAXIMA),
    });
    if (!respuesta.ok) throw Object.assign(new Error(`Supabase respondió ${respuesta.status}`), { estado: respuesta.status });
    return true;
  }

  Object.assign(window.Pacifics, { enviarRegistro, leerFuente });
})();
