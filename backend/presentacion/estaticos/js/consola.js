const nav = [
  ['Intelligence',[
    ['cloud','cloud','Resumen cloud'],['graph','graph','Context Graph'],['paths','paths','Rutas de ataque'],
    ['findings','findings','Hallazgos'],['assets','assets','Inventario'],['identities','identities','Identidades e IAM']
  ]],
  ['Decisiones y respuesta',[
    ['decisions','decisions','Decision Center'],['simulation','simulation','Simulation Lab'],['remediation','remediation','Verificación']
  ]],
  ['Workspace',[
    ['overview','overview','Centro SOC'],['integrations','integrations','Fuentes de datos'],['audit','audit','Auditoría']
  ]]
];

function integrations(){
  return heading('Fuentes de datos','Muestras del escenario de Andina Pay')+
    `<div class="notice">Fuentes del escenario de prueba. Las muestras cargan datos ficticios.</div><div class="sourcegrid">${sources.map(s=>`<div class="card"><div class="glyph">⊕</div><h3>${s[0]}</h3><p>${s[1]}</p><p style="margin:10px 0">${badge(state.imports.includes(s[0])?'IMPORTADO DEMO':'NO CONECTADO',state.imports.includes(s[0])?'green':'')}</p><button ${state.imports.includes(s[0])?'disabled':''} onclick="action('import',${esc(JSON.stringify(s[0]))})">Importar muestra</button></div>`).join('')}</div>`;
}

let consoleView = 'soc';

try{consoleView=localStorage.getItem('pacifics-console-view')==='cloud'?'cloud':'soc'}catch(e){}

function applyConsoleView(view){
  consoleView=view==='cloud'?'cloud':'soc';
  $('app').dataset.theme='soc';
  for(const id of ['soc','cloud']){
    const button=$('view-'+id);
    if(button){button.classList.toggle('active',consoleView===id);button.setAttribute('aria-pressed',String(consoleView===id));}
  }
  try{localStorage.setItem('pacifics-console-view',consoleView)}catch(e){}
}

function toggleMobileMenu(){const isOpen=$('sidebar').classList.toggle('open');$('mobile-menu').setAttribute('aria-expanded',String(isOpen))}

function setupConsole(){
  iconPaths.decisions='<path d="M12 3 4 6v6c0 5 3 8 8 10 5-2 8-5 8-10V6l-8-3Z"/><path d="m8 12 3 3 5-6"/>';
  iconPaths.simulation='<circle cx="5" cy="6" r="2"/><circle cx="5" cy="18" r="2"/><circle cx="19" cy="12" r="2"/><path d="M7 6h4a3 3 0 0 1 3 3v0a3 3 0 0 0 3 3M7 18h4a3 3 0 0 0 3-3v0a3 3 0 0 1 3-3"/>';
  $('sidenav').innerHTML=nav.map(([group,items])=>`${group?`<div class="navlabel">${group}</div>`:''}${items.map(([id,icon,label])=>`<button id="n-${id}" class="sidebtn" onclick="show('${id}')"><span>${ico(icon)}</span><span class="v3-nav-name">${label}</span></button>`).join('')}`).join('');
  $('search-label').innerHTML=ico('search')+'<span class="search-copy">Buscar en la consola…</span>';
  $('global-search').setAttribute('aria-label','Buscar activos, hallazgos, vistas y comandos');
  const dialog=$('search-layer').querySelector('.search-box');
  if(dialog)dialog.setAttribute('aria-modal','true');
  applyConsoleView(consoleView);
}

function redrawNav(){
  for(const [id] of nav.flatMap(g=>g[1])){
    const button=$('n-'+id);if(!button)continue;
    button.querySelector('span').innerHTML=ico(id);
    button.querySelector('.count')?.remove();
    if(id==='paths'&&paths().length)button.insertAdjacentHTML('beforeend',`<span class="count">${paths().length}</span>`);
    if(id===page)button.setAttribute('aria-current','page');else button.removeAttribute('aria-current');
  }
}

