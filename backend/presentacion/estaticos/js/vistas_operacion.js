// Centro de mando, rutas de ataque e identidades. Todo se calcula sobre el escenario ficticio Andina Pay.

const ICONO_POR_TIPO = { 'Exposición': 'globe', API: 'api', 'Aplicación': 'assets', Identidad: 'identities', Rol: 'key', Datos: 'data' };
let rutaSeleccionada = 'AP-001';

const activoPorId = id => assets.find(activo => activo.id === id) || { id, name: id, type: '', owner: '', critical: '', source: '' };
const claveRelacion = (origen, destino) => origen + '>' + destino;

// Rutas del modelo inicial, con su estado actual (activa o interrumpida).
function rutasModelo() {
  const vigentes = new Set(activeEdges().map(([origen, destino]) => claveRelacion(origen, destino)));
  return v3CountPaths(edges).map((trail, i) => ({
    id: `AP-00${i + 1}`,
    trail,
    nombre: trail.includes('A-03') ? 'Aplicación de pagos' : 'Identidad directa',
    relaciones: trail.slice(1).map((destino, j) => edges.find(([o, d]) => o === trail[j] && d === destino)),
    activa: trail.slice(1).every((destino, j) => vigentes.has(claveRelacion(trail[j], destino)))
  }));
}

// Relación presente en todas las rutas activas más cercana al dato crítico.
function puntoDeCorte() {
  const activas = rutasModelo().filter(ruta => ruta.activa);
  if (!activas.length) return null;
  const comunes = activas[0].relaciones.filter(rel => activas.every(ruta => ruta.relaciones.includes(rel)));
  const relacion = comunes.at(-1);
  if (!relacion) return null;
  const restantes = v3CountPaths(activeEdges().filter(rel => rel !== relacion)).length;
  return { relacion, origen: activoPorId(relacion[0]), interrumpe: activas.length, restantes };
}

function cadenaIconos(ruta, compacta = false) {
  const corte = puntoDeCorte()?.relacion;
  return `<ol class="v7-chain ${compacta ? 'is-compact' : ''}">${ruta.trail.map((id, i) => {
    const activo = activoPorId(id);
    const relacion = ruta.relaciones[i - 1];
    const enlace = i ? `<li class="v7-chain-link ${relacion === corte ? 'is-cut' : ''}" aria-hidden="true"><span>${esc(relacion[2])}</span></li>` : '';
    return `${enlace}<li class="v7-chain-node" title="${esc(activo.name)} · ${esc(activo.type)}">${ico(ICONO_POR_TIPO[activo.type] || 'assets')}<span>${esc(activo.name)}</span></li>`;
  }).join('')}</ol>`;
}

function hallazgosDeRuta(ruta) {
  const nombres = new Set(ruta.trail.map(id => activoPorId(id).name));
  return findings.filter(hallazgo => nombres.has(hallazgo[2]));
}

// Comparación visual de la demo. El cambio no se guarda en el escenario.
function compararLectura(boton) {
  const mapa = boton.closest('.mapa-lectura');
  const simular = boton.dataset.modo === 'retirada';
  mapa.classList.toggle('sin-lectura', simular);
  for (const opcion of mapa.querySelectorAll('[data-modo]')) {
    opcion.setAttribute('aria-pressed', String(opcion === boton));
  }
  mapa.querySelector('output').textContent = simular ? mapa.dataset.proyeccion : mapa.dataset.actual;
}

function mapaLectura(rutas, corte) {
  const actual = corte
    ? `${corte.interrumpe} rutas activas comparten este permiso de lectura.`
    : 'La verificación del modelo confirma la retirada del permiso.';
  const proyeccion = corte
    ? `Simulación · Quedarían ${corte.restantes} rutas activas. El escenario sigue intacto.`
    : '';
  const rol = activoPorId('A-05');
  const destino = activoPorId('A-06');
  return `<section class="mapa-lectura ${corte ? '' : 'sin-lectura'}" aria-label="Acceso a la copia de transacciones"
      data-actual="${esc(actual)}" data-proyeccion="${esc(proyeccion)}">
    <header>
      <h3>Acceso a la copia de transacciones</h3>
      ${corte ? `<div role="group" aria-label="Comparar acceso">
        <button type="button" data-modo="actual" aria-pressed="true" onclick="compararLectura(this)">Actual</button>
        <button type="button" data-modo="retirada" aria-pressed="false" onclick="compararLectura(this)">Sin lectura</button>
      </div>` : badge('Verificado en la demo', 'green')}
    </header>
    <div class="lectura-plano">
      <div class="lectura-rutas">${rutas.map(r => `<button type="button" onclick="rutaSeleccionada='${r.id}';show('paths')">
        ${ico(r.trail.includes('A-03') ? 'assets' : 'identities')}
        <span><b>${esc(r.nombre)}</b><small>${r.id} · ${r.relaciones.length} relaciones</small></span>
        <span aria-hidden="true">›</span></button>`).join('')}</div>
      <svg class="lectura-union" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 25 C44 25 60 50 100 50 M0 75 C44 75 60 50 100 50"/>
        <path class="pulso-ruta" pathLength="200" d="M0 25 C44 25 60 50 100 50 M0 75 C44 75 60 50 100 50"/>
      </svg>
      <div class="lectura-nodo rol"><span>${ico('key')}</span><b>${esc(rol.name)}</b><small>Rol compartido</small></div>
      <div class="lectura-enlace"><span class="con-permiso">Lectura</span><span class="sin-permiso">${corte ? 'Sin lectura' : 'Retirado'}</span></div>
      <div class="lectura-nodo destino"><span>${ico('data')}</span><b>${esc(destino.name)}</b><small>Datos críticos</small></div>
    </div>
    <footer>
      <output aria-live="polite">${esc(actual)}</output>
      <div class="v7-actions"><button onclick="show('graph')">${ico('graph')} Ver grafo</button>
        ${corte ? `<button class="primary" onclick="show('simulation')">Simular impacto</button>`
          : `<button class="primary" onclick="show('verification')">Ver verificación</button>`}
      </div>
    </footer>
  </section>`;
}

