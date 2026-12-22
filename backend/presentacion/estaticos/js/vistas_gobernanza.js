// Gobernanza de IA, eficiencia operativa, informes, API/MCP/CLI y auditoría.

const numero = n => Number(n).toLocaleString('es-PE', { maximumFractionDigits: 1 });

/* ---------- Gobernanza de IA ---------- */

const HERRAMIENTAS_MCP = [
  ['get_attack_paths', 'Lista las rutas calculadas y su estado.', 'Lectura'],
  ['inspect_node_context', 'Devuelve el contexto de un activo: relaciones y hallazgos.', 'Lectura'],
  ['explain_choke_point', 'Explica el punto de corte y su efecto en las rutas.', 'Lectura'],
  ['propose_remediation_ticket', 'Redacta un ticket de remediación. No lo ejecuta.', 'Propuesta · requiere aprobación humana']
];

function vistaGobernanzaIA() {
  const revisadas = v3ReadLocal('pacifics-ai-revision', {});
  const total = HERRAMIENTAS_MCP.filter(([id]) => revisadas[id]).length;
  const marcos = [
    ['OWASP Top 10 para LLM', 'Inyección de instrucciones, fuga de datos, abuso de herramientas.'],
    ['OWASP Agentic AI', 'Permisos de agentes, cadenas de herramientas, supervisión humana.'],
    ['NIST AI RMF', 'Gobernar, mapear, medir y gestionar el riesgo de IA.'],
    ['MITRE ATLAS', 'Tácticas y técnicas adversarias contra sistemas de IA.']
  ];
  return heading('Gobernanza de IA', 'Inventario y controles para los agentes que consultan o actúan sobre la organización.') +
    `<div class="notice">Andina Pay no tiene agentes registrados. Esta vista muestra el marco con el que se evaluarán; ninguna evaluación está completa todavía.</div>` +
    `<ol class="v7-ai-chain">${[
      ['Entrada', 'Instrucciones y datos que recibe el agente', 'globe'],
      ['Agente', 'Modelo, objetivo y responsable', 'identities'],
      ['Herramientas', 'Qué puede leer o proponer', 'api'],
      ['Control', 'Aprobación humana y registro', 'decisions']
    ].map(([t, d, i]) => `<li>${ico(i)}<b>${t}</b><small>${d}</small><span>Sin datos</span></li>`).join('')}</ol>` +
    kpis([
      ['Agentes identificados', 0, 'ninguno registrado'],
      ['Herramientas revisadas', `${total}/${HERRAMIENTAS_MCP.length}`, 'revisión local'],
      ['Marcos evaluados', `0/${marcos.length}`, 'evaluación pendiente']
    ]) +
    `<div class="v7-grid v7-grid-2">
      ${panel('Marcos de referencia', `<ul class="v7-list">${marcos.map(([m, d]) => `<li><div class="v7-list-row"><span><b>${m}</b><small>${d}</small></span>${badge('EVALUACIÓN PENDIENTE', 'amber')}</div></li>`).join('')}</ul>`)}
      ${panel('Revisión de herramientas expuestas a agentes', `<ul class="v7-list">${HERRAMIENTAS_MCP.map(([id, d, alcance]) => `<li><label class="v7-check"><input type="checkbox" ${revisadas[id] ? 'checked' : ''} onchange="marcarRevision('${id}',this.checked)"><span><code>${id}</code><small>${d} · ${alcance}</small></span></label></li>`).join('')}</ul><p class="panelbody v7-foot">La marca se guarda solo en este navegador.</p>`)}
    </div>` +
    panel('Evidencia de evaluación', '<p class="panelbody v7-empty">Sin evidencia registrada. Cuando se registre un agente, aquí aparecerán las pruebas y su resultado.</p>');
}

function marcarRevision(id, valor) {
  const revisadas = v3ReadLocal('pacifics-ai-revision', {});
  revisadas[id] = valor;
  v3WriteLocal('pacifics-ai-revision', revisadas);
  show('ai');
}

/* ---------- Eficiencia operativa (datos ilustrativos) ---------- */

