function socVisIcon(key, x, y, size = 20) {
  return `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconPaths[key] || iconPaths.graph}</svg>`;
}

function socExposure() {
  const publicCount = assets.filter(a => a.type === 'Exposición').length;
  const criticalCount = assets.filter(a => a.critical === 'Crítica').length;
  const open = paths().length > 0;
  const riskColor = open ? '#ff8497' : '#65dfb6';
  const exposurePath = 'M113 151C158 55 282 55 327 151';
  return `<div class="soc-exposure">
    <div class="soc-vis-status"><span><i></i> ANDINA PAY</span><span>TOPOLOGÍA DEMO</span></div>
    <div class="soc-globe-wrap">
      <svg class="soc-globe" viewBox="0 0 440 390" role="group" aria-label="Globo ilustrativo de exposición: Internet conecta con la API de pagos. La animación representa el modelo demo, sin geolocalización ni tráfico real.">
        <defs>
          <radialGradient id="soc-globe-atmosphere"><stop offset=".64" stop-color="#37b7d4" stop-opacity="0"/><stop offset=".8" stop-color="#58d4ee" stop-opacity=".14"/><stop offset="1" stop-color="#33a9d4" stop-opacity="0"/></radialGradient>
          <radialGradient id="soc-globe-fill" cx="35%" cy="29%" r="72%"><stop stop-color="#1a5165"/><stop offset=".48" stop-color="#113549"/><stop offset=".83" stop-color="#0b1d2c"/><stop offset="1" stop-color="#07121f"/></radialGradient>
          <radialGradient id="soc-globe-light" cx="29%" cy="21%" r="75%"><stop stop-color="#8aedfa" stop-opacity=".28"/><stop offset=".45" stop-color="#70dff3" stop-opacity=".04"/><stop offset="1" stop-color="#04101c" stop-opacity=".5"/></radialGradient>
          <radialGradient id="soc-globe-radar"><stop stop-color="#7ce8f7" stop-opacity=".04"/><stop offset="1" stop-color="#7ce8f7" stop-opacity=".2"/></radialGradient>
          <radialGradient id="soc-exposure-halo"><stop stop-color="${riskColor}" stop-opacity=".48"/><stop offset="1" stop-color="${riskColor}" stop-opacity="0"/></radialGradient>
          <linearGradient id="soc-exposure-line" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#75e7ed"/><stop offset="1" stop-color="${riskColor}"/></linearGradient>
          <pattern id="soc-globe-grid" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".7" fill="#41637b" opacity=".35"/></pattern>
          <clipPath id="soc-globe-clip"><circle cx="220" cy="180" r="128"/></clipPath>
          <marker id="soc-exposure-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="5" markerHeight="5" orient="auto"><path d="M1 1 7 4 1 7" fill="none" stroke="${riskColor}" stroke-width="1.3"/></marker>
        </defs>
        <rect width="440" height="390" fill="url(#soc-globe-grid)"/>
        <g aria-hidden="true">
          <circle cx="220" cy="180" r="163" fill="url(#soc-globe-atmosphere)"/>
          <circle cx="220" cy="180" r="153" fill="none" stroke="#275367" stroke-width=".8" stroke-dasharray="1 9"/>
          <circle cx="220" cy="180" r="143" fill="none" stroke="#285469" stroke-width=".7"/>
          <g class="soc-globe-orbit"><circle cx="220" cy="180" r="153" fill="none" stroke="#68d5ed" stroke-width="1.6" stroke-dasharray="48 430 15 468"/><circle cx="220" cy="27" r="4.5" fill="#c0f7ff"/><circle cx="220" cy="27" r="10" fill="#70dff4" opacity=".13"/><circle cx="220" cy="333" r="2.5" fill="#5caccb"/></g>
          <circle cx="220" cy="180" r="128" fill="url(#soc-globe-fill)" stroke="#6fc7df" stroke-opacity=".75" stroke-width="1.2"/>
          <g clip-path="url(#soc-globe-clip)">
            <g fill="none" stroke="#5ba1b7" stroke-width=".8" stroke-opacity=".5">
              <ellipse cx="220" cy="180" rx="128" ry="98"/><ellipse cx="220" cy="180" rx="128" ry="61"/><ellipse cx="220" cy="180" rx="128" ry="25"/>
              <path d="M92 180H348M220 52V308" stroke-opacity=".5"/>
              <ellipse class="soc-globe-meridian" cx="220" cy="180" rx="128" ry="128" style="--meridian-delay:-1s;transform:scaleX(.93)"/>
              <ellipse class="soc-globe-meridian" cx="220" cy="180" rx="128" ry="128" style="--meridian-delay:-3s;transform:scaleX(.58)"/>
              <ellipse class="soc-globe-meridian" cx="220" cy="180" rx="128" ry="128" style="--meridian-delay:-5s;transform:scaleX(.18)"/>
              <ellipse class="soc-globe-meridian" cx="220" cy="180" rx="128" ry="128" style="--meridian-delay:-7s;transform:scaleX(.78)"/>
            </g>
            <g class="soc-globe-sweep"><path d="M220 180V52A128 128 0 0 1 310.5 89.5Z" fill="url(#soc-globe-radar)"/><path d="M220 180V52" stroke="#94eefa" stroke-width="1.2" stroke-opacity=".65"/><circle cx="220" cy="52" r="3" fill="#c4f8ff"/></g>
            <circle cx="220" cy="180" r="128" fill="url(#soc-globe-light)"/>
          </g>
          <path d="M25 44h17M25 44v17M415 44h-17M415 44v17M25 311h17M25 311v-17M415 311h-17M415 311v-17" fill="none" stroke="#315267" stroke-width="1"/>
          <path d="M220 13v7M220 340v7M52 180h7M381 180h7" fill="none" stroke="#4e879b" stroke-width="1.3"/>
        </g>
        <g class="soc-exposure-connection" aria-hidden="true">
          <path d="${exposurePath}" fill="none" stroke="url(#soc-exposure-line)" stroke-width="7" opacity=".1"/>
          <path d="${exposurePath}" fill="none" stroke="url(#soc-exposure-line)" stroke-width="1.7" marker-end="url(#soc-exposure-arrow)"/>
          <path class="soc-exposure-packet soc-exposure-packet-glow" d="${exposurePath}" pathLength="100" fill="none" stroke="#85edff" stroke-width="9" stroke-linecap="round" stroke-dasharray="7 93" opacity=".18"/>
          <path class="soc-exposure-packet" d="${exposurePath}" pathLength="100" fill="none" stroke="#d0fcff" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="4 96"/>
          <path class="soc-exposure-packet soc-exposure-packet-second" d="${exposurePath}" pathLength="100" fill="none" stroke="#a2eaff" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="2 98" stroke-dashoffset="-48"/>
        </g>
        <rect x="177" y="74" width="86" height="22" rx="11" fill="#0d2030" stroke="#345a71"/>
        <text x="220" y="88" text-anchor="middle" fill="#bdd5e4" font-size="11">expuesto a</text>
        <g role="button" tabindex="0" class="soc-vis-node soc-globe-node" onclick="selectNode('A-01')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();selectNode('A-01')}" aria-label="Inspeccionar Internet" style="color:#72e3e8">
          <circle class="soc-signal-ring" cx="98" cy="174" r="27" fill="none" stroke="currentColor" stroke-opacity=".45" stroke-width="1"/>
          <circle class="soc-signal-ring soc-signal-ring-second" cx="98" cy="174" r="27" fill="none" stroke="currentColor" stroke-opacity=".2" stroke-width="1"/>
          <circle cx="98" cy="174" r="25" fill="#102b3b" stroke="#76e0e9" stroke-width="1.7"/><circle cx="98" cy="174" r="20" fill="#4fcedd" opacity=".08"/>
          ${socVisIcon('globe',86,162,24)}
          <text x="98" y="221" text-anchor="middle" fill="#eef8ff" font-size="14" font-weight="600">Internet</text><text x="98" y="237" text-anchor="middle" fill="#91afc3" font-size="11">Exposición pública</text>
        </g>
        <g role="button" tabindex="0" class="soc-vis-node soc-globe-node" onclick="selectNode('A-02')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();selectNode('A-02')}" aria-label="Inspeccionar api-pagos-staging" style="color:${riskColor}">
          <circle cx="342" cy="174" r="46" fill="url(#soc-exposure-halo)"/>
          <circle class="soc-signal-ring soc-signal-risk" cx="342" cy="174" r="27" fill="none" stroke="currentColor" stroke-opacity=".5" stroke-width="1"/>
          <circle class="soc-signal-ring soc-signal-ring-second soc-signal-risk" cx="342" cy="174" r="27" fill="none" stroke="currentColor" stroke-opacity=".2" stroke-width="1"/>
          <circle cx="342" cy="174" r="25" fill="#1d2333" stroke="${riskColor}" stroke-width="1.7"/><circle cx="342" cy="174" r="20" fill="${riskColor}" opacity=".08"/>
          ${socVisIcon('api',330,162,24)}
          <text x="342" y="221" text-anchor="middle" fill="#eef8ff" font-size="14" font-weight="600">API de pagos</text><text x="342" y="237" text-anchor="middle" fill="#91afc3" font-size="11">api-pagos-staging</text>
        </g>
        <g role="button" tabindex="0" class="soc-vis-node soc-destination" onclick="selectNode('A-06')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();selectNode('A-06')}" aria-label="Inspeccionar transactions-backup">
          <rect x="121" y="320" width="198" height="48" rx="9" fill="#0c1c2b" stroke="${open?'#795465':'#416d64'}"/>
          <rect x="132" y="330" width="29" height="29" rx="7" fill="${open?'#352737':'#1c3634'}"/>
          <g style="color:${riskColor}">${socVisIcon('data',138,336,17)}</g>
          <text x="173" y="340" fill="#e7f2fc" font-size="12" font-weight="600">Destino crítico</text><text x="173" y="355" fill="#92aabd" font-size="10.5">transactions-backup</text>
        </g>
      </svg>
    </div>
    <div class="soc-exposure-metrics"><button onclick="show('assets')"><strong>${publicCount}</strong><span>Punto público</span></button><button onclick="selectNode('A-06')"><strong>${criticalCount}</strong><span>Destino crítico</span></button><button onclick="show('paths')"><strong class="${open?'red':'green'}">${paths().length}</strong><span>${paths().length===1?'Ruta activa':'Rutas activas'}</span></button></div>
    <div class="soc-vis-note">Topología ilustrativa · Sin datos de geolocalización</div>
  </div>`;
}