function centroDeMando() {
  const rutas = rutasModelo();
  const activas = rutas.filter(ruta => ruta.activa);
  const corte = puntoDeCorte();
  const criticos = findings.filter(h => prioritized(h) === 'Crítica').length;
  const activosCriticos = assets.filter(a => a.critical === 'Crítica').length;
  const enRuta = new Set(activas.flatMap(r => r.trail).map(id => activoPorId(id).name));
  const embudo = [
    ['Detectados por las fuentes', findings.length],
    ['Con contexto en el grafo', findings.filter(h => assets.some(a => a.name === h[2])).length],
    ['Sobre una ruta activa', findings.filter(h => enRuta.has(h[2])).length],
    ['Críticos por contexto', criticos]
  ];
  const maximo = Math.max(1, ...embudo.map(([, n]) => n));
  const decision = v3DecisionState();
  const estadoPlan = state.verified ? ['Verificada en la demo', 'green'] : state.approved ? ['Aprobada · falta verificar', ''] : decision.status === 'awaiting_evidence' ? ['Evidencia solicitada', 'amber'] : ['Pendiente de revisión', 'amber'];
  const inicial = rutas[0];

  return heading('Centro de mando', 'Andina Pay · Escenario ficticio con rutas de acceso simuladas.',
    `<div class="v7-actions"><button onclick="show('cloud')">${ico('cloud')} Resumen cloud</button><button onclick="abrirGuia()">${ico('future')} Guía de la consola</button></div>`) +
    mapaLectura(rutas, corte) +
    kpis([
      ['Rutas activas', activas.length, 'hacia datos críticos', activas.length ? 'is-danger' : 'is-ok'],
      ['Hallazgos críticos', criticos, 'por prioridad contextual'],
      ['Activos críticos', activosCriticos, 'en el inventario'],
      ['Rutas interrumpidas', rutas.length - activas.length, 'verificadas en el modelo', rutas.length - activas.length ? 'is-ok' : '']
    ]) +
    `<div class="v7-grid v7-grid-command">
      ${panel('Hallazgos de la ruta inicial', `<ul class="v7-list">${hallazgosDeRuta(inicial).map(h => `<li><button class="v7-row-button" onclick="v3OpenFindingDetail('${h[0]}')"><span>${sev(prioritized(h))}</span><span><b>${esc(h[0])} · ${esc(h[1])}</b><small>${esc(h[2])} · ${esc(h[5])}</small></span></button></li>`).join('')}</ul>`, `<small>${inicial.id} · ${esc(inicial.nombre)}</small>`)}
      <div class="v7-stack">
        ${panel('Priorización de hallazgos', `<div class="panelbody"><ol class="v7-funnel" aria-label="De hallazgos detectados a críticos por contexto">${embudo.map(([label, n]) => `<li title="${esc(label)}: ${n}"><span>${label}</span><span class="v7-funnel-bar"><i style="width:${(n / maximo) * 100}%"></i></span><b>${n}</b></li>`).join('')}</ol><p class="v7-foot">Cada paso filtra lo que no tiene contexto de ataque.</p></div>`)}
      ${panel('Remediación R-001', `<div class="panelbody"><p><b>Restringir el permiso de lectura de payment-read-role</b></p><ol class="v7-steps">
        <li class="${['approved', 'rejected'].includes(decision.status) || state.approved ? 'is-done' : 'is-current'}"><b>Revisión humana</b><small>DEC-0042 · ${state.approved ? 'aprobada' : 'pendiente'}</small></li>
        <li class="${state.verified ? 'is-done' : state.approved ? 'is-current' : ''}"><b>Cambio en el modelo</b><small>Retirar A-05 · lee · A-06</small></li>
        <li class="${state.verified ? 'is-done' : ''}"><b>Verificación</b><small>${state.verified ? 'Rutas recalculadas' : 'Recalcular rutas'}</small></li>
      </ol><button class="primary" onclick="show('remediation')">${ico('remediation')} Abrir remediación</button></div>`, badge(estadoPlan[0], estadoPlan[1]))}
      </div>
    </div>`;
}

