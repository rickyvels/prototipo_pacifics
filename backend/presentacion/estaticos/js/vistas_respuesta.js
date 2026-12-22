// Remediación (plan, decisión, simulación, verificación) y conectores.

const PESTANAS_REMEDIACION = [
  ['remediation', 'AP-001 · Plan R-001'], ['decisions', 'Decisión'], ['simulation', 'Simulación'], ['verification', 'Verificación']
];
const pestanasRemediacion = activa => pestanas(PESTANAS_REMEDIACION, activa, 'Etapas de la remediación');

function textoTicket() {
  const rutas = rutasModelo().filter(r => r.activa);
  return [
    'R-001 · Restringir el permiso de lectura de payment-read-role',
    '',
    'Contexto (escenario ficticio Andina Pay):',
    `- ${rutas.length} ${rutas.length === 1 ? 'ruta activa alcanza' : 'rutas activas alcanzan'} transactions-backup desde Internet.`,
    ...rutas.map(r => `  · ${r.id} ${r.nombre}: ${r.trail.map(id => activoPorId(id).name).join(' → ')}`),
    '',
    'Cambio propuesto:',
    '- Retirar la relación «payment-read-role lee transactions-backup».',
    '- Responsable: IAM.',
    '',
    'Criterio de verificación:',
    '- Tras reingerir la fuente IAM, ninguna ruta debe alcanzar transactions-backup.',
    '',
    'Generado por la consola Pacifics. Datos ficticios de demostración.'
  ].join('\n');
}

function vistaPlanRemediacion() {
  const rutas = rutasModelo();
  const decision = v3DecisionState();
  const corte = puntoDeCorte();
  return pestanasRemediacion('remediation') +
    heading('Remediación y verificación', 'Del punto de corte a un cambio revisado y comprobado.',
      `<button onclick="copiarTexto(textoTicket(),'Ticket copiado. Pégalo en tu gestor de incidencias.')">${ico('integrations')} Copiar para corregir</button>`) +
    `<div class="v7-grid v7-grid-plan">
      ${panel('Plan R-001 · Restringir el permiso de lectura', `<div class="panelbody">
        <dl class="v7-facts">
          <div><dt>Problema</dt><dd>payment-read-role puede leer transactions-backup, el activo de datos más crítico.</dd></div>
          <div><dt>Cambio propuesto</dt><dd>Retirar la relación de lectura. El resto de permisos del rol se mantiene.</dd></div>
          <div><dt>Responsable</dt><dd>IAM</dd></div>
          <div><dt>Efecto calculado</dt><dd>${corte ? `Interrumpe ${corte.interrumpe} de ${corte.interrumpe} rutas activas; quedarían ${corte.restantes}.` : 'Las rutas ya están interrumpidas en el modelo.'}</dd></div>
        </dl>
        <ol class="v7-steps">
          <li class="${decision.status === 'approved' || state.approved ? 'is-done' : 'is-current'}"><b>1 · Decisión humana</b><small>DEC-0042 · ${state.approved ? 'aprobada' : decision.status === 'awaiting_evidence' ? 'evidencia solicitada' : decision.status === 'rejected' ? 'rechazada' : 'pendiente'}</small><button onclick="show('decisions')">Abrir</button></li>
          <li><b>2 · Simulación</b><small>Opcional: compara el antes y el después sin tocar nada</small><button onclick="show('simulation')">Abrir</button></li>
          <li class="${state.verified ? 'is-done' : state.approved ? 'is-current' : ''}"><b>3 · Verificación</b><small>${state.verified ? 'Rutas recalculadas en el modelo' : 'Aplicar en la demo y recalcular rutas'}</small><button onclick="show('verification')">Abrir</button></li>
        </ol></div>`, badge(state.verified ? 'VERIFICADA' : state.approved ? 'APROBADA' : 'EN REVISIÓN', state.verified ? 'green' : state.approved ? '' : 'amber'))}
      ${panel('Rutas afectadas', `<ul class="v7-list">${rutas.map(r => `<li><div class="v7-list-row"><span><b>${r.id} · ${esc(r.nombre)}</b><small>${r.relaciones.length} relaciones</small></span>${badge(r.activa ? 'ACTIVA' : 'INTERRUMPIDA', r.activa ? 'red' : 'green')}</div></li>`).join('')}</ul><div class="panelbody v7-foot">El ticket copiado incluye el contexto, el cambio y el criterio de verificación.</div>`)}
    </div>`;
}

