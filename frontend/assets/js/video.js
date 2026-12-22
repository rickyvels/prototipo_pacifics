/* Video de la portada: elige el archivo según el idioma, se reproduce sin sonido
   y ofrece verlo con sonido. Con sonido no se repite, para que la voz no empiece otra vez. */
(() => {
  "use strict";

  const video = document.querySelector("[data-video]");
  if (!video) return;

  const boton = document.querySelector(".hero-video__sonido");
  const menosMovimiento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ahorroDeDatos = Boolean(navigator.connection && navigator.connection.saveData);
  const solo = !menosMovimiento && !ahorroDeDatos;

  function cargar() {
    const base = `${video.dataset.video}-${window.Pacifics.idiomaActual()}`;
    video.poster = `${base}.jpg`;
    video.autoplay = solo && video.muted;
    video.src = `${base}.mp4`;
  }

  function ajustarSonido() {
    video.loop = video.muted;
    boton.hidden = !video.muted;
  }

  boton.addEventListener("click", () => {
    video.muted = false;
    video.currentTime = 0;
    video.play().catch(() => { video.muted = true; }); // el navegador no dejó: sigue sin sonido
    video.focus();
  });
  video.addEventListener("volumechange", ajustarSonido);
  document.addEventListener("idioma", cargar);
  ajustarSonido();
})();
