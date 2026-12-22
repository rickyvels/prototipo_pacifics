const password = document.getElementById("password");
const togglePassword = document.getElementById("toggle-password");
const form = document.getElementById("login-form");
const submit = form.querySelector('button[type="submit"]');
const status = document.getElementById("login-status");

togglePassword.hidden = false;
togglePassword.addEventListener("click", () => {
  const show = password.type === "password";
  password.type = show ? "text" : "password";
  togglePassword.textContent = show ? "Ocultar" : "Mostrar";
  togglePassword.setAttribute("aria-label", show ? "Ocultar contraseña" : "Mostrar contraseña");
});

form.addEventListener("submit", () => {
  submit.disabled = true;
  submit.textContent = "Iniciando sesión…";
  status.textContent = "Comprobando tus credenciales.";
});
window.addEventListener("pageshow", () => {
  submit.disabled = false;
  submit.textContent = "Iniciar sesión";
  status.textContent = "";
});

const pauseAnimation = document.getElementById("pause-animation");
const factor = document.querySelector(".second-factor");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
function setPaused(paused) {
  document.body.classList.toggle("motion-paused", paused);
  pauseAnimation.setAttribute("aria-pressed", String(paused));
  pauseAnimation.textContent = paused ? "Reanudar animación" : "Pausar animación";
}
pauseAnimation.hidden = false;
setPaused(reducedMotion.matches);
pauseAnimation.addEventListener("click", () => setPaused(!document.body.classList.contains("motion-paused")));

if (factor.open) document.getElementById(document.getElementById("email").value ? "password" : "email").focus();
factor.addEventListener("toggle", () => { if (factor.open) document.getElementById("code").focus(); });