const CICLOS_ILUSTRATIVOS = [31, 25, 29, 23, 35, 27, 27, 30, 24, 28, 33, 25, 22, 29, 32, 27, 24, 30, 27, 23, 34, 28, 26, 31, 26, 30, 23, 28, 30, 21];
const REGISTROS_POR_CICLO = 240;

function datosEficiencia() {
  const completo = CICLOS_ILUSTRATIVOS.length * REGISTROS_POR_CICLO;
  const incremental = CICLOS_ILUSTRATIVOS.reduce((a, b) => a + b, 0);
  return { completo, incremental, promedio: incremental / CICLOS_ILUSTRATIVOS.length, evitado: (1 - incremental / completo) * 100, operaciones: completo - incremental };
}

function graficoBarrasEficiencia(d) {
  const filas = [['Reprocesamiento completo', 100, d.completo, 'is-base'], ['Reingesta incremental', (d.incremental / d.completo) * 100, d.incremental, '']];
  const ancho = 420;
  return `<svg class="v7-chart" viewBox="0 0 560 128" role="img" aria-label="Registros procesados: reprocesamiento completo 100 %, reingesta incremental ${numero(filas[1][1])} %">
    ${[0, 50, 100].map(p => `<line class="v7-grid-line" x1="${120 + p * ancho / 100}" x2="${120 + p * ancho / 100}" y1="8" y2="104"/><text class="v7-axis" x="${120 + p * ancho / 100}" y="122" text-anchor="middle">${p} %</text>`).join('')}
    ${filas.map(([label, pct, n, cls], i) => {
      const y = 26 + i * 46, w = Math.max(4, pct * ancho / 100);
      return `<g class="v7-bar ${cls}" tabindex="0" data-tip="${esc(label)}: ${numero(n)} registros (${numero(pct)} %)" onpointerenter="mostrarTip(event)" onpointerleave="ocultarTip()" onfocus="mostrarTip(event)" onblur="ocultarTip()">
        <text class="v7-label" x="112" y="${y + 11}" text-anchor="end">${label.split(' ')[0]}</text>
        <rect class="v7-hit" x="120" y="${y - 8}" width="${ancho}" height="30"/>
        <path d="M120 ${y}h${w - 4}a4 4 0 0 1 4 4v6a4 4 0 0 1-4 4h-${w - 4}z"/>
        <text class="v7-value" x="${120 + w + 8}" y="${y + 11}">${numero(pct)} %</text></g>`;
    }).join('')}
  </svg>`;
}

function graficoLineaEficiencia(d) {
  const W = 640, H = 220, L = 36, R = 88, T = 14, B = 30, max = 40;
  const x = i => L + i * (W - L - R) / (CICLOS_ILUSTRATIVOS.length - 1);
  const y = v => T + (1 - v / max) * (H - T - B);
  const puntos = CICLOS_ILUSTRATIVOS.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  return `<svg class="v7-chart" id="v7-linea" viewBox="0 0 ${W} ${H}" role="img" aria-label="Registros reprocesados por ciclo con reingesta incremental; promedio ${numero(d.promedio)}">
    ${[0, 10, 20, 30, 40].map(v => `<line class="v7-grid-line" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text class="v7-axis" x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${v}</text>`).join('')}
    ${[1, 10, 20, 30].map(c => `<text class="v7-axis" x="${x(c - 1)}" y="${H - 8}" text-anchor="middle">Ciclo ${c}</text>`).join('')}
    <line class="v7-ref" x1="${L}" x2="${W - R}" y1="${y(d.promedio)}" y2="${y(d.promedio)}"/>
    <text class="v7-ref-label" x="${W - R + 8}" y="${y(d.promedio) + 4}">Promedio ${numero(d.promedio)}</text>
    <polyline class="v7-line" points="${puntos}"/>
    <g id="v7-cursor" style="display:none"><line class="v7-crosshair" y1="${T}" y2="${H - B}"/><circle r="4.5"/></g>
    <rect class="v7-hit" x="${L}" y="${T}" width="${W - L - R}" height="${H - T - B}" onpointermove="moverCursorLinea(event)" onpointerleave="ocultarTip()"/>
  </svg>`;
}