function switchConsole(view){applyConsoleView(view);show(view==='cloud'?'cloud':'graph');$('sidebar').scrollTop=0;}

function openApp(initialView='overview'){
  $('landing').style.display='none';$('app').style.display='grid';
  show(initialView);
}

function v3PolishButtons(){
  if(typeof document.createTreeWalker!=='function'||typeof NodeFilter==='undefined')return;
  document.querySelectorAll('#app button').forEach(button=>{
    const textNodes=document.createTreeWalker(button,NodeFilter.SHOW_TEXT);let current;
    while(current=textNodes.nextNode())if(/[↗→↓]/.test(current.textContent))current.textContent=current.textContent.replace(/[↗→↓]/g,'');
  });
}

function vistaIdentidades() {
  const identidades = assets.filter(activo => ['Identidad', 'Rol'].includes(activo.type));
  const filas = identidades.map(activo => [
    esc(activo.id),
    `<button onclick="selectNode('${activo.id}')">${esc(activo.name)}</button>`,
    esc(activo.type), esc(activo.owner), sev(activo.critical), esc(activo.source)
  ]);
  return heading('Identidades y permisos', 'Entidades de Andina Pay con su contexto y fuente de evidencia.')
    + panel('Entidades', table(['ID', 'Nombre', 'Tipo', 'Responsable', 'Criticidad', 'Fuente'], filas));
}

function vistaAuditoria() {
  const puedeRestablecer = !sessionRequired || allowedActions.includes('reset');
  const accion = puedeRestablecer
    ? '<button onclick="if(confirm(\'¿Restablecer datos de la demo?\'))action(\'reset\')">Restablecer demo</button>'
    : '';
  const filas = state.logs.map(evento => [esc(evento.time), esc(evento.event), esc(evento.detail)]);
  return heading('Registro de actividad', 'Trazabilidad de decisiones, evidencias y acciones del escenario.', accion)
    + panel('Eventos', table(['Fecha ISO', 'Evento', 'Detalle'], filas));
}

const vistasConsola = {
  cloud: () => cloudOverview() + v3RiskActions(),
  overview,
  graph: investigationView,
  paths: pathsView,
  findings: analystFindingsView,
  decisions: decisionCenterView,
  simulation: simulationLabView,
  assets: vistaInventario,
  identities: vistaIdentidades,
  remediation,
  integrations,
  audit: vistaAuditoria
};

function show(id) {
  const vista = nav.flatMap(([, items]) => items).find(([view]) => view === id);
  if (!vista) return;

  const app = $('app');
  const previousPage = app.dataset.page;
  if (previousPage === 'graph' && id !== 'graph') v3FindingGraphContext = null;
  page = id;
  app.dataset.page = id;

  if (id === 'cloud') applyConsoleView('cloud');
  else if (['graph', 'paths', 'overview'].includes(id)) applyConsoleView('soc');
  else applyConsoleView(consoleView);

  document.querySelectorAll('.sidebtn.active').forEach(button => button.classList.remove('active'));
  $('n-' + id)?.classList.add('active');
  $('sidebar').classList.remove('open');
  $('mobile-menu')?.setAttribute('aria-expanded', 'false');
  $('crumb').textContent = vista[2];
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

function consoleViewFromLocation(){
  const route=new URLSearchParams(location.hash.slice(1));
  const requested=route.get('view');
  if(!nav.some(([,items])=>items.some(([id])=>id===requested)))return null;
  if(requested==='findings')v3FindingQuery=(route.get('q')||'').slice(0,300);
  return requested;
}

function startConsole(){
  setupConsole();
  openApp(consoleViewFromLocation()||(sessionRequired?'cloud':'overview'));
  window.addEventListener('hashchange',()=>{
    const requested=consoleViewFromLocation();
    if(requested)show(requested);
  });
}

document.addEventListener('DOMContentLoaded', () => {
  if (sessionRequired) {
    $('landing').textContent = 'Cargando consola…';
    initialize();
  } else {
    startConsole();
  }
}, {once:true});
