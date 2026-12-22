// Configuración, Mi seguridad, Usuarios y accesos y cambio obligatorio de contraseña.

const NOMBRES_ROL = { viewer: 'Lectura', analyst: 'Analista', admin: 'Administración' };
let configuracionSegundoFactor = null;   // { secret, uri } mientras se activa
let codigosRecienCreados = null;          // se muestran una sola vez
let contrasenaTemporal = null;            // { email, password } se muestra una sola vez
let usuariosOrganizacion = null;

const sinBackend = () => `<div class="notice">Esta sección necesita la consola con backend y una sesión iniciada.</div>`;

async function recargarCuenta() {
  cuentaActual = await pedirJson('/api/cuenta');
  try { registroSeguridad = (await pedirJson('/api/state')).securityLog || []; } catch { /* el perfil ya está al día */ }
}

function enviarFormulario(evento, ejecutar) {
  evento.preventDefault();
  const formulario = evento.target;
  const boton = formulario.querySelector('button[type="submit"]');
  const datos = Object.fromEntries(new FormData(formulario));
  const error = formulario.querySelector('.v7-form-error');
  if (error) error.textContent = '';
  boton.disabled = true;
  ejecutar(datos, formulario)
    .catch(fallo => { if (error) error.textContent = fallo.message; else notify(fallo.message); })
    .finally(() => { boton.disabled = false; });
}

function campo(nombre, etiqueta, tipo = 'password', extra = '') {
  const autocompletar = { actual: 'current-password', nueva: 'new-password', confirmacion: 'new-password', password: 'current-password', code: 'one-time-code', email: 'off' }[nombre] || 'off';
  return `<div class="v7-field"><label for="f-${nombre}">${etiqueta}</label><input id="f-${nombre}" name="${nombre}" type="${tipo}" autocomplete="${autocompletar}" required ${extra}></div>`;
}

const formularioContrasena = (titulo = 'Cambiar contraseña') => `
  <form class="v7-form" onsubmit="enviarFormulario(event,cambiarContrasena)" aria-label="${titulo}">
    ${campo('actual', 'Contraseña actual')}
    ${campo('nueva', 'Contraseña nueva', 'password', 'minlength="12" maxlength="128" aria-describedby="f-nueva-ayuda"')}
    <small id="f-nueva-ayuda">Al menos 12 caracteres. Una frase larga es más segura que una palabra con símbolos.</small>
    ${campo('confirmacion', 'Repite la contraseña nueva', 'password', 'minlength="12" maxlength="128"')}
    <p class="v7-form-error" role="alert"></p>
    <button type="submit" class="primary">${titulo}</button>
  </form>`;

async function cambiarContrasena(datos, formulario) {
  if (datos.nueva !== datos.confirmacion) throw Error('Las contraseñas nuevas no coinciden.');
  await pedirJson('/api/cuenta/contrasena', { current: datos.actual, new: datos.nueva });
  formulario.reset();
  if (!$('app') || $('app').style.display !== 'grid') { location.reload(); return; }
  await recargarCuenta();
  notify('Contraseña cambiada. Se cerraron tus otras sesiones.');
  show('security');
}

// Cuenta creada con contraseña temporal: antes de cargar la consola hay que reemplazarla.
function mostrarCambioObligatorio() {
  const landing = $('landing');
  landing.removeAttribute('role');
  landing.className = 'v7-forced';
  landing.innerHTML = `<section class="panel"><div class="panelbody">
    <img src="/marca_pacifics.png" alt="" width="40" height="40">
    <h1>Elige tu contraseña</h1>
    <p>Tu cuenta usa una contraseña temporal. Reemplázala para entrar a la consola.</p>
    ${formularioContrasena('Guardar y entrar')}
    <form action="/logout" method="post"><button type="submit" class="v7-link">Cerrar sesión</button></form>
  </div></section>`;
  $('f-actual')?.focus();
}