function moverCursorLinea(event) {
  const svg = $('v7-linea'), cursor = $('v7-cursor');
  if (!svg || !cursor) return;
  const caja = svg.getBoundingClientRect();
  const W = 640, H = 220, L = 36, R = 88, T = 14, B = 30;
  const px = (event.clientX - caja.left) * W / caja.width;
  const i = Math.max(0, Math.min(CICLOS_ILUSTRATIVOS.length - 1, Math.round((px - L) / ((W - L - R) / (CICLOS_ILUSTRATIVOS.length - 1)))));
  const cx = L + i * (W - L - R) / (CICLOS_ILUSTRATIVOS.length - 1);
  const cy = T + (1 - CICLOS_ILUSTRATIVOS[i] / 40) * (H - T - B);
  cursor.style.display = '';
  cursor.querySelector('line').setAttribute('x1', cx);
  cursor.querySelector('line').setAttribute('x2', cx);
  cursor.querySelector('circle').setAttribute('cx', cx);
  cursor.querySelector('circle').setAttribute('cy', cy);
  mostrarTip(event, `Ciclo ${i + 1} · ${CICLOS_ILUSTRATIVOS[i]} registros reprocesados`);
}

function mostrarTip(event, texto) {
  let tip = $('v7-tip');
  if (!tip) { document.body.insertAdjacentHTML('beforeend', '<div id="v7-tip" class="v7-tip" role="tooltip" hidden></div>'); tip = $('v7-tip'); }
  tip.textContent = texto || event.currentTarget.dataset.tip;
  tip.hidden = false;
  const caja = event.currentTarget.getBoundingClientRect();
  const x = event.clientX || caja.left + caja.width / 2, y = event.clientY || caja.top;
  tip.style.left = Math.min(innerWidth - tip.offsetWidth - 8, x + 12) + 'px';
  tip.style.top = Math.max(8, y - tip.offsetHeight - 12) + 'px';
}

function ocultarTip() {
  $('v7-tip')?.setAttribute('hidden', '');
  const cursor = $('v7-cursor');
  if (cursor) cursor.style.display = 'none';
}

function vistaEficiencia() {
  const d = datosEficiencia();
  return heading('Eficiencia operativa', 'Cuánto trabajo evita reingerir solo lo que cambió frente a reprocesar todo.', badge('DATOS ILUSTRATIVOS', 'amber')) +
    `<div class="notice">Datos ilustrativos: ${CICLOS_ILUSTRATIVOS.length} ciclos simulados de ${REGISTROS_POR_CICLO} registros cada uno. No son mediciones de un cliente ni de producción.</div>` +
    kpis([
      ['Reprocesamiento completo', numero(d.completo), `${CICLOS_ILUSTRATIVOS.length} ciclos × ${REGISTROS_POR_CICLO} registros`],
      ['Reingesta incremental', numero(d.incremental), `promedio ${numero(d.promedio)} por ciclo`],
      ['Cómputo evitado', `${numero(d.evitado)} %`, 'registros que no se reprocesan', 'is-ok'],
      ['Operaciones evitadas', numero(d.operaciones), 'en los 30 ciclos']
    ]) +
    `<div class="v7-grid v7-grid-2">
      ${panel('Registros procesados por estrategia', `<div class="panelbody">${graficoBarrasEficiencia(d)}<p class="v7-foot">Porcentaje del total que se vuelve a procesar en los ${CICLOS_ILUSTRATIVOS.length} ciclos.</p></div>`)}
      ${panel('Registros reprocesados por ciclo · reingesta incremental', `<div class="panelbody">${graficoLineaEficiencia(d)}<details class="v7-data"><summary>Ver datos de los ${CICLOS_ILUSTRATIVOS.length} ciclos</summary><p>${CICLOS_ILUSTRATIVOS.map((v, i) => `Ciclo ${i + 1}: ${v}`).join(' · ')}</p></details></div>`)}
    </div>` +
    panel('Indicadores', table(['Indicador', 'Valor', 'Cómo se calcula', 'Estado'], [
      ['Registros por ciclo', numero(REGISTROS_POR_CICLO), 'Tamaño del inventario simulado', badge('ILUSTRATIVO', 'amber')],
      ['Reprocesamiento completo', numero(d.completo), 'Ciclos × registros por ciclo', badge('ILUSTRATIVO', 'amber')],
      ['Reingesta incremental', numero(d.incremental), 'Suma de registros que cambiaron en cada ciclo', badge('ILUSTRATIVO', 'amber')],
      ['Cómputo evitado', `${numero(d.evitado)} %`, '1 − incremental ÷ completo', badge('ILUSTRATIVO', 'amber')],
      ['Costo de cómputo', '—', 'Requiere facturación real del proveedor cloud', badge('SIN MEDICIÓN')],
      ['Energía', '—', 'Requiere telemetría de la infraestructura', badge('SIN MEDICIÓN')]
    ], false));
}