function socEntityGraph() {
  const open = paths().length > 0;
  const coords = {'A-01':[79,86],'A-02':[218,57],'A-03':[415,72],'A-04':[526,174],'A-05':[425,285],'A-06':[214,286],'A-07':[71,232]};
  const style = {'Exposición':['globe','#6ce0d7'],'API':['api','#6dbff6'],'Aplicación':['assets','#a2a8f8'],'Identidad':['identities','#c3a0fa'],'Rol':['key','#e6bf78'],'Datos':['data',open?'#ff7c89':'#6ce0b4']};
  const nodeRadius = 24;
  const edges = activeEdges();
  const connected = new Set(edges.flatMap(e => [e[0],e[1]]));
  const lines = edges.map((e,i) => {
    const [x1,y1]=coords[e[0]], [x2,y2]=coords[e[1]];
    const d=Math.hypot(x2-x1,y2-y1), ux=(x2-x1)/d, uy=(y2-y1)/d;
    const sx=x1+ux*(nodeRadius+5),sy=y1+uy*(nodeRadius+5),ex=x2-ux*(nodeRadius+9),ey=y2-uy*(nodeRadius+9);
    const [labelX,labelY]=e[0]==='A-04'&&e[1]==='A-05'?[477,248]:[(sx+ex)/2-uy*13,(sy+ey)/2+ux*13];
    const edgePath=`M${sx} ${sy}L${ex} ${ey}`;
    return `<g class="soc-vis-edge" data-edge="${e[0]}-${e[1]}" style="--edge-delay:-${(i*.73).toFixed(2)}s"><path d="${edgePath}" fill="none" stroke="${open?'#d58395':'#6da9bd'}" stroke-width="7" opacity=".07"/><path d="${edgePath}" fill="none" stroke="${open?'#b76e85':'#6599aa'}" stroke-width="1.6" marker-end="url(#soc-network-arrow)"/><path class="soc-edge-packet soc-edge-packet-glow" d="${edgePath}" pathLength="100" fill="none" stroke="#6bddff" stroke-width="8" stroke-linecap="round" stroke-dasharray="10 90" opacity=".2"/><path class="soc-edge-packet" d="${edgePath}" pathLength="100" fill="none" stroke="#c5f5ff" stroke-width="3.1" stroke-linecap="round" stroke-dasharray="5 95"/><text x="${labelX}" y="${labelY}" text-anchor="middle" class="soc-edge-label">${esc(e[2])}</text></g>`;
  }).join('');
  const nodes = assets.map((a,i) => {
    const [x,y]=coords[a.id], [icon,color]=style[a.type], isSelected=selected===a.id;
    const linked=connected.has(a.id);
    return `<g class="soc-vis-node ${isSelected?'soc-vis-selected':''} ${linked?'soc-node-connected':'soc-node-isolated'}" data-node="${a.id}" transform="translate(${x} ${y})" role="button" tabindex="0" aria-label="Inspeccionar ${esc(a.name)}, ${esc(a.type)}" onclick="selectNode('${a.id}')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();selectNode('${a.id}')}" style="color:${color};--node-delay:-${(i*.61).toFixed(2)}s"><title>${esc(a.name)} · ${esc(a.type)} · ${esc(a.critical)}</title><circle class="soc-node-halo" r="35" fill="currentColor" opacity=".085"/>${linked?'<circle class="soc-node-pulse" r="29" fill="none" stroke="currentColor" stroke-width="1" opacity=".4"/>':''}${isSelected?'<circle class="soc-selected-orbit" r="34" fill="none" stroke="currentColor" stroke-width="1.6" stroke-dasharray="18 9 4 9"/>':''}<circle class="soc-node-ring" r="${nodeRadius}" fill="#102238" stroke="currentColor" stroke-width="${isSelected?'2.1':'1.6'}"/><circle r="19" fill="currentColor" opacity=".09"/>${socVisIcon(icon,-11,-11,22)}<text y="44" text-anchor="middle" class="soc-node-name">${esc(a.name)}</text><text y="59" text-anchor="middle" class="soc-node-type">${esc(a.type)}${a.id==='A-07'?' · Sin relaciones':''}</text></g>`;
  }).join('');
  return `<div class="soc-entity-map"><div class="soc-vis-status"><span><i></i> ${assets.length} ENTIDADES · ${edges.length} RELACIONES</span><button onclick="show('graph')" aria-label="Abrir explorador de grafo">${ico('external')}<span>Explorar grafo</span></button></div><div class="soc-network-viewport" tabindex="0" role="region" aria-label="Grafo de entidades desplazable horizontalmente"><svg class="soc-network" viewBox="0 0 600 360" role="group" aria-label="Grafo interactivo de entidades y relaciones del escenario Andina Pay. Las partículas ilustran las relaciones del modelo demo, no representan eventos reales."><defs><radialGradient id="soc-network-glow"><stop stop-color="${open?'#f5698b':'#57dcb0'}" stop-opacity=".23"/><stop offset="1" stop-color="${open?'#f5698b':'#57dcb0'}" stop-opacity="0"/></radialGradient><radialGradient id="soc-network-core"><stop stop-color="${open?'#36283c':'#193e3b'}"/><stop offset="1" stop-color="#101f32"/></radialGradient><marker id="soc-network-arrow" viewBox="0 0 8 8" markerWidth="6" markerHeight="6" refX="7" refY="4" orient="auto"><path d="M1 1 7 4 1 7" fill="none" stroke="${open?'#d58b9f':'#80b2c1'}" stroke-width="1.2"/></marker><pattern id="soc-network-grid" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".7" fill="#56778d" opacity=".32"/></pattern></defs><rect width="600" height="360" fill="url(#soc-network-grid)"/><g class="soc-case-visual" aria-hidden="true" style="color:${open?'#ee8baf':'#72ddba'}"><circle cx="309" cy="173" r="113" fill="url(#soc-network-glow)"/><circle class="soc-case-wave" cx="309" cy="173" r="65" fill="none" stroke="currentColor" stroke-width="1" stroke-opacity=".32"/><circle cx="309" cy="173" r="86" fill="none" stroke="#49607a" stroke-width=".7" stroke-dasharray="2 8"/><g class="soc-case-orbit"><circle cx="309" cy="173" r="75" fill="none" stroke="currentColor" stroke-opacity=".58" stroke-width="1.5" stroke-dasharray="70 164 14 223"/><circle cx="309" cy="98" r="3.5" fill="currentColor"/><circle cx="309" cy="98" r="8" fill="currentColor" opacity=".12"/></g><circle class="soc-case-inner-orbit" cx="309" cy="173" r="63" fill="none" stroke="#6ec4e6" stroke-width="1.5" stroke-opacity=".65" stroke-dasharray="32 128 32 204"/><circle cx="309" cy="173" r="54" fill="url(#soc-network-core)" stroke="${open?'#cc7c9e':'#68c8a6'}" stroke-width="1.5"/><circle cx="309" cy="173" r="49" fill="none" stroke="currentColor" stroke-opacity=".12"/><g style="color:${open?'#ff9dbb':'#77dfb8'}">${socVisIcon(open?'paths':'remediation',295,135,28)}</g><text x="309" y="184" text-anchor="middle" fill="#f0f5fc" font-size="16" font-weight="700">AP-001</text><text x="309" y="203" text-anchor="middle" fill="${open?'#dca4bc':'#88c3ae'}" font-size="10">${open?'Ruta crítica':'Ruta interrumpida'}</text></g>${lines}${nodes}</svg></div><p class="soc-network-scroll-hint">Desliza para explorar el grafo</p><div class="soc-vis-legend"><span><i style="background:#a1e8ff"></i>Recorrido ilustrativo · Demo</span><span><i style="background:#bb9beb"></i>Identidad y permisos</span><span>Selecciona una entidad</span></div></div>`;
}

