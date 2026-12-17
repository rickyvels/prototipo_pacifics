// Menús de cada espacio de trabajo: [grupo, [[vista, icono, nombre], ...]].
const navDemo = [
  ['Operación', [['command', 'command', 'Centro de mando'], ['overview', 'overview', 'Centro SOC']]],
  ['Investigación', [
    ['graph', 'graph', 'Grafo de contexto'], ['paths', 'paths', 'Rutas de ataque'], ['findings', 'findings', 'Vulnerabilidades'],
    ['assets', 'assets', 'Inventario de activos'], ['identities', 'identities', 'Identidades y permisos'], ['cloud', 'cloud', 'Seguridad cloud']
  ]],
  ['Respuesta', [['remediation', 'remediation', 'Remediación y verificación'], ['integrations', 'integrations', 'Conectores']]],
  ['Gobernanza', [
    ['ai', 'ai', 'Gobernanza de IA'], ['efficiency', 'efficiency', 'Eficiencia operativa'], ['reports', 'reports', 'Informes'],
    ['api', 'api', 'API, MCP y CLI'], ['audit', 'audit', 'Auditoría']
  ]]
];

const navCore = [
  ['Core · Revisión', [
    ['core-priorities', 'command', 'Prioridades'], ['core-exposure', 'globe', 'Exposición pública'], ['core-assets', 'assets', 'Inventario de activos'],
    ['core-agents', 'ai', 'Agentes'], ['core-vulns', 'findings', 'Vulnerabilidades'], ['core-identities', 'identities', 'Identidades'], ['core-p1', 'decisions', 'Revisión P1']
  ]]
];

// Vistas sin botón propio en el menú: [grupo, nombre, botón del menú que se marca].
const vistasSecundarias = {
  decisions: ['Respuesta', 'Remediación y verificación', 'remediation'],
  simulation: ['Respuesta', 'Remediación y verificación', 'remediation'],
  verification: ['Respuesta', 'Remediación y verificación', 'remediation'],
  settings: ['Cuenta', 'Configuración', 'settings'],
  security: ['Cuenta', 'Mi seguridad', 'settings'],
  users: ['Cuenta', 'Usuarios y accesos', 'settings']
};

let nav = navDemo;
let workspace = 'demo';

function toggleMobileMenu() {
  const isOpen = $('sidebar').classList.toggle('open');
  $('mobile-menu').setAttribute('aria-expanded', String(isOpen));
}

function toggleSidebar() {
  const collapsed = $('app').classList.toggle('nav-collapsed');
  const button = $('collapse-nav');
  button.setAttribute('aria-expanded', String(!collapsed));
  button.setAttribute('aria-label', collapsed ? 'Expandir menú' : 'Contraer menú');
  button.textContent = collapsed ? '»' : '«';
  v3WriteLocal('pacifics-nav-collapsed', collapsed);
}

function renderNav() {
  $('sidenav').innerHTML = nav.map(([group, items]) => `<div class="navlabel">${group}</div>${items.map(([id, icon, label]) =>
    `<button id="n-${id}" class="sidebtn" type="button" title="${label}" onclick="show('${id}')"><span>${ico(icon)}</span><span class="v3-nav-name">${label}</span></button>`).join('')}`).join('');
}

function switchWorkspace(value) {
  workspace = value === 'core' ? 'core' : 'demo';
  nav = workspace === 'core' ? navCore : navDemo;
  $('app').dataset.workspace = workspace;
  $('workspace-select').value = workspace;
  renderNav();
  show(workspace === 'core' ? 'core-priorities' : 'command');
  $('sidebar').scrollTop = 0;
}

function setupConsole() {
  Object.assign(iconPaths, {
    decisions: '<path d="M12 3 4 6v6c0 5 3 8 8 10 5-2 8-5 8-10V6l-8-3Z"/><path d="m8 12 3 3 5-6"/>',
    simulation: '<circle cx="5" cy="6" r="2"/><circle cx="5" cy="18" r="2"/><circle cx="19" cy="12" r="2"/><path d="M7 6h4a3 3 0 0 1 3 3v0a3 3 0 0 0 3 3M7 18h4a3 3 0 0 0 3-3v0a3 3 0 0 1 3-3"/>',
    command: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M12 3v3m0 12v3M3 12h3m12 0h3"/>',
    ai: '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M10 10h4v4h-4zM9 3v3m6-3v3M9 18v3m6-3v3M3 9h3m-3 6h3m12-6h3m-3 6h3"/>',
    efficiency: '<path d="M3 20h18M6 16v-4m5 4V8m5 8v-6m4-6-5 4-4-3-6 5"/>',
    reports: '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6m-6 4h6"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M4.9 4.9l2.1 2.1m10 10 2.1 2.1M2 12h3m14 0h3M4.9 19.1 7 17m10-10 2.1-2.1"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    terminal: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="m7 9 3 3-3 3m5 0h5"/>'
  });
  renderNav();
  $('settings-icon').innerHTML = ico('settings');
  $('search-label').innerHTML = ico('search') + '<span class="search-copy">Buscar en la consola…</span>';
  $('global-search').setAttribute('aria-label', 'Buscar activos, hallazgos, vistas y comandos');
  $('search-layer').querySelector('.search-box')?.setAttribute('aria-modal', 'true');
  $('app').dataset.theme = 'soc';
  if (v3ReadLocal('pacifics-nav-collapsed', false)) toggleSidebar();
  document.querySelector('.account-menu [data-view="security"]')?.addEventListener('click', event => {
    event.target.closest('details').open = false;
    show('security');
  });
}