/* ---------- Informes ---------- */

function vistaInformes() {
  const rutas = rutasModelo();
  const corte = puntoDeCorte();
  const fecha = new Date().toLocaleDateString('es-PE', { dateStyle: 'long' });
  const organizacion = cuentaActual?.organization || 'Andina Pay';
  return heading('Informes', 'Informe de exposición listo para imprimir o guardar en PDF.',
    `<button class="primary" onclick="print()">${ico('reports')} Imprimir o guardar PDF</button>`) +
    `<article class="v7-report">
      <header><img src="/marca_pacifics.png" alt="" width="40" height="40"><div><small>PACIFICS · Informe de exposición</small><h3>Andina Pay · escenario de demostración</h3><p>${esc(fecha)} · organización ${esc(organizacion)}${cuentaActual ? ` · generado por ${esc(cuentaActual.email)}` : ''}</p></div></header>
      <section><h4>1. Resumen</h4><p>${rutas.filter(r => r.activa).length} de ${rutas.length} rutas calculadas alcanzan el activo de datos <b>transactions-backup</b>. ${corte ? `Retirar la relación <b>${esc(activoPorId(corte.relacion[0]).name)} ${esc(corte.relacion[2])} ${esc(activoPorId(corte.relacion[1]).name)}</b> las interrumpiría todas.` : 'El punto de corte ya se retiró del modelo y la verificación está registrada.'}</p></section>
      <section><h4>2. Rutas de ataque</h4><ol>${rutas.map(r => `<li><b>${r.id} · ${esc(r.nombre)}</b> (${r.activa ? 'activa' : 'interrumpida'}): ${r.trail.map(id => esc(activoPorId(id).name)).join(' → ')}</li>`).join('')}</ol></section>
      <section><h4>3. Hallazgos</h4><table><thead><tr><th>ID</th><th>Hallazgo</th><th>Activo</th><th>Severidad</th><th>Prioridad por contexto</th></tr></thead><tbody>${findings.map(h => `<tr><td>${esc(h[0])}</td><td>${esc(h[1])}</td><td>${esc(h[2])}</td><td>${esc(h[3])}</td><td>${esc(prioritized(h))}</td></tr>`).join('')}</tbody></table></section>
      <section><h4>4. Remediación</h4><p>R-001 · Restringir el permiso de lectura de payment-read-role. Estado: <b>${state.verified ? 'verificada en el modelo' : state.approved ? 'aprobada, pendiente de verificar' : 'pendiente de revisión humana'}</b>.</p></section>
      <section><h4>5. Alcance y limitaciones</h4><p>Todos los datos de este informe son ficticios. Las rutas son hipótesis calculadas sobre relaciones de demostración y no constituyen una prueba de explotación ni una certificación de seguridad.</p></section>
    </article>`;
}

/* ---------- API, MCP y CLI ---------- */

const actividadAgente = [];
const clavesPrueba = [];
let claveRecienCreada = '';

function herramientasActivas() {
  return v3ReadLocal('pacifics-mcp-herramientas', { get_attack_paths: true, inspect_node_context: true, explain_choke_point: true, propose_remediation_ticket: false });
}

function alternarHerramienta(id, valor) {
  const activas = herramientasActivas();
  activas[id] = valor;
  v3WriteLocal('pacifics-mcp-herramientas', activas);
  notify(`${id} ${valor ? 'habilitada' : 'deshabilitada'} en la simulación`);
}

