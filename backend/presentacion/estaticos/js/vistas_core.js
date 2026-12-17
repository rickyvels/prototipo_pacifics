// Espacio "Core · Laboratorio": prioridades de PACIFICS Core. Esta consola aún no tiene Core conectado,
// así que cada sección explica qué mostrará y consulta el estado real del endpoint.

const SECCIONES_CORE = {
  'core-priorities': ['Prioridades', 'Lista ordenada de lo que conviene revisar primero, con el motivo de cada posición.'],
  'core-exposure': ['Exposición pública', 'Servicios, dominios y endpoints alcanzables desde Internet.'],
  'core-assets': ['Inventario de activos', 'Activos descubiertos por Core con su responsable y criticidad.'],
  'core-agents': ['Agentes', 'Agentes de IA y automatizaciones con acceso a sistemas de la organización.'],
  'core-vulns': ['Vulnerabilidades', 'Vulnerabilidades priorizadas por contexto de ataque, no solo por severidad.'],
  'core-identities': ['Identidades', 'Cuentas, roles y permisos con capacidad de alcanzar datos críticos.'],
  'core-p1': ['Revisión P1', 'Casos de prioridad 1 que requieren una decisión humana.']
};
let estadoCore = null;

async function consultarCore() {
  if (!live) { estadoCore = { estado: 'sin_backend', detalle: 'Sin backend: Core solo responde con una sesión iniciada.' }; return; }
  try { estadoCore = await pedirJson('/api/v1/core/exposicion'); }
  catch (error) { estadoCore = { estado: 'error', detalle: error.message }; }
  if (page.startsWith('core-')) show(page);
}

function vistaCore(id) {
  const [titulo, descripcion] = SECCIONES_CORE[id];
  if (!estadoCore) consultarCore();
  const estado = estadoCore?.estado;
  const etiqueta = !estadoCore ? 'CONSULTANDO…' : estado === 'sin_configurar' ? 'SIN CONFIGURAR' : estado === 'sin_backend' ? 'SIN BACKEND' : 'NO DISPONIBLE';
  return heading('Centro de revisión', 'PACIFICS Core · Prioridades de revisión') +
    `<section class="v7-core-empty panel"><div class="panelbody">
      ${ico('future')}
      <div><h3>${titulo}</h3>${badge(etiqueta, 'amber')}<p>${descripcion}</p>
      <p><b>${esc(estado === 'sin_configurar' ? 'Core sin configurar en esta consola.' : estadoCore?.detalle || 'Consultando el estado de Core…')}</b></p>
      <p class="v7-foot">Para ver datos aquí hace falta conectar PACIFICS Core a esta organización. No se muestran datos de ejemplo para no confundirlos con resultados reales.</p>
      <div class="v7-actions"><button onclick="estadoCore=null;show('${id}')">Volver a consultar</button><button onclick="switchWorkspace('demo')">Ir a Andina Pay · Demo</button></div></div>
    </div></section>`;
}