function vistaDecision() { return pestanasRemediacion('decisions') + decisionCenterView(); }
function vistaSimulacion() { return pestanasRemediacion('simulation') + simulationLabView(); }

function vistaVerificacion() {
  const permitido = v3CanExecuteDecision();
  const hecho = state.verified;
  const rutas = rutasModelo();
  const activas = rutas.filter(r => r.activa).length;
  const pasos = [
    ['01', 'Ticket Jira', 'Sin integración con Jira: copia el ticket desde el plan.', state.approved ? 'Listo para copiar' : 'Esperando aprobación', state.approved],
    ['02', 'Cambio Terraform', 'Sin repositorio vinculado: el cambio se aplica en el modelo de la demo.', hecho ? 'Aplicado en la demo' : 'Pendiente', hecho],
    ['03', 'Reingesta incremental', 'Simulada: la demo retira la relación del modelo sin volver a leer ninguna fuente.', hecho ? 'Relación retirada' : 'Pendiente', hecho],
    ['04', 'Verificación', 'Las rutas se recalculan sobre el modelo actualizado.', hecho ? `${activas} rutas activas` : 'Pendiente', hecho]
  ];
  const historial = state.logs.filter(l => /HITL|APPROV|VERIF/.test(l.event)).slice(0, 6);
  return pestanasRemediacion('verification') +
    heading('Verificación de remediación', 'Una decisión aprobada y un resultado comprobado son pasos distintos.',
      `<button class="primary" onclick="action('verify')" ${!permitido || hecho ? 'disabled' : ''}>${ico('remediation')} Verificar en la demo</button>`) +
    kpis([
      ['Rutas iniciales', rutas.length],
      ['Rutas activas', activas, '', activas ? 'is-danger' : 'is-ok'],
      ['Relaciones retiradas', edges.length - activeEdges().length],
      ['Hallazgos críticos', findings.filter(f => prioritized(f) === 'Crítica').length]
    ]) +
    `<p class="v7-foot">${hecho ? 'El resultado ya está registrado en la auditoría.' : permitido ? 'La propuesta vigente cuenta con aprobación humana.' : 'Completa la revisión en la pestaña Decisión antes de verificar.'}</p>
    <div class="v7-grid v7-grid-verify">
      ${panel('Pasos de la verificación', `<ol class="v7-pipeline">${pasos.map(([n, titulo, detalle, estado, listo]) => `<li class="${listo ? 'is-done' : ''}"><span class="v7-pipeline-n">${n}</span><div><b>${titulo}</b><small>${detalle}</small></div>${badge(estado, listo ? 'green' : '')}</li>`).join('')}</ol>
        <div class="panelbody v7-validators"><div><b>Red Team</b><span>Sin informe externo validado</span></div><div><b>Blue Team</b><span>Sin telemetría vinculada</span></div></div>`)}
      ${panel('Impacto en las rutas', table(['Ruta', 'Antes', 'Ahora'], rutas.map(r => [`${r.id} · ${esc(r.nombre)}`, badge('ACTIVA', 'red'), r.activa ? badge('ACTIVA', 'red') : badge('INTERRUMPIDA', 'green')]), false))}
      ${panel('Historial', historial.length ? `<ul class="v7-list">${historial.map(l => `<li><div class="v7-list-row"><span><b>${esc(etiquetaEvento(l.event))}</b><small>${esc(l.detail)}</small></span><time>${esc(fechaLegible(l.time))}</time></div></li>`).join('')}</ul>` : '<p class="panelbody v7-empty">Todavía no hay decisiones ni verificaciones registradas.</p>', `<button class="v7-link" onclick="show('audit')">Abrir auditoría</button>`)}
    </div>`;
}