function vistaRutas() {
  const rutas = rutasModelo();
  const ruta = rutas.find(r => r.id === rutaSeleccionada) || rutas[0];
  const corte = puntoDeCorte();
  const vigentes = new Set(activeEdges());
  return heading('Rutas de ataque', 'Cadenas de relaciones que conectan Internet con datos críticos.',
    `<button class="primary" onclick="show('remediation')">${ico('remediation')} Revisar remediación</button>`) +
    `<div class="notice">${state.verified ? 'En el modelo ficticio ninguna ruta alcanza el destino. Esto no demuestra que un sistema real sea seguro.' : 'Cada ruta es una hipótesis calculada a partir de relaciones ficticias, no una prueba de explotación.'}</div>
    <div class="v7-paths">
      <nav class="v7-path-list" aria-label="Rutas calculadas">${rutas.map(r => `<button type="button" aria-pressed="${r.id === ruta.id}" onclick="rutaSeleccionada='${r.id}';show('paths')"><span><b>${r.id} · ${esc(r.nombre)}</b><small>${r.relaciones.length} relaciones</small></span>${badge(r.activa ? 'ACTIVA' : 'INTERRUMPIDA', r.activa ? 'red' : 'green')}</button>`).join('')}</nav>
      <div class="v7-stack">
        ${panel(`${ruta.id} · ${esc(ruta.nombre)}`, `<div class="panelbody">${cadenaIconos(ruta)}${corte && ruta.relaciones.includes(corte.relacion) ? `<p class="v7-cut-note">${ico('key')} El punto de corte <b>${esc(activoPorId(corte.relacion[0]).name)} → ${esc(activoPorId(corte.relacion[1]).name)}</b> está en esta ruta y en las demás rutas activas.</p>` : ''}</div>`, badge(ruta.activa ? 'IMPACTO CRÍTICO' : 'INTERRUMPIDA', ruta.activa ? 'red' : 'green'))}
        ${panel('Evidencia por relación', table(['Paso', 'Relación', 'Fuente', 'Estado'], ruta.relaciones.map((rel, i) => [
          String(i + 1),
          `<b>${esc(activoPorId(rel[0]).name)}</b> <span class="muted">${esc(rel[2])}</span> <b>${esc(activoPorId(rel[1]).name)}</b>`,
          esc(rel[3]),
          vigentes.has(rel) ? badge(rel === corte?.relacion ? 'PUNTO DE CORTE' : 'ACTIVA', rel === corte?.relacion ? 'amber' : '') : badge('RETIRADA', 'green')
        ]), false))}
        ${panel('Remediación R-001', `<div class="panelbody v7-inline"><p>Retirar la lectura de <b>payment-read-role</b> sobre <b>transactions-backup</b> ${state.verified ? 'ya interrumpió esta ruta en el modelo.' : 'interrumpe esta ruta y las demás que comparten el punto de corte.'}</p><button onclick="show('decisions')">${ico('decisions')} Ver decisión</button></div>`)}
      </div>
    </div>`;
}

function vistaIdentidades() {
  const identidades = assets.filter(activo => ['Identidad', 'Rol'].includes(activo.type));
  const vigentes = activeEdges();
  const enRuta = new Set(paths().flat());
  const relacionesDe = id => vigentes.filter(([o, d]) => o === id || d === id)
    .map(([o, d, verbo]) => o === id ? `${verbo} → ${activoPorId(d).name}` : `${activoPorId(o).name} ${verbo} →`);
  const filas = identidades.map(activo => [
    esc(activo.id),
    `<button class="v7-link" onclick="openNodeInGraph('${activo.id}')">${esc(activo.name)}</button>`,
    esc(activo.type), esc(activo.owner), sev(activo.critical),
    esc(relacionesDe(activo.id).join(' · ') || 'Sin relaciones activas'),
    enRuta.has(activo.id) ? badge('EN RUTA', 'red') : badge('FUERA DE RUTA', 'green'),
    esc(activo.source)
  ]);
  return heading('Identidades y permisos', 'Quién puede asumir qué en Andina Pay y qué datos alcanza cada permiso.') +
    '<div class="notice">Escenario ficticio. Las identidades, los permisos y sus relaciones son datos de demostración.</div>' +
    kpis([
      ['Identidades', identidades.filter(a => a.type === 'Identidad').length],
      ['Roles', identidades.filter(a => a.type === 'Rol').length],
      ['Relaciones de permiso', vigentes.filter(([o, d]) => identidades.some(a => a.id === o || a.id === d)).length, 'en las fuentes de demostración'],
      ['En rutas activas', identidades.filter(a => enRuta.has(a.id)).length, '', identidades.some(a => enRuta.has(a.id)) ? 'is-danger' : 'is-ok']
    ]) +
    panel('Identidades y relaciones del modelo', table(['ID', 'Nombre', 'Tipo', 'Responsable', 'Criticidad', 'Relaciones', 'Exposición', 'Fuente'], filas));
}

function openNodeInGraph(id) {
  show('graph');
  setTimeout(() => selectNode(id), 60);
}

function abrirGuia() {
  const ayuda = $('v6-help');
  if (ayuda) ayuda.hidden = false;
}