const COMANDOS = [
  ['pacifics rutas listar', 'get_attack_paths'],
  ['pacifics nodo inspeccionar A-05', 'inspect_node_context'],
  ['pacifics corte explicar', 'explain_choke_point'],
  ['pacifics ticket proponer R-001', 'propose_remediation_ticket'],
  ['GET /api/v1/scenario/assets', null],
  ['GET /api/v1/core/exposicion', null]
];

async function ejecutarComando(entrada) {
  const comando = entrada.trim().replace(/\s+/g, ' ');
  const salida = $('v7-terminal-salida');
  if (!comando || !salida) return;
  const conocido = COMANDOS.find(([c]) => c.toLowerCase() === comando.toLowerCase()) || (/^pacifics nodo inspeccionar A-0[1-7]$/i.test(comando) ? [comando, 'inspect_node_context'] : null);
  let resultado;
  if (!conocido) {
    resultado = { error: 'Comando no reconocido', comandos: COMANDOS.map(([c]) => c) };
  } else if (conocido[1] && !herramientasActivas()[conocido[1]]) {
    resultado = { error: `La herramienta ${conocido[1]} está deshabilitada en los permisos MCP.` };
  } else if (!conocido[1]) {
    const ruta = comando.split(' ')[1];
    if (!live) resultado = { error: 'Sin backend: la API solo responde con una sesión iniciada.' };
    else { try { resultado = await pedirJson(ruta); } catch (error) { resultado = { error: error.message }; } }
  } else {
    resultado = respuestaSimulada(conocido[1], comando);
  }
  actividadAgente.unshift({ comando, herramienta: conocido?.[1] || 'api', momento: new Date(), ok: !resultado.error });
  actividadAgente.splice(5);
  salida.textContent = `$ ${comando}\n${JSON.stringify(resultado, null, 2)}`;
  $('v7-actividad').innerHTML = listaActividadAgente();
}

function respuestaSimulada(herramienta, comando) {
  const simulado = { simulado: true, nota: 'Respuesta calculada en el navegador sobre el escenario ficticio.' };
  if (herramienta === 'get_attack_paths') return { ...simulado, rutas: rutasModelo().map(r => ({ id: r.id, nombre: r.nombre, activa: r.activa, saltos: r.trail.map(id => activoPorId(id).name) })) };
  if (herramienta === 'inspect_node_context') {
    const id = comando.split(' ').at(-1).toUpperCase(), activo = activoPorId(id);
    return { ...simulado, id, nombre: activo.name, tipo: activo.type, responsable: activo.owner, criticidad: activo.critical,
      relaciones: activeEdges().filter(([o, d]) => o === id || d === id).map(([o, d, v]) => `${activoPorId(o).name} ${v} ${activoPorId(d).name}`),
      hallazgos: findings.filter(h => h[2] === activo.name).map(h => `${h[0]} ${h[1]}`) };
  }
  if (herramienta === 'explain_choke_point') {
    const corte = puntoDeCorte();
    return corte ? { ...simulado, relacion: `${corte.origen.name} ${corte.relacion[2]} ${activoPorId(corte.relacion[1]).name}`, rutas_interrumpidas: corte.interrumpe, rutas_restantes: corte.restantes } : { ...simulado, relacion: null, detalle: 'No hay rutas activas.' };
  }
  return { ...simulado, estado: 'propuesta', requiere_aprobacion_humana: true, ticket: textoTicket().split('\n')[0] };
}

const listaActividadAgente = () => actividadAgente.length
  ? `<ul class="v7-list">${actividadAgente.map(a => `<li><div class="v7-list-row"><span><code>${esc(a.comando)}</code><small>${esc(a.herramienta)}</small></span>${badge(a.ok ? 'OK' : 'RECHAZADA', a.ok ? 'green' : 'amber')}<time>${a.momento.toLocaleTimeString('es-PE')}</time></div></li>`).join('')}</ul>`
  : '<p class="panelbody v7-empty">Ejecuta un comando en la terminal para ver la actividad.</p>';