const CONECTORES = [
  { nombre: 'AWS Cloud', fuente: 'AWS', datos: 'Inventario, IAM y configuración' },
  { nombre: 'Tenable VM', fuente: 'Tenable', datos: 'Vulnerabilidades de hosts y aplicaciones' },
  { nombre: 'Red Team (informes)', fuente: 'Red Team', datos: 'Hallazgos estructurados de ejercicios ofensivos' },
  { nombre: 'SIEM / EDR', fuente: 'SIEM / EDR', datos: 'Eventos y detecciones' },
  { nombre: 'Qualys VMDR', fuente: null, datos: 'Vulnerabilidades y cumplimiento' },
  { nombre: 'Okta', fuente: null, datos: 'Identidades, grupos y MFA' }
];
let filtroConectores = 'todas';

function vistaConectores() {
  const puedeImportar = !sessionRequired || allowedActions.includes('import');
  const visibles = CONECTORES.filter(c => filtroConectores === 'todas' || (filtroConectores === 'registradas') === Boolean(c.fuente));
  const ingestas = state.logs.filter(l => l.event.startsWith('IMPORT'));
  const filtro = (id, texto, n) => `<button type="button" role="tab" aria-selected="${filtroConectores === id}" onclick="filtroConectores='${id}';show('integrations')">${texto} <span class="v7-count">${n}</span></button>`;
  return heading('Conectores', 'Fuentes que alimentan el modelo de exposición.') +
    `<div class="notice">Ninguna fuente real está conectada en esta consola. Las cuatro registradas cargan muestras ficticias locales; las demás necesitan credenciales del cliente.</div>
    <div class="v7-tabs" role="tablist" aria-label="Filtrar conectores">${filtro('todas', 'Todas', CONECTORES.length)}${filtro('registradas', 'Registradas', CONECTORES.filter(c => c.fuente).length)}${filtro('pendientes', 'Por registrar', CONECTORES.filter(c => !c.fuente).length)}</div>
    <div class="v7-connectors">${visibles.map(c => {
      const importada = c.fuente && state.imports.includes(c.fuente);
      return `<article class="v7-connector"><header><span class="glyph">${ico(c.fuente ? 'integrations' : 'future')}</span><div><h3>${esc(c.nombre)}</h3><small>${esc(c.datos)}</small></div></header>
        <p>${c.fuente ? badge(importada ? 'MUESTRA IMPORTADA' : 'MUESTRA LOCAL', importada ? 'green' : '') : badge('SIN CONFIGURAR')}</p>
        ${c.fuente ? `<button ${importada || !puedeImportar ? 'disabled' : ''} onclick="action('import',${esc(JSON.stringify(c.fuente))})">${importada ? 'Importada' : 'Importar muestra'}</button>` : '<button disabled title="Requiere credenciales del cliente">Requiere credenciales</button>'}
      </article>`;
    }).join('')}</div>
    <div class="v7-grid v7-grid-2">
      ${panel('Historial de ingesta', ingestas.length ? `<ul class="v7-list">${ingestas.slice(0, 8).map(l => `<li><div class="v7-list-row"><span><b>${esc(l.detail)}</b><small>Importación simulada</small></span><time>${esc(fechaLegible(l.time))}</time></div></li>`).join('')}</ul>` : '<p class="panelbody v7-empty">Aún no se importó ninguna muestra.</p>', badge('ÚLTIMAS IMPORTACIONES SIMULADAS'))}
      ${panel('Acceso programático', `<div class="panelbody"><p>La API web ya funciona con tu sesión. La CLI y el servidor MCP están en diseño; revisa sus permisos antes de publicarlos.</p><button onclick="show('api')">${ico('api')} Ver API, MCP y CLI</button></div>`)}
    </div>`;
}