function vistaConfiguracion() {
  if (!cuentaActual) return heading('Configuración', 'Organización, cuenta y accesos.') + sinBackend();
  const c = cuentaActual;
  const esAdmin = c.role === 'admin';
  return heading('Configuración', 'Organización, cuenta y accesos.') +
    `<div class="v7-grid v7-grid-2">
      ${panel('Organización', `<div class="panelbody v7-org"><span class="v7-avatar">${esc(c.organization.slice(0, 2).toUpperCase())}</span><div><b>${esc(c.organization)}</b><small>Escenario de demostración Andina Pay</small><small>${esc(c.email)} · ${esc(NOMBRES_ROL[c.role] || c.role)}</small></div></div>
        <div class="panelbody v7-actions"><button class="primary" onclick="show('security')">${ico('lock')} Mi seguridad</button>${esAdmin ? `<button onclick="show('users')">${ico('identities')} Usuarios y accesos</button>` : ''}</div>`)}
      ${panel('Seguridad de tu cuenta', `<dl class="v7-facts panelbody">
        <div><dt>Segundo factor</dt><dd>${c.twoFactor ? badge('ACTIVO', 'green') : badge('DESACTIVADO', 'amber')}</dd></div>
        <div><dt>Sesiones activas</dt><dd>${c.activeSessions}</dd></div>
        <div><dt>Último acceso</dt><dd>${c.lastLogin ? esc(fechaLegible(c.lastLogin)) : '—'}</dd></div>
      </dl>`)}
    </div>` +
    panel(esAdmin ? `Actividad de ${esc(c.organization)}` : 'Tu actividad', registroSeguridad.length ? `<ul class="v7-list">${registroSeguridad.slice(0, 8).map(e => `<li><div class="v7-list-row"><span><b>${esc(etiquetaEvento(e.event))}</b><small>${esc(e.actor)} · ${esc(e.detail)}</small></span><time>${esc(fechaLegible(e.time))}</time></div></li>`).join('')}</ul>` : '<p class="panelbody v7-empty">Sin actividad registrada.</p>',
      `<button class="v7-link" onclick="categoriaAuditoria='accesos';show('audit')">Ver todo</button>`);
}

function vistaSeguridad() {
  if (!cuentaActual) return heading('Mi seguridad', 'Contraseña, segundo factor y sesiones.') + sinBackend();
  const c = cuentaActual;
  const codigos = codigosRecienCreados;
  codigosRecienCreados = null;
  let segundoFactor;
  if (codigos) {
    segundoFactor = `<div class="v7-secret" role="status"><b>Guarda estos códigos de recuperación</b><small>Cada uno sirve una sola vez si pierdes el teléfono. No se volverán a mostrar.</small><ol class="v7-codes">${codigos.map(k => `<li><code>${esc(k)}</code></li>`).join('')}</ol><div class="v7-actions"><button onclick="copiarTexto(${esc(JSON.stringify(codigos.join('\n')))},'Códigos copiados')">Copiar</button><button onclick="descargarCodigos(${esc(JSON.stringify(codigos))})">Descargar .txt</button></div></div>`;
  } else if (c.twoFactor) {
    segundoFactor = `<p>${badge('ACTIVO', 'green')} Te pediremos un código de tu app de autenticación al iniciar sesión. Te quedan <b>${c.recoveryCodesLeft}</b> códigos de recuperación.</p>
      <details class="v7-details"><summary>Generar códigos de recuperación nuevos</summary><form class="v7-form" onsubmit="enviarFormulario(event,renovarCodigos)">${campo('code', 'Código actual de tu app', 'text', 'inputmode="numeric" maxlength="32"')}<p class="v7-form-error" role="alert"></p><button type="submit">Generar códigos nuevos</button></form></details>
      <details class="v7-details"><summary>Desactivar el segundo factor</summary><form class="v7-form" onsubmit="enviarFormulario(event,desactivarSegundoFactor)">${campo('password', 'Contraseña')}${campo('code', 'Código de tu app o de recuperación', 'text', 'maxlength="32"')}<p class="v7-form-error" role="alert"></p><button type="submit">Desactivar</button></form></details>`;
  } else if (configuracionSegundoFactor) {
    const clave = configuracionSegundoFactor.secret.match(/.{1,4}/g).join(' ');
    segundoFactor = `<ol class="v7-howto">
        <li>Abre tu app de autenticación (Google Authenticator, Microsoft Authenticator, 1Password u otra) y elige <b>añadir cuenta con clave</b>.</li>
        <li>Escribe esta clave de configuración:<div class="v7-secret"><code>${esc(clave)}</code><button onclick="copiarTexto('${esc(configuracionSegundoFactor.secret)}','Clave copiada')">Copiar</button></div>
          <details class="v7-details"><summary>¿Tu app acepta un enlace otpauth?</summary><code class="v7-uri">${esc(configuracionSegundoFactor.uri)}</code><button onclick="copiarTexto(${esc(JSON.stringify(configuracionSegundoFactor.uri))},'Enlace copiado')">Copiar enlace</button></details></li>
        <li>Escribe el código de 6 cifras que muestra la app.</li>
      </ol>
      <form class="v7-form" onsubmit="enviarFormulario(event,confirmarSegundoFactor)">${campo('code', 'Código de 6 cifras', 'text', 'inputmode="numeric" pattern="[0-9 ]{6,7}" maxlength="7"')}<p class="v7-form-error" role="alert"></p><div class="v7-actions"><button type="submit" class="primary">Activar segundo factor</button><button type="button" onclick="configuracionSegundoFactor=null;show('security')">Cancelar</button></div></form>`;
  } else {
    segundoFactor = `<p>${badge('DESACTIVADO', 'amber')} Con el segundo factor, una contraseña robada no basta para entrar.</p>
      <form class="v7-form" onsubmit="enviarFormulario(event,iniciarSegundoFactor)">${campo('password', 'Confirma tu contraseña')}<p class="v7-form-error" role="alert"></p><button type="submit" class="primary">Configurar segundo factor</button></form>`;
  }
  return heading('Mi seguridad', `${esc(c.email)} · ${esc(NOMBRES_ROL[c.role] || c.role)} en ${esc(c.organization)}`) +
    `<div class="v7-grid v7-grid-2">
      ${panel('Segundo factor', `<div class="panelbody">${segundoFactor}</div>`)}
      <div class="v7-stack">
        ${panel('Contraseña', `<div class="panelbody">${formularioContrasena()}</div>`)}
        ${panel('Sesiones', `<div class="panelbody"><dl class="v7-facts"><div><dt>Sesiones activas</dt><dd>${c.activeSessions}</dd></div><div><dt>Último acceso</dt><dd>${c.lastLogin ? esc(fechaLegible(c.lastLogin)) : '—'}</dd></div></dl><button onclick="cerrarOtrasSesiones()" ${c.activeSessions > 1 ? '' : 'disabled'}>Cerrar las demás sesiones</button></div>`)}
      </div>
    </div>`;
}

