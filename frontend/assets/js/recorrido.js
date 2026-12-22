/* Recorrido del caso en cinco pasos (caso-php.html).
   El último paso solo se abre después de aprobar el parche. Las flechas del teclado avanzan y retroceden. */
(() => {
  "use strict";

  const { dibujarMapa } = window.Pacifics;
  const ULTIMA = 5;
  const etapas = [...document.querySelectorAll("[data-etapa]")];
  const mapaFinal = document.getElementById("mapa-final");

  const delEnlace = () => {
    const numero = Number((/^#paso-([1-5])$/.exec(location.hash) || [])[1]);
    return numero || 1;
  };

  // aprobado: null, "parche" o "corte"
  let estado = { etapa: 1, aprobado: null };

  function mostrar({ enfocar = true } = {}) {
    etapas.forEach((el) => { el.hidden = Number(el.dataset.etapa) !== estado.etapa; });
    document.querySelectorAll(".etapas button").forEach((boton) => {
      const numero = Number(boton.dataset.ir);
      if (numero === estado.etapa) boton.setAttribute("aria-current", "step");
      else boton.removeAttribute("aria-current");
      boton.disabled = numero === ULTIMA && !estado.aprobado;
    });

    const resultado = estado.aprobado || "parche";
    document.querySelectorAll("[data-si]").forEach((el) => { el.hidden = el.dataset.si !== resultado; });
    mapaFinal.dataset.mapa = resultado;
    dibujarMapa(mapaFinal);

    history.replaceState(null, "", `${location.search}#paso-${estado.etapa}`);
    if (!enfocar) return;
    window.scrollTo(0, 0);
    [...document.querySelectorAll(`[data-etapa="${estado.etapa}"] h1`)]
      .find((titulo) => !titulo.closest("[hidden]"))?.focus({ preventScroll: true });
  }

  function cambiar(cambios) {
    estado = { ...estado, ...cambios };
    mostrar();
  }

  function ir(numero) {
    const bloqueada = numero === ULTIMA && !estado.aprobado;
    if (numero < 1 || numero > ULTIMA || bloqueada) return;
    cambiar({ etapa: numero });
  }

  // Un enlace directo al último paso da el parche por aprobado.
  function abrirEnlace(opciones) {
    const etapa = delEnlace();
    estado = { etapa, aprobado: estado.aprobado || (etapa === ULTIMA ? "parche" : null) };
    mostrar(opciones);
  }

  document.addEventListener("click", (evento) => {
    const boton = evento.target.closest("button");
    if (!boton) return;
    if (boton.dataset.ir) ir(Number(boton.dataset.ir));
    if (boton.dataset.aprobar) cambiar({ aprobado: boton.dataset.aprobar, etapa: ULTIMA });
    if ("reiniciar" in boton.dataset) cambiar({ aprobado: null, etapa: 1 });
  });

  document.addEventListener("keydown", (evento) => {
    if (evento.defaultPrevented || evento.altKey || evento.ctrlKey || evento.metaKey || evento.shiftKey) return;
    if (evento.key === "ArrowRight") ir(estado.etapa + 1);
    if (evento.key === "ArrowLeft") ir(estado.etapa - 1);
  });

  window.addEventListener("hashchange", () => {
    if (location.hash.startsWith("#paso-")) abrirEnlace(); // «Saltar al contenido» no cambia de paso
  });
  document.addEventListener("DOMContentLoaded", () => abrirEnlace({ enfocar: false }));
})();