let cloudComparisonMetric = 'paths';

function cloudOpenFinding(id) {
  v3OpenFindingQuery(id);
  v3OpenFindingDetail(id);
}

function cloudOpenAssets(type) {
  abrirInventario({type});
}

function cloudMetricMarks(count, total, kind = 'blocks') {
  const safeTotal = Math.max(1, total);
  if (kind === 'route') {
    return `<span class="cloud-mini-route" aria-hidden="true">${Array.from({ length: 5 }, (_, i) => `<i class="${count || i < 4 ? 'on' : ''}"></i>`).join('')}</span>`;
  }
  return `<span class="cloud-mini-marks" aria-hidden="true">${Array.from({ length: safeTotal }, (_, i) => `<i class="${i < count ? 'on' : ''}"></i>`).join('')}</span>`;
}

function cloudKpi(label, value, note, icon, marks, action, color = 'blue') {
  return `<button type="button" class="cloud-kpi cloud-${color}" onclick="${esc(action)}">
    <span class="cloud-kpi-icon">${ico(icon)}</span>
    <span class="cloud-kpi-copy"><span>${label}</span><strong>${value}</strong><small>${note}</small></span>
    ${marks}<span class="cloud-kpi-action" aria-hidden="true">${ico('external')}</span>
  </button>`;
}

