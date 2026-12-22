/* Encuesta de registro: una pregunta por pantalla y, al final, los datos de contacto.
   Con una sola respuesta avanza sola. Las teclas 1 a 9 eligen una opción. */
(() => {
  "use strict";

  const { t, traducir, encuesta, enviarRegistro, leerFuente } = window.Pacifics;
  const { PREGUNTAS, VERSION } = encuesta;
  const CONTACTO = PREGUNTAS.length;
  const PAUSA = 260; // se alcanza a ver la opción marcada antes de pasar a la siguiente

  const $ = (id) => document.getElementById(id);
  const [zona, contacto, gracias, formulario] = ["pregunta", "contacto", "gracias", "formulario"].map($);

  let respuestas = {};
  let paso = 0;
  let espera = 0;
  let enviando = false;
  let enviado = false;

  /* ---- Preguntas -------------------------------------------------------- */

  const elegidas = ({ id }) => [respuestas[id] || []].flat();

  function ayuda({ varias, max }) {
    if (!varias) return "";
    return max ? t({ es: "Elige hasta {max}.", en: "Pick up to {max}." }, { max }) : t({ es: "Puedes marcar varias.", en: "You can pick several." });
  }

  const opcion = (pregunta, [valor, es, en], i) => `
    <button class="opcion" type="button" data-valor="${valor}" aria-pressed="${elegidas(pregunta).includes(valor)}">
      <kbd aria-hidden="true">${i + 1}</kbd><span>${t({ es, en })}</span>
    </button>`;

  function dibujarPregunta() {
    const pregunta = PREGUNTAS[paso];
    const nota = ayuda(pregunta);
    zona.innerHTML = `
      <h2 class="encuesta__titulo" id="titulo-pregunta" tabindex="-1">${t(pregunta.texto)}</h2>
      ${nota ? `<p class="encuesta__nota">${nota}</p>` : ""}
      <div class="opciones" role="group" aria-labelledby="titulo-pregunta">${pregunta.opciones.map((o, i) => opcion(pregunta, o, i)).join("")}</div>
      ${pregunta.varias ? `<button class="btn btn--primary btn--lg" type="button" data-seguir>${t({ es: "Continuar", en: "Continue" })}</button>` : ""}`;
    actualizarOpciones();
  }

  function actualizarOpciones() {
    const marcadas = elegidas(PREGUNTAS[paso]);
    zona.querySelectorAll("[data-valor]").forEach((boton) =>
      boton.setAttribute("aria-pressed", String(marcadas.includes(boton.dataset.valor))));
    const seguir = zona.querySelector("[data-seguir]");
    if (seguir) seguir.disabled = !marcadas.length;
  }

  // Marca o desmarca un valor respetando el máximo y las opciones que van solas.
  function alternar({ max = Infinity, solas = [] }, actuales, valor) {
    if (actuales.includes(valor)) return actuales.filter((otro) => otro !== valor);
    if (solas.includes(valor)) return [valor];
    const combinables = actuales.filter((otro) => !solas.includes(otro));
    return combinables.length < max ? [...combinables, valor] : [...combinables.slice(1), valor];
  }

  function elegir(valor) {
    if (espera) return;
    const pregunta = PREGUNTAS[paso];
    respuestas = { ...respuestas, [pregunta.id]: pregunta.varias ? alternar(pregunta, elegidas(pregunta), valor) : valor };
    actualizarOpciones();
    if (!pregunta.varias) espera = setTimeout(() => ir(paso + 1), PAUSA);
  }

  /* ---- Pasos ------------------------------------------------------------ */

  function mostrar({ enfocar = true } = {}) {
    clearTimeout(espera);
    espera = 0;
    const enContacto = paso === CONTACTO;
    zona.hidden = enContacto;
    contacto.hidden = !enContacto;
    $("bienvenida").hidden = paso !== 0;
    $("atras").hidden = paso === 0;
    $("solo-correo").hidden = enContacto;
    $("cuenta").textContent = t({ es: "{n} de {total}", en: "{n} of {total}" }, { n: paso + 1, total: CONTACTO + 1 });
    $("avance").style.transform = `scaleX(${(paso + 1) / (CONTACTO + 1)})`;
    if (!enContacto) dibujarPregunta();
    if (!enfocar) return;
    window.scrollTo(0, 0);
    (enContacto ? contacto : zona).querySelector("h2").focus({ preventScroll: true });
  }

  // Cada paso entra en el historial: el botón «atrás» del móvil vuelve a la pregunta anterior.
  function ir(nuevo) {
    paso = nuevo;
    history.pushState({ paso }, "");
    mostrar();
  }

  /* ---- Contacto --------------------------------------------------------- */

  const valor = (nombre) => formulario.elements[nombre].value.trim();
  // Sin = + - @ al principio ni punto y coma: en un CSV abierto con Excel se leerían como una fórmula.
  const limpio = (nombre) => valor(nombre).replace(/\s+/g, " ").replace(/;/g, ",").replace(/^[\s=+@-]+/, "") || null;

  // Respuestas en el orden de las preguntas: lo que no se contestó va vacío.
  const reunir = () => ({
    ...Object.fromEntries(PREGUNTAS.map(({ id }) => [id, respuestas[id]?.length ? respuestas[id] : null])),
    email: valor("email"),
    nombre: limpio("nombre"),
    empresa: limpio("empresa"),
    telefono: limpio("telefono"),
    acepta: formulario.elements.acepta.checked,
    idioma: window.Pacifics.idiomaActual(),
    fuente: leerFuente(),
    version: VERSION,
  });

  // Las mismas reglas que comprueba la tabla de Supabase.
  const REGLAS = {
    email: () => /^[A-Za-z0-9_][^\s@,;"<>]*@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(valor("email")),
    telefono: () => !valor("telefono") || /^[0-9(][0-9() .-]{5,19}$/.test(limpio("telefono")),
    acepta: () => formulario.elements.acepta.checked,
  };

  function revisar() {
    const fallos = Object.keys(REGLAS).filter((nombre) => {
      const campo = formulario.elements[nombre];
      const valido = REGLAS[nombre]();
      campo.setAttribute("aria-invalid", String(!valido));
      $(`error-${nombre}`).hidden = valido;
      return !valido;
    });
    if (fallos.length) formulario.elements[fallos[0]].focus();
    return !fallos.length;
  }

  function marcarEnvio(activo) {
    enviando = activo;
    const boton = $("enviar");
    boton.disabled = activo;
    boton.textContent = activo ? "Enviando…" : "Enviar";
    traducir(boton);
  }

  function agradecer(guardado) {
    enviado = true;
    $("encuesta").hidden = true;
    gracias.hidden = false;
    $("aviso-local").hidden = guardado;
    gracias.querySelector("h1").focus();
    window.scrollTo(0, 0);
  }

  function avisarFallo(saturado) {
    const aviso = $("error-envio");
    aviso.textContent = saturado
      ? "Ahora mismo llegan demasiados registros. Tus respuestas siguen aquí: vuelve a intentarlo dentro de un rato."
      : "No se pudo enviar. Tus respuestas siguen aquí: revisa la conexión y vuelve a intentarlo.";
    traducir(aviso);
    aviso.hidden = false;
    aviso.focus();
  }

  async function enviar(evento) {
    evento.preventDefault();
    if (enviando || !revisar()) return;
    $("error-envio").hidden = true;
    // Un campo que las personas no ven: si llega relleno, lo escribió un robot y no se guarda.
    if (formulario.elements.pf_control.value) return agradecer(true);
    marcarEnvio(true);
    try {
      agradecer(await enviarRegistro(reunir()));
    } catch (error) {
      console.error("[registro]", error.message);
      avisarFallo(error.estado === 429);
    } finally {
      marcarEnvio(false);
    }
  }

  async function copiarEnlace() {
    const boton = $("copiar");
    const enlace = `${location.origin}${location.pathname}?ref=compartido`;
    try {
      await navigator.clipboard.writeText(enlace);
      boton.textContent = "Enlace copiado";
    } catch {
      boton.textContent = enlace; // sin permiso para copiar: que se pueda leer y copiar a mano
    }
    traducir(boton);
  }

  /* ---- Eventos ---------------------------------------------------------- */

  zona.addEventListener("click", (evento) => {
    const boton = evento.target.closest("button");
    if (!boton) return;
    if (boton.dataset.valor) elegir(boton.dataset.valor);
    if ("seguir" in boton.dataset) ir(paso + 1);
  });
  document.addEventListener("keydown", (evento) => {
    if (zona.hidden || $("encuesta").hidden || evento.repeat || evento.altKey || evento.ctrlKey || evento.metaKey) return;
    const elegida = PREGUNTAS[paso].opciones[Number(evento.key) - 1];
    if (elegida) elegir(elegida[0]);
  });
  // Sin cambiar la dirección: un #contenido en el historial estropearía el botón «Atrás».
  document.querySelector(".skip-link").addEventListener("click", (evento) => {
    evento.preventDefault();
    $("contenido").focus();
  });
  $("atras").addEventListener("click", () => history.back());
  $("solo-correo").addEventListener("click", () => ir(CONTACTO));
  $("copiar").addEventListener("click", copiarEnlace);
  formulario.addEventListener("submit", enviar);
  formulario.addEventListener("input", ({ target }) => {
    if (target.getAttribute("aria-invalid") === "true" && REGLAS[target.name]()) {
      target.setAttribute("aria-invalid", "false");
      $(`error-${target.name}`).hidden = true;
    }
  });
  window.addEventListener("popstate", (evento) => {
    if (enviado) return history.back(); // ya respondió: «atrás» sale de la encuesta
    paso = evento.state.paso;
    mostrar();
  });
  document.addEventListener("idioma", () => mostrar({ enfocar: false }));
  history.replaceState({ paso: 0 }, "");
})();