function redrawNav() {
  const marcado = vistasSecundarias[page]?.[2] || page;
  for (const [id] of nav.flatMap(group => group[1]).concat([['settings']])) {
    const button = $('n-' + id);
    if (!button) continue;
    button.querySelector('.count')?.remove();
    if (id === 'paths' && paths().length) button.insertAdjacentHTML('beforeend', `<span class="count">${paths().length}</span>`);
    button.classList.toggle('active', id === marcado);
    if (id === marcado) button.setAttribute('aria-current', 'page'); else button.removeAttribute('aria-current');
  }
}

function openApp(initialView) {
  $('landing').style.display = 'none';
  $('app').style.display = 'grid';
  show(initialView);
}

function v3PolishButtons() {
  if (typeof document.createTreeWalker !== 'function' || typeof NodeFilter === 'undefined') return;
  document.querySelectorAll('#app button').forEach(button => {
    const textNodes = document.createTreeWalker(button, NodeFilter.SHOW_TEXT);
    let current;
    while (current = textNodes.nextNode()) if (/[↗→↓]/.test(current.textContent)) current.textContent = current.textContent.replace(/[↗→↓]/g, '');
  });
}

const vistasConsola = {
  command: centroDeMando,
  overview,
  graph: investigationView,
  paths: vistaRutas,
  findings: analystFindingsView,
  assets: vistaInventario,
  identities: vistaIdentidades,
  cloud: () => cloudOverview() + v3RiskActions(),
  remediation: vistaPlanRemediacion,
  decisions: vistaDecision,
  simulation: vistaSimulacion,
  verification: vistaVerificacion,
  integrations: vistaConectores,
  ai: vistaGobernanzaIA,
  efficiency: vistaEficiencia,
  reports: vistaInformes,
  api: vistaApi,
  audit: vistaAuditoria,
  settings: vistaConfiguracion,
  security: vistaSeguridad,
  users: vistaUsuarios,
  ...Object.fromEntries(Object.keys(SECCIONES_CORE).map(id => [id, () => vistaCore(id)]))
};

// Grupo y nombre de una vista, esté en el menú de cualquier espacio o sea secundaria.
function datosVista(id) {
  for (const [espacio, menu] of [['demo', navDemo], ['core', navCore]]) {
    for (const [group, items] of menu) {
      const item = items.find(([view]) => view === id);
      if (item) return { espacio, grupo: group, nombre: item[2] };
    }
  }
  const secundaria = vistasSecundarias[id];
  return secundaria ? { espacio: 'demo', grupo: secundaria[0], nombre: secundaria[1] } : null;
}

function show(id) {
  const vista = datosVista(id);
  if (!vista || !vistasConsola[id]) return;
  if (vista.espacio !== workspace) {
    workspace = vista.espacio;
    nav = workspace === 'core' ? navCore : navDemo;
    $('app').dataset.workspace = workspace;
    $('workspace-select').value = workspace;
    renderNav();
  }

  const app = $('app');
  const previousPage = app.dataset.page;
  if (previousPage === 'graph' && id !== 'graph') v3FindingGraphContext = null;
  if (id === 'users' && previousPage !== 'users') usuariosOrganizacion = null;
  page = id;
  app.dataset.page = id;
  migaGrupo = vista.grupo;
  migaPagina = vista.nombre;

  $('sidebar').classList.remove('open');
  $('mobile-menu')?.setAttribute('aria-expanded', 'false');
  $('crumb').textContent = vista.nombre;
  document.title = `${vista.nombre} · Consola Pacifics`;
  $('content').innerHTML = vistasConsola[id]();

  if (id === 'findings') {
    v3RenderFindingDetail();
    v3WriteQueryHash();
  } else {
    history.replaceState(null, '', '#view=' + id);
  }
  if (id === 'assets') activarInventario();
  redrawNav();
  v3PolishButtons();
  window.scrollTo(0, 0);
  v3MotionAfterPage(id, previousPage);
}

function consoleViewFromLocation() {
  const route = new URLSearchParams(location.hash.slice(1));
  const requested = route.get('view');
  if (!datosVista(requested)) return null;
  if (requested === 'findings') v3FindingQuery = (route.get('q') || '').slice(0, 300);
  return requested;
}

function startConsole() {
  setupConsole();
  openApp(consoleViewFromLocation() || 'command');
  window.addEventListener('hashchange', () => {
    const requested = consoleViewFromLocation();
    if (requested && requested !== page) show(requested);
  });
}

document.addEventListener('DOMContentLoaded', () => {
  if (sessionRequired) {
    $('landing').textContent = 'Cargando consola…';
    initialize();
  } else {
    startConsole();
  }
}, { once: true });