function crearClavePrueba() {
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  claveRecienCreada = 'pk_test_' + [...bytes].map(b => b.toString(16).padStart(2, '0')).join('');
  clavesPrueba.unshift({ prefijo: claveRecienCreada.slice(0, 12), creada: new Date(), revocada: false });
  show('api');
}

function revocarClavePrueba(i) {
  clavesPrueba[i].revocada = true;
  claveRecienCreada = '';
  show('api');
}

function vistaApi() {
  const activas = herramientasActivas();
  const nueva = claveRecienCreada;
  claveRecienCreada = '';
  return heading('API, MCP y CLI', 'Acceso programático al modelo de exposición.') +
    `<div class="notice">La API web responde con tu sesión. La CLI y el servidor MCP aún no están publicados: sus respuestas aquí se calculan en el navegador.</div>
    <div class="v7-api-cards">
      <article class="v7-api-card"><header>${ico('api')}<div><h3>API REST</h3><small>v1 · sesión web</small></div>${badge(live ? 'DISPONIBLE' : 'SIN BACKEND', live ? 'green' : '')}</header><ul><li><code>GET /api/v1/scenario/assets</code></li><li><code>GET /api/v1/core/exposicion</code></li><li><code>GET /api/state</code></li><li><code>POST /api/action</code></li></ul></article>
      <article class="v7-api-card"><header>${ico('terminal')}<div><h3>PACIFICS CLI</h3><small>Vista previa</small></div>${badge('NO PUBLICADA')}</header><ul>${COMANDOS.slice(0, 4).map(([c]) => `<li><code>${c}</code></li>`).join('')}</ul></article>
      <article class="v7-api-card"><header>${ico('ai')}<div><h3>Servidor MCP</h3><small>Herramientas para agentes</small></div>${badge('EN DISEÑO')}</header><ul class="v7-toggles">${HERRAMIENTAS_MCP.map(([id, , alcance]) => `<li><label class="v7-switch"><input type="checkbox" role="switch" ${activas[id] ? 'checked' : ''} onchange="alternarHerramienta('${id}',this.checked)"><span><code>${id}</code><small>${alcance}</small></span></label></li>`).join('')}</ul></article>
    </div>
    <div class="v7-grid v7-grid-api">
      ${panel('Terminal', `<div class="v7-terminal"><form onsubmit="event.preventDefault();ejecutarComando(this.comando.value)"><label class="sr-only" for="v7-comando">Comando</label><span aria-hidden="true">$</span><input id="v7-comando" name="comando" list="v7-comandos" autocomplete="off" spellcheck="false" placeholder="pacifics rutas listar"><datalist id="v7-comandos">${COMANDOS.map(([c]) => `<option value="${c}">`).join('')}</datalist><button class="primary">Ejecutar</button></form><div class="v7-chips">${COMANDOS.map(([c]) => `<button type="button" onclick="$('v7-comando').value='${c}';ejecutarComando('${c}')">${c}</button>`).join('')}</div><pre id="v7-terminal-salida" aria-live="polite">Elige un comando para ver la respuesta en JSON.</pre></div>`)}
      <div class="v7-stack">
        ${panel('Claves de prueba', `<div class="panelbody"><p class="v7-foot">Simulación del ciclo de vida: estas claves no autentican nada todavía.</p>${nueva ? `<div class="v7-secret" role="status"><small>Se muestra una sola vez</small><code>${esc(nueva)}</code><button onclick="copiarTexto('${esc(nueva)}','Clave de prueba copiada')">Copiar</button></div>` : ''}<button onclick="crearClavePrueba()">${ico('key')} Crear clave de prueba</button>${clavesPrueba.length ? `<ul class="v7-list">${clavesPrueba.map((k, i) => `<li><div class="v7-list-row"><span><code>${esc(k.prefijo)}…</code><small>Creada ${k.creada.toLocaleTimeString('es-PE')}</small></span>${k.revocada ? badge('REVOCADA') : `<button onclick="revocarClavePrueba(${i})">Revocar</button>`}</div></li>`).join('')}</ul>` : ''}</div>`)}
        ${panel('Actividad del agente · últimas 5 consultas', `<div id="v7-actividad">${listaActividadAgente()}</div>`)}
      </div>
    </div>`;
}

