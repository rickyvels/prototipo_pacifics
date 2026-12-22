/* Cambio de idioma (ES | EN).
   El español está escrito en las páginas. El inglés está en los archivos en-*.js, como pares
   "texto en español": "texto en inglés". Si falta un par, se muestra el español.

   En JavaScript, Pacifics.t() acepta un texto en español o un objeto { es, en }, y rellena {huecos}. */
(() => {
  "use strict";

  const CLAVE = "pacifics-idioma";
  const IDIOMAS = ["es", "en"];
  const ATRIBUTOS = ["aria-label", "placeholder", "alt", "data-rotulo", "data-tip", "data-tip-title"];
  const SIN_TRADUCIR = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEXTAREA", "CODE"]);
  const raiz = document.documentElement;

  const leerGuardado = () => { try { return localStorage.getItem(CLAVE); } catch { return null; } };
  const guardar = (valor) => { try { localStorage.setItem(CLAVE, valor); } catch { /* navegación privada */ } };
  const delEnlace = new URLSearchParams(location.search).get("lang");
  const delNavegador = (navigator.language || "es").toLowerCase().startsWith("es") ? "es" : "en";

  let idioma = [delEnlace, leerGuardado(), delNavegador].find((valor) => IDIOMAS.includes(valor));

  /* ---- Textos ----------------------------------------------------------- */

  const diccionario = new Map();
  const textos = (pares) => Object.entries(pares).forEach(([es, en]) => diccionario.set(es, en));
  const enIdioma = (es) => (idioma === "es" ? es : diccionario.get(es.replace(/\s+/g, " ")) ?? es);

  function t(texto, huecos = {}) {
    const base = typeof texto === "string" ? enIdioma(texto) : texto[idioma];
    return base.replace(/\{(\w+)\}/g, (hueco, nombre) => (nombre in huecos ? huecos[nombre] : hueco));
  }

  const numero = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, idioma === "es" ? "." : ",");

  /* ---- Página ----------------------------------------------------------- */

  // Recuerda el español de cada texto y lo último que se escribió: si otro código lo cambió, manda lo nuevo.
  const recordados = new WeakMap();
  const original = (registro, actual) => (registro && registro.puesto === actual ? registro.es : actual);

  function traducirNodo(nodo) {
    const es = original(recordados.get(nodo), nodo.data);
    const [, antes, centro, despues] = /^(\s*)([\s\S]*?)(\s*)$/.exec(es);
    const puesto = antes + enIdioma(centro) + despues;
    if (puesto !== nodo.data) nodo.data = puesto;
    recordados.set(nodo, { es, puesto });
  }

  function traducirAtributos(el, atributos) {
    const registros = recordados.get(el) || {};
    atributos.filter((nombre) => el.hasAttribute(nombre)).forEach((nombre) => {
      const actual = el.getAttribute(nombre);
      const es = original(registros[nombre], actual);
      const puesto = enIdioma(es);
      if (puesto !== actual) el.setAttribute(nombre, puesto);
      registros[nombre] = { es, puesto };
    });
    recordados.set(el, registros);
  }

  function traducir(zona = raiz) {
    const nodos = document.createTreeWalker(zona, NodeFilter.SHOW_TEXT, (nodo) =>
      SIN_TRADUCIR.has(nodo.parentNode.nodeName) || !nodo.data.trim() ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT);
    while (nodos.nextNode()) traducirNodo(nodos.currentNode);
    [zona, ...zona.querySelectorAll(ATRIBUTOS.map((nombre) => `[${nombre}]`).join())].forEach((el) => traducirAtributos(el, ATRIBUTOS));
  }

  function aplicar() {
    raiz.lang = idioma;
    traducir();
    document.querySelectorAll('meta[name="description"]').forEach((el) => traducirAtributos(el, ["content"]));
    document.querySelectorAll("[data-idioma]").forEach((boton) =>
      boton.setAttribute("aria-pressed", String(boton.dataset.idioma === idioma)));
    raiz.classList.remove("traduciendo");
    document.dispatchEvent(new CustomEvent("idioma"));
  }

  function cambiar(nuevo) {
    if (nuevo === idioma) return;
    idioma = nuevo;
    guardar(nuevo);
    if (delEnlace) {
      const url = new URL(location.href);
      url.searchParams.set("lang", nuevo);
      history.replaceState(history.state, "", url);
    }
    aplicar();
  }

  /* ---- Arranque --------------------------------------------------------- */

  raiz.classList.add("js");
  raiz.lang = idioma;
  if (IDIOMAS.includes(delEnlace)) guardar(delEnlace);
  if (idioma !== "es") raiz.classList.add("traduciendo"); // evita que se vea un instante en español

  window.Pacifics = { t, numero, textos, traducir, idiomaActual: () => idioma };
  document.addEventListener("click", (evento) => {
    const boton = evento.target.closest("[data-idioma]");
    if (boton) cambiar(boton.dataset.idioma);
  });
  document.addEventListener("DOMContentLoaded", aplicar);
})();
