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