/* ---------- Auditoría ---------- */

const ETIQUETAS_EVENTO = {
  DEMO_INITIALIZED: 'Escenario cargado', IMPORT_DEMO: 'Muestra importada', APPROVAL: 'Propuesta aprobada', VERIFY: 'Remediación verificada',
  HITL_APPROVED: 'Propuesta aprobada', HITL_REJECTED: 'Propuesta rechazada', HITL_EVIDENCE_REQUESTED: 'Evidencia solicitada',
  HITL_EVIDENCE_REVISED: 'Evidencia actualizada', HITL_REOPENED: 'Decisión reabierta', HITL_VERIFIED: 'Remediación verificada',
  LOGIN: 'Inicio de sesión', SECOND_FACTOR_LOCKED: 'Segundo factor bloqueado', SESSION_LOCKED: 'Sesión cerrada por intentos', RECOVERY_CODE_USED: 'Código de recuperación usado',
  PASSWORD_CHANGED: 'Contraseña cambiada', TWO_FACTOR_ENABLED: 'Segundo factor activado', TWO_FACTOR_DISABLED: 'Segundo factor desactivado',
  RECOVERY_CODES_REGENERATED: 'Códigos de recuperación renovados', SESSIONS_CLOSED: 'Sesiones cerradas', USER_CREATED: 'Usuario invitado',
  USER_ROLE_CHANGED: 'Rol cambiado', USER_ENABLED: 'Usuario activado', USER_DISABLED: 'Usuario desactivado',
  USER_PASSWORD_RESET: 'Contraseña restablecida', USER_TWO_FACTOR_RESET: 'Segundo factor retirado'
};
const etiquetaEvento = evento => ETIQUETAS_EVENTO[evento] || evento;
const CATEGORIAS = [['todas', 'Todas'], ['decisiones', 'Decisiones'], ['ingesta', 'Ingesta'], ['accesos', 'Accesos y cuentas'], ['escenario', 'Escenario']];
let categoriaAuditoria = 'todas';

function categoriaDe(evento) {
  if (/^HITL|APPROVAL|VERIFY/.test(evento)) return 'decisiones';
  if (evento.startsWith('IMPORT')) return 'ingesta';
  if (evento === 'DEMO_INITIALIZED') return 'escenario';
  return 'accesos';
}

function vistaAuditoria() {
  const puedeRestablecer = !sessionRequired || allowedActions.includes('reset');
  const eventos = [
    ...state.logs.map(l => ({ ...l, actor: l.actor || '' })),
    ...registroSeguridad
  ].map(e => ({ ...e, categoria: categoriaDe(e.event) }))
    .filter(e => categoriaAuditoria === 'todas' || e.categoria === categoriaAuditoria)
    .sort((a, b) => String(b.time).localeCompare(String(a.time)));
  const nombreCategoria = Object.fromEntries(CATEGORIAS);
  return heading('Auditoría', 'Trazabilidad de decisiones, importaciones, accesos y cambios de cuenta.',
    puedeRestablecer ? `<button onclick="if(confirm('¿Restablecer los datos del escenario de demostración? El registro de accesos se conserva.'))action('reset')">Restablecer demo</button>` : '') +
    `<div class="v7-toolbar"><label for="v7-categoria">Categoría</label><select id="v7-categoria" onchange="categoriaAuditoria=this.value;show('audit')">${CATEGORIAS.map(([id, t]) => `<option value="${id}" ${id === categoriaAuditoria ? 'selected' : ''}>${t}</option>`).join('')}</select>${!cuentaActual || cuentaActual.role === 'admin' ? '' : '<small>Solo ves tus propios accesos; los administradores ven toda la organización.</small>'}</div>` +
    panel('Eventos', table(['Fecha', 'Categoría', 'Evento', 'Actor', 'Detalle'], eventos.map(e => [
      `<time datetime="${esc(e.time)}">${esc(fechaLegible(e.time))}</time>`, esc(nombreCategoria[e.categoria]), esc(etiquetaEvento(e.event)), esc(e.actor || '—'), esc(e.detail)
    ])));
}