function cloudAssetDonut() {
  const groups = [
    { label: 'Aplicaciones', n: assets.filter(a => a.type === 'Aplicación').length, color: 'var(--blue)', action: "cloudOpenAssets('Aplicación')" },
    { label: 'Identidad y roles', n: assets.filter(a => ['Identidad', 'Rol'].includes(a.type)).length, color: '#4e9dcc', action: "show('identities')" },
    { label: 'API', n: assets.filter(a => a.type === 'API').length, color: '#54d7d6', action: "cloudOpenAssets('API')" },
    { label: 'Datos', n: assets.filter(a => a.type === 'Datos').length, color: '#9fd9e9', action: "cloudOpenAssets('Datos')" },
    { label: 'Exposición', n: assets.filter(a => a.type === 'Exposición').length, color: '#526d83', action: "cloudOpenAssets('Exposición')" }
  ];
  const circumference = 2 * Math.PI * 61;
  let offset = 0;
  const rings = groups.map((group, index) => {
    const length = group.n / assets.length * circumference;
    const markup = `<circle class="cloud-donut-segment" style="--cloud-segment-length:${Math.max(0, length - 2.5)};--cloud-circumference:${circumference};--cloud-chart-delay:${160 + index * 100}ms" cx="90" cy="90" r="61" fill="none" stroke="${group.color}" stroke-width="24" stroke-dasharray="${Math.max(0, length - 2.5)} ${circumference}" stroke-dashoffset="${-offset}" transform="rotate(-90 90 90)"/>`;
    offset += length;
    return markup;
  }).join('');
  return `<div class="cloud-inventory"><svg viewBox="0 0 180 180" class="cloud-donut" role="img" aria-label="Inventario: ${assets.length} entidades distribuidas por tipo"><circle cx="90" cy="90" r="61" fill="none" stroke="var(--line)" stroke-width="24"/>${rings}<circle class="cloud-orbit-track" cx="90" cy="90" r="80" fill="none" stroke="var(--line)" stroke-width="1" aria-hidden="true"/><circle class="cloud-chart-orbit" cx="90" cy="90" r="80" fill="none" stroke="var(--blue)" stroke-width="3" stroke-linecap="round" stroke-dasharray="24 479" aria-hidden="true"/><text x="90" y="88" class="cloud-donut-total" text-anchor="middle">${assets.length}</text><text x="90" y="109" class="cloud-svg-caption" text-anchor="middle">entidades</text></svg><div class="cloud-inventory-legend">${groups.map(group => `<button type="button" onclick="${group.action}" aria-label="Ver ${group.label.toLowerCase()}"><i style="background:${group.color}"></i><span>${group.label}</span><b>${group.n}</b><small>${Math.round(group.n / assets.length * 100)}%</small></button>`).join('')}</div></div>`;
}

