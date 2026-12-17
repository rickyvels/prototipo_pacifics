const sessionRequired=Boolean(document.querySelector('meta[name="pacifics-access"]'));

let allowedActions=[];

// Cuenta con sesión y su registro de seguridad (solo con backend).
let cuentaActual=null;
let registroSeguridad=[];

let assets=[{id:'A-01',name:'Internet',type:'Exposición',owner:'External',critical:'Media',source:'Inventario demo'},{id:'A-02',name:'api-pagos-staging',type:'API',owner:'Payments',critical:'Alta',source:'AWS demo'},{id:'A-03',name:'app-payments',type:'Aplicación',owner:'Payments',critical:'Alta',source:'Tenable demo'},{id:'A-04',name:'svc-payment',type:'Identidad',owner:'IAM',critical:'Alta',source:'AWS demo'},{id:'A-05',name:'payment-read-role',type:'Rol',owner:'IAM',critical:'Alta',source:'AWS demo'},{id:'A-06',name:'transactions-backup',type:'Datos',owner:'Data',critical:'Crítica',source:'AWS demo'},{id:'A-07',name:'internal-reports',type:'Aplicación',owner:'Analytics',critical:'Media',source:'Inventario demo'}];

const findings=[['F-001','Endpoint con autenticación débil','api-pagos-staging','Alta','Alta','Informe de prueba ficticio'],['F-002','Dependencia desactualizada','app-payments','Media','Crítica','Tenable demo'],['F-003','Permisos de lectura amplios','payment-read-role','Alta','Crítica','AWS IAM demo'],['F-004','Configuración de registros incompleta','internal-reports','Media','Media','Inventario demo']];

const edges=[['A-01','A-02','expuesto a','Inventario demo'],['A-02','A-03','ejecuta','Tenable demo'],['A-03','A-04','usa','AWS demo'],['A-04','A-05','asume','AWS IAM demo'],['A-05','A-06','lee','Política IAM ficticia'],['A-02','A-04','usa','Variante de laboratorio · credencial directa']];

const sources=[['AWS','Inventario e IAM'],['Tenable','Vulnerabilidades'],['Red Team','Hallazgos estructurados'],['SIEM / EDR','Eventos y detecciones']];

const initial=()=>({approved:false,verified:false,imports:[],logs:[{time:new Date().toISOString(),event:'DEMO_INITIALIZED',detail:'Conjunto ficticio Andina Pay cargado'}]});

let state = initial();
let live = false;
let page = 'overview';
let selected = 'A-03';

if (!sessionRequired) {
  try {
    state = JSON.parse(localStorage.getItem('pacifics-demo-v1')) || initial();
  } catch {
    // La demo también funciona cuando el navegador bloquea el almacenamiento.
  }
}

function activeEdges() {
  return edges.filter(([origin, destination]) => !(state.verified && origin === 'A-05' && destination === 'A-06'));
}

function paths() {
  const result = [];
  const links = activeEdges();

  function visit(node, trail) {
    if (node === 'A-06') {
      result.push(trail);
      return;
    }
    for (const [origin, destination] of links) {
      if (origin === node && !trail.includes(destination)) {
        visit(destination, [...trail, destination]);
      }
    }
  }

  visit('A-01', ['A-01']);
  return result;
}

function log(event, detail) {
  state.logs.unshift({ time: new Date().toISOString(), event, detail });
}

function save() {
  if (sessionRequired) return;
  try {
    localStorage.setItem('pacifics-demo-v1', JSON.stringify(state));
  } catch {
    // Los cambios siguen disponibles en memoria durante la demo.
  }
}

async function initialize() {
  if (!sessionRequired) return;
  try {
    const response = await fetch('/api/state', { cache: 'no-store' });
    if (response.status === 401) {
      location.replace('/login');
      return;
    }
    if (response.status === 403) {
      mostrarCambioObligatorio();
      return;
    }
    if (!response.ok) throw Error('No se pudo cargar la consola.');
    state = await response.json();
    assets = state.inventory;
    allowedActions = state.permissions;
    cuentaActual = state.account;
    registroSeguridad = state.securityLog || [];
    live = true;
    startConsole();
  } catch (error) {
    $('landing').textContent = error.message;
  }
}

function applyLocalAction(type, value) {
  switch (type) {
    case 'approve':
      if (state.approved) throw Error('Ya aprobada');
      state.approved = true;
      log('APPROVAL', 'Acción de demo aprobada');
      break;
    case 'verify':
      if (!state.approved || state.verified) throw Error('Acción no disponible');
      state.verified = true;
      log('VERIFY', 'Permiso ficticio eliminado; ruta reevaluada');
      break;
    case 'import':
      if (!sources.some(([source]) => source === value)) throw Error('Fuente inválida');
      state.imports = [...new Set([...state.imports, value])];
      log('IMPORT_DEMO', value + ' · conjunto ficticio');
      break;
    case 'reset':
      state = initial();
      break;
    default:
      throw Error('Acción inválida');
  }
  save();
}

const actionMessages = {
  verify: 'Verificación simulada completada',
  approve: 'Aprobación registrada',
  reset: 'Demo restablecida'
};

async function legacyAction(type, value, details = {}) {
  try {
    if (sessionRequired && !allowedActions.includes(type)) throw Error('Tu rol no permite esta acción');
    if (live) {
      const response = await fetch('/api/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, value, ...details })
      });
      if (response.status === 401) {
        location.replace('/login');
        return false;
      }
      const result = await response.json();
      if (!response.ok) throw Error(result.error || 'Acción rechazada');
      state = result;
    } else {
      applyLocalAction(type, value);
    }
    show(page);
    if (!live || !details.revision) notify(actionMessages[type] || 'Fuente ficticia importada');
    return true;
  } catch (error) {
    notify(error.message);
    return false;
  }
}

function prioritized(finding) {
  if (state.verified && finding[0] === 'F-002') return 'Media';
  if (state.verified && finding[0] === 'F-003') return 'Resuelto';
  return finding[4];
}