async function iniciarSegundoFactor(datos) {
  configuracionSegundoFactor = await pedirJson('/api/cuenta/segundo-factor/iniciar', { password: datos.password });
  show('security');
}

async function confirmarSegundoFactor(datos) {
  const respuesta = await pedirJson('/api/cuenta/segundo-factor/confirmar', { code: datos.code });
  configuracionSegundoFactor = null;
  codigosRecienCreados = respuesta.recoveryCodes;
  await recargarCuenta();
  notify('Segundo factor activado. Se cerraron tus otras sesiones.');
  show('security');
}

async function renovarCodigos(datos) {
  codigosRecienCreados = (await pedirJson('/api/cuenta/segundo-factor/codigos', { code: datos.code })).recoveryCodes;
  await recargarCuenta();
  show('security');
}

async function desactivarSegundoFactor(datos) {
  await pedirJson('/api/cuenta/segundo-factor/desactivar', { password: datos.password, code: datos.code });
  await recargarCuenta();
  notify('Segundo factor desactivado');
  show('security');
}

async function cerrarOtrasSesiones() {
  try {
    const { closed } = await pedirJson('/api/cuenta/sesiones/cerrar-otras', {});
    await recargarCuenta();
    notify(closed === 1 ? 'Se cerró 1 sesión' : `Se cerraron ${closed} sesiones`);
    show('security');
  } catch (error) { notify(error.message); }
}

function descargarCodigos(codigos) {
  const enlace = document.createElement('a');
  enlace.href = URL.createObjectURL(new Blob([`Códigos de recuperación de Pacifics · ${cuentaActual.email}\nCada código sirve una sola vez.\n\n${codigos.join('\n')}\n`], { type: 'text/plain;charset=utf-8' }));
  enlace.download = 'pacifics-codigos-recuperacion.txt';
  enlace.click();
  setTimeout(() => URL.revokeObjectURL(enlace.href), 1000);
}

/* ---------- Usuarios y accesos (administración) ---------- */

async function cargarUsuarios() {
  try { usuariosOrganizacion = await pedirJson('/api/organizacion/usuarios'); }
  catch (error) { usuariosOrganizacion = { error: error.message }; }
  if (page === 'users') show('users');
}