function cloudRemediationGauge() {
  const completed = 1 + Number(state.approved) + Number(state.verified);
  const percentage = Math.round(completed / 3 * 100);
  const rows = [ ['Propuesta preparada', true], ['Revisión humana', state.approved], ['Verificación simulada', state.verified] ];
  return `<div class="cloud-gauge"><svg viewBox="0 0 280 170" role="img" aria-label="Remediación: ${completed} de 3 pasos completados"><defs><linearGradient id="cloud-gauge-gradient" x1="0" y1="1" x2="1" y2="0"><stop offset="0%" stop-color="#327b9b"/><stop offset="65%" stop-color="var(--blue)"/><stop offset="100%" stop-color="#91e1f3"/></linearGradient></defs><path d="M35 136 A105 105 0 0 1 245 136" pathLength="100" fill="none" stroke="var(--line)" stroke-width="21" stroke-linecap="round"/><path class="cloud-gauge-progress" style="--cloud-gauge-target:${percentage}" d="M35 136 A105 105 0 0 1 245 136" pathLength="100" fill="none" stroke="url(#cloud-gauge-gradient)" stroke-width="21" stroke-linecap="round" stroke-dasharray="${percentage} 100"/><text x="132" y="116" class="cloud-gauge-value" text-anchor="middle">${percentage}<tspan class="cloud-gauge-unit">%</tspan></text><text x="140" y="143" class="cloud-svg-caption" text-anchor="middle">${completed} de 3 pasos completados</text></svg></div><div class="cloud-checks">${rows.map(([label, done]) => `<div><span class="cloud-check-icon ${done ? 'is-done' : ''}">${done ? ico('remediation') : ico('audit')}</span><span>${label}</span><b class="${done ? 'cloud-ok' : ''}">${done ? 'Listo' : 'Pendiente'}</b></div>`).join('')}</div>`;
}

function cloudCoverage() {
  const withFindings = new Set(findings.filter(f => prioritized(f) !== 'Resuelto').map(f => f[2])).size;
  const linked = new Set(activeEdges().flatMap(e => e.slice(0, 2))).size;
  const rows = [
    ['Entidades con hallazgos', withFindings, assets.length, 'findings', 'findings'],
    ['Entidades relacionadas', linked, assets.length, 'graph', 'graph'],
    ['Fuentes de prueba importadas', state.imports.length, sources.length, 'integrations', 'integrations']
  ];
  return `<div class="cloud-coverage">${rows.map(([label, n, total, icon, target], index) => `<button type="button" class="cloud-coverage-row" onclick="show('${target}')"><span class="cloud-coverage-icon">${ico(icon)}</span><span class="cloud-coverage-label">${label}</span><span class="cloud-progress"><i class="cloud-coverage-fill" style="width:${n / total * 100}%;--cloud-chart-delay:${300 + index * 140}ms"></i></span><b>${n}<small>/${total}</small></b><span class="cloud-coverage-arrow" aria-hidden="true">↗</span></button>`).join('')}</div><div class="cloud-footnote">Cobertura del conjunto ficticio de Andina Pay.</div>`;
}