function vistaUsuarios() {
  const titulo = heading('Usuarios y accesos', 'Quién entra a la consola de tu organización y con qué rol.');
  if (!cuentaActual) return titulo + sinBackend();
  if (cuentaActual.role !== 'admin') return titulo + '<div class="notice">Solo los administradores de la organización gestionan usuarios.</div>';
  if (!usuariosOrganizacion) { cargarUsuarios(); return titulo + '<p class="v7-empty">Cargando usuarios…</p>'; }
  if (usuariosOrganizacion.error) return titulo + `<div class="notice">${esc(usuariosOrganizacion.error)}</div>`;
  const temporal = contrasenaTemporal;
  contrasenaTemporal = null;
  const opcionesRol = actual => Object.entries(NOMBRES_ROL).map(([id, nombre]) => `<option value="${id}" ${id === actual ? 'selected' : ''}>${nombre}</option>`).join('');
  return titulo +
    (temporal ? `<div class="v7-secret" role="status"><b>Contraseña temporal de ${esc(temporal.email)}</b><small>Compártela por un canal seguro. Se mostrará una sola vez y se pedirá cambiarla en el primer acceso.</small><code>${esc(temporal.password)}</code><button onclick="copiarTexto(${esc(JSON.stringify(temporal.password))},'Contraseña temporal copiada')">Copiar</button></div>` : '') +
    `<div class="v7-grid v7-grid-users">
      ${panel('Invitar usuario', `<form class="v7-form panelbody" onsubmit="enviarFormulario(event,invitarUsuario)">${campo('email', 'Correo', 'email', 'maxlength="254"')}<div class="v7-field"><label for="f-role">Rol</label><select id="f-role" name="role">${opcionesRol('viewer')}</select></div><p class="v7-form-error" role="alert"></p><button type="submit" class="primary">Crear acceso</button><small>No se envía correo: tú compartes la contraseña temporal.</small></form>`)}
      ${panel('Usuarios de la organización', `<div class="tablewrap"><table><thead><tr><th>Correo</th><th>Rol</th><th>Estado</th><th>Segundo factor</th><th>Último acceso</th><th>Acciones</th></tr></thead><tbody>${usuariosOrganizacion.map(u => `<tr>
        <td><b>${esc(u.email)}</b>${u.self ? ' <small>(tú)</small>' : ''}${u.mustChangePassword ? '<br><small>Contraseña temporal pendiente</small>' : ''}</td>
        <td><label class="sr-only" for="rol-${esc(u.email)}">Rol de ${esc(u.email)}</label><select id="rol-${esc(u.email)}" ${u.self ? 'disabled' : ''} onchange="accionUsuario('rol',${esc(JSON.stringify(u.email))},this.value)">${opcionesRol(u.role)}</select></td>
        <td>${u.active ? badge('ACTIVO', 'green') : badge('DESACTIVADO')}</td>
        <td>${u.twoFactor ? badge('ACTIVO', 'green') : badge('NO')}</td>
        <td>${u.lastLogin ? esc(fechaLegible(u.lastLogin)) : '—'}</td>
        <td class="v7-row-actions">${u.self ? '<small>Gestiona tu cuenta en Mi seguridad</small>' : `
          <button onclick="accionUsuario('estado',${esc(JSON.stringify(u.email))},${!u.active})">${u.active ? 'Desactivar' : 'Activar'}</button>
          <button onclick="accionUsuario('restablecer',${esc(JSON.stringify(u.email))})">Restablecer contraseña</button>
          ${u.twoFactor ? `<button onclick="accionUsuario('segundo-factor',${esc(JSON.stringify(u.email))})">Quitar segundo factor</button>` : ''}`}</td>
      </tr>`).join('')}</tbody></table></div>`)}
    </div>`;
}

async function invitarUsuario(datos) {
  const { temporaryPassword } = await pedirJson('/api/organizacion/usuarios', { email: datos.email, role: datos.role });
  contrasenaTemporal = { email: datos.email.trim().toLowerCase(), password: temporaryPassword };
  await recargarCuenta().catch(() => {});
  await cargarUsuarios();
}

const CONFIRMACIONES = {
  restablecer: email => `¿Crear una contraseña temporal para ${email}? Sus sesiones se cerrarán.`,
  'segundo-factor': email => `¿Quitar el segundo factor de ${email}? Podrá entrar solo con su contraseña hasta que lo active de nuevo.`
};

async function accionUsuario(tipo, email, valor) {
  if (CONFIRMACIONES[tipo] && !confirm(CONFIRMACIONES[tipo](email))) return;
  if (tipo === 'estado' && valor === false && !confirm(`¿Desactivar a ${email}? Sus sesiones se cerrarán.`)) return;
  try {
    if (tipo === 'rol') await pedirJson('/api/organizacion/usuarios/rol', { email, role: valor });
    if (tipo === 'estado') await pedirJson('/api/organizacion/usuarios/estado', { email, active: valor });
    if (tipo === 'segundo-factor') await pedirJson('/api/organizacion/usuarios/quitar-segundo-factor', { email });
    if (tipo === 'restablecer') {
      const { temporaryPassword } = await pedirJson('/api/organizacion/usuarios/restablecer-contrasena', { email });
      contrasenaTemporal = { email, password: temporaryPassword };
    }
    notify('Cambio guardado');
  } catch (error) {
    notify(error.message);
  }
  await recargarCuenta().catch(() => {});
  await cargarUsuarios();
}