function cloudComparison() {
  const initialPaths = v3CountPaths(edges).length;
  const config = {
    paths: { label: 'Rutas activas', before: initialPaths, after: paths().length, max: Math.max(1, initialPaths), unit: 'rutas', helper: state.verified ? 'Las rutas al activo crítico se interrumpieron en el modelo.' : 'Las rutas siguen activas hasta verificar la remediación.' },
    edges: { label: 'Relaciones', before: edges.length, after: activeEdges().length, max: edges.length, unit: 'relaciones', helper: state.verified ? 'Se retiró la relación de lectura del modelo ficticio.' : `Las ${edges.length} relaciones iniciales siguen presentes.` },
    critical: { label: 'Hallazgos críticos', before: findings.filter(f => f[4] === 'Crítica').length, after: findings.filter(f => prioritized(f) === 'Crítica').length, max: Math.max(1, findings.filter(f => f[4] === 'Crítica').length), unit: 'hallazgos', helper: state.verified ? 'La prioridad contextual se recalculó tras la verificación.' : 'Dos hallazgos tienen prioridad contextual crítica.' }
  };
  const cfg = config[cloudComparisonMetric] || config.paths;
  const y = n => 140 - n / cfg.max * 104;
  return `<div class="cloud-comparison-tabs" role="group" aria-label="Métrica a comparar">${Object.entries(config).map(([key, item]) => `<button type="button" class="${cloudComparisonMetric === key ? 'active' : ''}" aria-pressed="${cloudComparisonMetric === key}" onclick="cloudSetComparison('${key}')">${item.label}</button>`).join('')}</div><div class="cloud-comparison-plot"><svg viewBox="0 0 520 176" role="img" aria-label="${cfg.label}: ${cfg.before} en el escenario inicial y ${cfg.after} en el estado actual"><defs><linearGradient id="cloud-before-gradient" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#527f99"/><stop offset="100%" stop-color="#223e52"/></linearGradient><linearGradient id="cloud-after-gradient" x1="0" y1="0" x2="0" y2="1"><stop stop-color="var(--blue)"/><stop offset="100%" stop-color="#327b9b"/></linearGradient></defs>${[0, .5, 1].map(v => `<line x1="40" y1="${y(cfg.max * v)}" x2="500" y2="${y(cfg.max * v)}" stroke="var(--line)" stroke-dasharray="${v ? '3 5' : '0'}"/>`).join('')}<rect class="cloud-chart-bar cloud-chart-before" x="110" y="${y(cfg.before)}" width="105" height="${Math.max(2, 140 - y(cfg.before))}" rx="7" fill="url(#cloud-before-gradient)"/><rect class="cloud-chart-bar cloud-chart-after" x="315" y="${y(cfg.after)}" width="105" height="${Math.max(2, 140 - y(cfg.after))}" rx="7" fill="url(#cloud-after-gradient)"/><text x="162" y="${y(cfg.before) - 10}" text-anchor="middle" class="cloud-comparison-value">${cfg.before}</text><text x="367" y="${y(cfg.after) - 10}" text-anchor="middle" class="cloud-comparison-value cloud-current-value">${cfg.after}</text><text x="162" y="163" text-anchor="middle" class="cloud-svg-caption">Escenario inicial</text><text x="367" y="163" text-anchor="middle" class="cloud-svg-caption">Estado actual</text></svg></div><div class="cloud-comparison-note"><span class="${state.verified ? 'cloud-ok' : ''}">${ico(state.verified ? 'remediation' : 'paths')}</span>${cfg.helper}<button type="button" class="cloud-text-link" onclick="show('remediation')">${state.verified ? 'Ver resultado' : 'Revisar acción'} →</button></div>`;
}

function cloudSetComparison(metric) {
  if (!['paths', 'edges', 'critical'].includes(metric)) return;
  cloudComparisonMetric = metric;
  const target = document.getElementById('cloud-comparison-content');
  if (target) {
    target.innerHTML = cloudComparison();
    target.querySelector('button[aria-pressed="true"]')?.focus({ preventScroll: true });
    v3MotionComparison(target);
  }
}

function cloudOverview() {
  const opened = findings.filter(f => prioritized(f) !== 'Resuelto').length;
  const critical = findings.filter(f => prioritized(f) === 'Crítica').length;
  const criticalAssets = assets.filter(asset => asset.critical === 'Crítica').length;
  const ranking = { 'Crítica': 0, 'Alta': 1, 'Media': 2, 'Baja': 3, 'Resuelto': 4 };
  const sortedFindings = [...findings].sort((a, b) => ranking[prioritized(a)] - ranking[prioritized(b)]);
  return `<div class="cloud-dashboard">
    <div class="cloud-heading"><div><div class="cloud-kicker">ANDINA PAY / CLOUD SECURITY</div><h2>Resumen cloud</h2><p>Visibilidad y contexto para priorizar la seguridad de tu entorno.</p></div><button type="button" class="cloud-snapshot" onclick="show('audit')">${ico('audit')}<span>Estado de la demo</span><span aria-hidden="true">↗</span></button></div>
    <div class="cloud-kpis">
      ${cloudKpi('Hallazgos abiertos', opened, `${findings.length - opened} resueltos en la demo`, 'findings', cloudMetricMarks(opened, findings.length), "v3OpenFindingQuery('status:open')")}
      ${cloudKpi('Prioridad crítica', critical, 'Según el contexto del modelo', 'paths', cloudMetricMarks(critical, findings.length), "v3OpenCriticalFindings()", 'cyan')}
      ${cloudKpi('Activos críticos', criticalAssets, `De ${assets.length} activos modelados`, 'assets', cloudMetricMarks(criticalAssets, assets.length), "abrirInventario({critical:'Crítica'})")}
      ${cloudKpi('Rutas activas', paths().length, state.verified ? 'Remediación verificada' : 'Hacia el activo de datos', 'cloud', cloudMetricMarks(paths().length, 5, 'route'), "show('paths')", 'cyan')}
    </div>
    <div class="cloud-main-grid">
      <section class="cloud-card cloud-risk-card"><div class="cloud-card-head"><div><h3>Priorización de riesgos</h3><p>Hallazgos ordenados por prioridad contextual.</p></div><button type="button" class="cloud-text-link" onclick="v3OpenFindingQuery('')">Ver todos <span aria-hidden="true">→</span></button></div><div class="cloud-risk-table"><div class="cloud-risk-table-head"><span>Prioridad / Hallazgo</span><span>Entidad</span></div>${sortedFindings.map(f => `<button type="button" class="cloud-risk-item" onclick="cloudOpenFinding('${f[0]}')"><span class="cloud-risk-main"><span class="cloud-risk-badge cloud-severity-${prioritized(f) === 'Crítica' ? 'critical' : prioritized(f) === 'Alta' ? 'high' : prioritized(f) === 'Resuelto' ? 'resolved' : 'medium'}">${prioritized(f)}</span><span class="cloud-risk-title">${esc(f[1])}<small>${esc(f[2])}</small></span></span><span class="cloud-risk-asset">${ico('assets')}<b>1</b><span aria-hidden="true">↗</span></span></button>`).join('')}</div><div class="cloud-footnote">${ico('graph')} La prioridad considera las relaciones del entorno.</div></section>
      <section class="cloud-card cloud-posture-card"><div class="cloud-card-head"><div><h3>Progreso de remediación</h3><p>Revisión y verificación del escenario.</p></div></div>${cloudRemediationGauge()}</section>
      <section class="cloud-card cloud-inventory-card"><div class="cloud-card-head"><div><h3>Inventario de activos</h3><p>Entidades de tu modelo, por tipo.</p></div><button type="button" class="cloud-text-link" onclick="show('assets')" aria-label="Ver todo el inventario">Ver inventario <span aria-hidden="true">→</span></button></div>${cloudAssetDonut()}<button type="button" class="cloud-inventory-footer" onclick="show('graph')">${ico('graph')} Explorar entidades y relaciones <span aria-hidden="true">↗</span></button></section>
    </div>
    <div class="cloud-bottom-grid">
      <section class="cloud-card"><div class="cloud-card-head"><div><h3>Cobertura del modelo</h3><p>Señales disponibles para investigar.</p></div><button type="button" class="cloud-text-link" onclick="show('integrations')">Conectar fuentes →</button></div>${cloudCoverage()}</section>
      <section class="cloud-card cloud-comparison-card"><div class="cloud-card-head"><div><h3>Impacto de la remediación</h3><p>Comparación del escenario inicial con su estado actual.</p></div></div><div id="cloud-comparison-content">${cloudComparison()}</div></section>
    </div>
    <div class="cloud-dashboard-footer"><span><i></i>Conjunto de demostración · Andina Pay</span><button type="button" class="cloud-text-link" onclick="show('audit')">Ver registro de actividad →</button></div>
  </div>`;
}

let socFeedFilter = 'all';

function openFinding(id){cloudOpenFinding(id)}

function setSocFeed(filter){socFeedFilter=filter;show('overview')}

function shortTime(value){const d=new Date(value);return Number.isNaN(d.getTime())?'—':d.toLocaleTimeString('es-PE',{hour:'2-digit',minute:'2-digit',hour12:false})}

function auditTitle(event){return {DEMO_INITIALIZED:'Escenario inicializado',APPROVAL:'Remediación aprobada',VERIFY:'Ruta reevaluada',HITL_APPROVED:'Remediación aprobada',HITL_VERIFIED:'Ruta reevaluada',IMPORT_DEMO:'Fuente de muestra importada'}[event]||event}

function socMetric(title,value,note,icon,tone='',word=false){return `<article class="soc-metric"><span class="soc-metric-icon ${tone}">${ico(icon)}</span><div><small>${title}</small><div class="soc-metric-value ${word?'word':''} ${word&&state.verified?'clear':''}">${value}</div><div class="soc-metric-note">${note}</div></div>${word?`<div class="soc-metric-mark level ${state.verified?'clear':''}" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>`:''}</article>`}

function socCase(){
  const path=paths()[0]||[];
  return `<div class="soc-case-summary"><h3>Exposición de datos<br>de transacciones</h3><div class="soc-case-meta"><span>Prioridad contextual</span><b>${sev(state.verified?'Resuelto':'Crítica')}</b><span>Destino crítico</span><b>transactions-backup</b><span>Entidades en ruta</span><b>${path.length} entidades</b><span>Relaciones activas</span><b>${activeEdges().length} relaciones</b><span>Fuente del escenario</span><b>Andina Pay · Demo</b></div></div><div class="soc-case-footer"><span class="mini-live">${state.verified?'Verificado en el modelo':'Investigación pendiente'}</span><button class="text-link" onclick="show('paths')">Investigar ↗</button></div>`
}

function socTimeline(){return `<div class="soc-timeline">${state.logs.slice(0,4).map(l=>`<div class="soc-timeline-item"><time datetime="${esc(l.time)}">${shortTime(l.time)}</time><i aria-hidden="true"></i><div><b>${esc(auditTitle(l.event))}</b><small>${esc(l.detail)}</small></div></div>`).join('')}${state.logs.length===1?`<div class="soc-timeline-item"><time>Ahora</time><i aria-hidden="true"></i><div><b>Lista para investigar</b><small>Explora el grafo y sus evidencias.</small></div></div>`:''}</div>`}

function socFeed(){
  const priorityOrder=['Crítica','Alta','Media','Baja','Resuelto'];
  const filtered=findings.filter(f=>socFeedFilter==='all'||prioritized(f)==='Crítica')
    .sort((first,second)=>priorityOrder.indexOf(prioritized(first))-priorityOrder.indexOf(prioritized(second)));
  return `<div class="soc-tabs" aria-label="Filtrar inteligencia"><button class="${socFeedFilter==='all'?'active':''}" aria-pressed="${socFeedFilter==='all'}" onclick="setSocFeed('all')">Todos los hallazgos</button><button class="${socFeedFilter==='critical'?'active':''}" aria-pressed="${socFeedFilter==='critical'}" onclick="setSocFeed('critical')">Prioridad crítica</button></div><div class="soc-feed">${filtered.map(f=>{const p=prioritized(f);const tone=p==='Crítica'?'critical':p==='Alta'?'warning':p==='Resuelto'?'resolved':'';return `<button class="soc-feed-item" onclick="openFinding('${f[0]}')"><span class="soc-feed-icon ${tone}">${ico(p==='Resuelto'?'remediation':f[0]==='F-003'?'identities':'findings')}</span><span class="soc-feed-copy"><b>${esc(f[1])}</b><small>${esc(f[2])} · ${f[0]}</small></span><span class="soc-feed-priority">${p}</span></button>`}).join('')||'<div class="empty">No quedan hallazgos de prioridad crítica.</div>'}</div>`
}

function socEntities(){
  const shown=[...assets].filter(a=>a.type!=='Exposición').sort((a,b)=>(b.critical==='Crítica')-(a.critical==='Crítica')).slice(0,5);
  return `<div class="tablewrap soc-entities"><table><thead><tr><th>Entidad</th><th>Tipo</th><th>Criticidad</th><th>Rel.</th></tr></thead><tbody>${shown.map(a=>`<tr><td><button class="soc-entity-name" onclick="selectNode('${a.id}')">${ico(nodeStyle[a.type][0])}${esc(a.name)}</button></td><td>${a.type}</td><td>${sev(a.critical)}</td><td>${activeEdges().filter(e=>e[0]===a.id||e[1]===a.id).length}</td></tr>`).join('')}</tbody></table></div>`
}

function socWorkflow(){
  return `<div class="soc-progress"><div class="soc-progress-step done"><i>✓</i>Propuesta</div><div class="soc-progress-step ${state.approved?'done':'active'}"><i>${state.approved?'✓':'2'}</i>Aprobación</div><div class="soc-progress-step ${state.verified?'done':state.approved?'active':''}"><i>${state.verified?'✓':'3'}</i>Verificación</div><div class="soc-progress-step ${state.verified?'done':''}"><i>${state.verified?'✓':'4'}</i>Evidencia</div></div><div class="soc-next"><h4>Plan de acción · R-001</h4><div class="soc-check done"><i>✓</i><span>Identificar el permiso de lectura amplio</span></div><div class="soc-check ${state.approved?'done':''}"><i>✓</i><span>Aprobar la remediación del escenario</span></div><div class="soc-check ${state.verified?'done':''}"><i>✓</i><span>Simular el cambio y verificar la ruta</span></div></div><div class="soc-workflow-actions"><button onclick="show('remediation')">${ico('remediation')} Revisar plan</button><button class="primary" onclick="${state.verified?"show('audit')":state.approved?"action('verify')":"action('approve')"}">${state.verified?'Ver evidencia ↗':state.approved?'Simular y verificar →':'Aprobar acción demo →'}</button></div>`
}

function overview(){
  const active=paths().length;
  const openFindings=findings.filter(f=>prioritized(f)!=='Resuelto').length;
  const metrics=[
    ['Fuentes importadas',state.imports.length,'integrations'],
    ['Activos del escenario',assets.length,'assets'],
    ['Hallazgos abiertos',openFindings,'findings'],
    ['Rutas a datos críticos',active,'paths'],
    ['Verificaciones',state.verified?1:0,'verification']
  ];
  return `<div class="workspace-overview">
    <div class="heading"><div><h2>Inicio</h2><p>Escenario de prueba · Andina Pay</p></div></div>
    <div class="workspace-metrics">
      <button type="button" class="workspace-metric" onclick="show('paths')"><span>Nivel de riesgo</span><strong data-risk="${active?'elevated':'controlled'}">${active?'Elevado':'Controlado'}</strong></button>
      ${metrics.map(([label,value,view])=>`<button type="button" class="workspace-metric" onclick="show('${view}')"><span>${label}</span><strong>${value}</strong></button>`).join('')}
    </div>
    <div class="workspace-main-grid">
      ${panel('Prioridades con contexto',socFeed(),'<button class="text-link" onclick="show(\'findings\')">Ver hallazgos</button>')}
      ${panel('Actividad reciente',socTimeline(),'<button class="text-link" onclick="show(\'audit\')">Ver evidencia</button>')}
    </div>
    <div class="workspace-visuals">
      ${panel('Superficie de exposición',socExposure())}
      ${panel('Grafo de entidades',socEntityGraph())}
    </div>
    <div class="workspace-context-grid">
      ${panel('Ruta AP-001',socCase(),badge(active?'Activa':'Verificada',active?'red':'green'))}
      ${panel('Entidades de interés',socEntities(),`<button type="button" class="text-link" onclick="show('assets')">Ver inventario</button>`)}
      ${panel('Flujo de remediación',socWorkflow(),badge(state.verified?'Verificado':'En curso',state.verified?'green':''))}
    </div>
  </div>`
}
