const $=x=>document.getElementById(x);const esc=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const sessionRequired=Boolean(document.querySelector('meta[name="pacifics-access"]'));let allowedActions=[];let assets=[{id:'A-01',name:'Internet',type:'Exposición',owner:'External',critical:'Media',source:'Inventario demo'},{id:'A-02',name:'api-pagos-staging',type:'API',owner:'Payments',critical:'Alta',source:'AWS demo'},{id:'A-03',name:'app-payments',type:'Aplicación',owner:'Payments',critical:'Alta',source:'Tenable demo'},{id:'A-04',name:'svc-payment',type:'Identidad',owner:'IAM',critical:'Alta',source:'AWS demo'},{id:'A-05',name:'payment-read-role',type:'Rol',owner:'IAM',critical:'Alta',source:'AWS demo'},{id:'A-06',name:'transactions-backup',type:'Datos',owner:'Data',critical:'Crítica',source:'AWS demo'},{id:'A-07',name:'internal-reports',type:'Aplicación',owner:'Analytics',critical:'Media',source:'Inventario demo'}];const findings=[['F-001','Endpoint con autenticación débil','api-pagos-staging','Alta','Alta','Informe de prueba ficticio'],['F-002','Dependencia desactualizada','app-payments','Media','Crítica','Tenable demo'],['F-003','Permisos de lectura amplios','payment-read-role','Alta','Crítica','AWS IAM demo'],['F-004','Configuración de registros incompleta','internal-reports','Media','Media','Inventario demo']];const edges=[['A-01','A-02','expuesto a','Inventario demo'],['A-02','A-03','ejecuta','Tenable demo'],['A-03','A-04','usa','AWS demo'],['A-04','A-05','asume','AWS IAM demo'],['A-05','A-06','lee','Política IAM ficticia']];const sources=[['AWS','Inventario e IAM'],['Tenable','Vulnerabilidades'],['Red Team','Hallazgos estructurados'],['SIEM / EDR','Eventos y detecciones']];const initial=()=>({approved:false,verified:false,imports:[],logs:[{time:new Date().toISOString(),event:'DEMO_INITIALIZED',detail:'Conjunto ficticio Andina Pay cargado'}]});let state=initial(),live=false,page='overview',selected='A-03';if(!sessionRequired){try{state=JSON.parse(localStorage.getItem('pacifics-demo-v1'))||initial()}catch(e){}}
function activeEdges(){return edges.filter(e=>!(state.verified&&e[0]==='A-05'&&e[1]==='A-06'))}function paths(){const result=[];const walk=(node,trail)=>{if(node==='A-06'){result.push(trail);return}for(const e of activeEdges())if(e[0]===node&&!trail.includes(e[1]))walk(e[1],[...trail,e[1]])};walk('A-01',['A-01']);return result}function log(event,detail){state.logs.unshift({time:new Date().toISOString(),event,detail})}function save(){if(sessionRequired)return;try{localStorage.setItem('pacifics-demo-v1',JSON.stringify(state))}catch(e){}}async function initialize(){
  if(!sessionRequired)return;
  try{
    const response=await fetch('/api/state',{cache:'no-store'});
    if(response.status===401){location.replace('/login');return}
    if(!response.ok)throw Error('No se pudo cargar la consola.');
    state=await response.json();
    assets=state.inventory;
    allowedActions=state.permissions;
    live=true;
    startConsole();
  }catch(error){$('landing').textContent=error.message}
}function notify(m){$('toast').textContent=m;$('toast').classList.remove('hidden');setTimeout(()=>$('toast').classList.add('hidden'),3000)}async function legacyAction(type,value,details={}){try{if(sessionRequired&&!allowedActions.includes(type))throw Error('Tu rol no permite esta acción');if(live){const r=await fetch('/api/action',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({type,value,...details})});if(r.status===401){location.replace('/login');return false}const result=await r.json();if(!r.ok)throw Error(result.error||'Acción rechazada');state=result;if(details.revision){show(page);return true}}else{if(type==='approve'){if(state.approved)throw Error('Ya aprobada');state.approved=true;log('APPROVAL','Acción de demo aprobada')}else if(type==='verify'){if(!state.approved||state.verified)throw Error('Acción no disponible');state.verified=true;log('VERIFY','Permiso ficticio eliminado; ruta reevaluada')}else if(type==='import'){if(!sources.some(s=>s[0]===value))throw Error('Fuente inválida');state.imports=[...new Set([...state.imports,value])];log('IMPORT_DEMO',value+' · conjunto ficticio')}else if(type==='reset'){state=initial()}else throw Error('Acción inválida');save()}show(page);notify(type==='verify'?'Verificación simulada completada':type==='approve'?'Aprobación registrada':type==='reset'?'Demo restablecida':'Fuente ficticia importada');return true}catch(e){notify(e.message);return false}}
const nav=[['INTELLIGENCE',[['overview','◈','Overview'],['graph','⌬','Context Graph'],['paths','⇢','Attack Paths'],['findings','⚑','Vulnerabilities'],['assets','▤','Assets'],['identities','♙','Identities & IAM'],['cloud','☁','Cloud Security']]],['OPERATIONS',[['remediation','✓','Remediation'],['integrations','⊕','Integrations'],['audit','≡','Audit Logs']]]];$('sidenav').innerHTML=nav.map(([g,items])=>`<div class="navlabel">${g}</div>${items.map(([id,ic,label])=>`<button id="n-${id}" class="sidebtn" onclick="show('${id}')"><span>${ic}</span>${label}</button>`).join('')}`).join('');function openApp(){$('landing').style.display='none';$('app').style.display='grid';show('overview');window.scrollTo(0,0)}function heading(title,desc,act=''){return `<div class="heading"><div><div class="eyebrow">Pacifics / Security console</div><h2>${title}</h2><p>${desc}</p></div>${act}</div>`}function badge(t,c=''){return `<span class="badge ${c}">${esc(t)}</span>`}function sev(s){return badge(s,s==='Crítica'?'red':s==='Alta'?'amber':s==='Media'?'':'green')}function panel(title,body,extra=''){return `<section class="panel"><div class="panelhead"><h3>${title}</h3>${extra}</div>${body}</section>`}function table(headers,rows,search=true){return `<div class="tablewrap">${search?'<div class="toolbar"><input id="filter" placeholder="Buscar en esta vista…" oninput="filterTable(this.value)"><small>Datos de demostración</small></div>':''}<table><thead><tr>${headers.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody id="rows">${rows.map(row=>`<tr>${row.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`}function filterTable(v){document.querySelectorAll('#rows tr').forEach(t=>t.hidden=!t.textContent.toLowerCase().includes(v.toLowerCase()))}function kpi(t,n,sub,c=''){return `<div class="kpi"><small>${t}</small><div class="num ${c}">${n}</div><div class="tag">${sub}</div></div>`}
function graph(){const coords={'A-01':[70,155],'A-02':[205,155],'A-03':[350,155],'A-04':[350,58],'A-05':[505,58],'A-06':[505,155],'A-07':[205,260]};return `<div class="graphbg"><svg viewBox="0 0 590 320" role="img" aria-label="Grafo de relaciones ficticias"><defs><marker id="arrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6z" fill="#40bcea"/></marker></defs>${activeEdges().map(e=>{const [x,y]=coords[e[0]],[a,b]=coords[e[1]],dx=a-x,dy=b-y,angle=Math.atan2(dy,dx),ux=Math.cos(angle),uy=Math.sin(angle),pad=Math.abs(dx)>Math.abs(dy)?58:27;return `<line x1="${x+ux*pad}" y1="${y+uy*pad}" x2="${a-ux*(pad+5)}" y2="${b-uy*(pad+5)}" stroke="#40bcea" stroke-width="1.8" marker-end="url(#arrow)" class="dash"/><text x="${(x+a)/2+(dx===0?10:0)}" y="${(y+b)/2-8}" fill="#9dbbd0" text-anchor="middle" font-size="9">${e[2]}</text>`}).join('')}${assets.map(a=>{let [x,y]=coords[a.id],danger=a.id==='A-06',active=selected===a.id;return `<g data-node="${a.id}" onclick="selectNode('${a.id}')" tabindex="0" role="button" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();selectNode('${a.id}')}" aria-label="${esc(a.name)}"><rect x="${x-58}" y="${y-25}" width="116" height="50" rx="9" fill="${active?'#164063':danger?'#361f2d':'#11263b'}" stroke="${active?'#59d4ff':danger?'#e46c83':'#34607f'}" stroke-width="${active?2:1}"/><text x="${x}" y="${y-3}" fill="#e6f1ff" font-size="${a.name.length>15?9:11}" font-weight="600" text-anchor="middle">${esc(a.name)}</text><text x="${x}" y="${y+13}" fill="#9bb1c9" font-size="10" text-anchor="middle">${a.type}</text></g>`}).join('')}</svg></div><div class="legend"><span class="accent">● Relación respaldada por datos ficticios</span><span class="red">● Activo crítico</span><span>Selecciona un nodo para ver detalle</span></div>`}function selectNode(id){selected=id;show('graph')}function detail(){const a=assets.find(a=>a.id===selected)||assets[0];return `<div class="panelbody"><div class="eyebrow">${a.type} · ${a.id}</div><h3 style="margin:8px 0 12px">${a.name}</h3><p>Responsable: ${a.owner}</p><p>Fuente: ${a.source}</p><p>Criticidad: ${sev(a.critical)}</p><hr style="border:0;border-top:1px solid var(--line);margin:16px 0"><b>Relaciones</b>${activeEdges().filter(e=>e.includes(a.id)).map(e=>`<div class="riskrow"><small>${e[2]} · ${e[3]}</small><p>${assets.find(a=>a.id===e[0]).name} → ${assets.find(a=>a.id===e[1]).name}</p></div>`).join('')||'<p>Sin relaciones activas.</p>'}</div>`}function riskcard(){return `<div class="panelbody"><div class="riskrow">${state.verified?badge('RUTA INTERRUMPIDA','green'):badge('PRIORIDAD CRÍTICA','red')}<b>Exposición a datos de transacciones</b><p>${state.verified?'La arista de acceso fue retirada del modelo ficticio.':'Una cadena de relaciones conecta exposición pública con datos críticos.'}</p><button onclick="show('paths')">Ver evidencia →</button></div><div class="riskrow"><b>Hallazgos contextuales</b><p>La dependencia de severidad media cambia de prioridad al analizar el entorno.</p><button onclick="show('findings')">Explorar hallazgos →</button></div></div>`}function graphPanel(){return panel('Security Context Graph',graph(),badge('ANDINA PAY'))}function overview(){return heading('Security Overview','Andina Pay · Estado del conjunto de demostración','<button class="primary" onclick="show(\'integrations\')">Importar fuente demo +</button>')+`<div class="kpis">${kpi('Activos modelados',assets.length,'Inventario ficticio')}${kpi('Hallazgos',findings.length,'Contexto disponible')}${kpi('Rutas activas',paths().length,'Derivadas del grafo',paths().length?'red':'green')}${kpi('Verificaciones',state.verified?1:0,'Simulación local','green')}</div><div class="split">${graphPanel()}${panel('Risk intelligence',riskcard())}</div>${panel('Hallazgos priorizados',table(['ID','Hallazgo','Activo','Severidad','Prioridad'],findings.slice(0,3).map(f=>[f[0],f[1],f[2],sev(f[3]),sev(state.verified&&f[0]==='F-002'?'Media':state.verified&&f[0]==='F-003'?'Resuelto':f[4])]),false))}`}
function pathsView(){return heading('Attack Path Intelligence','Rutas hipotéticas con trazabilidad · no son pruebas de explotación')+`<div class="notice">${state.verified?'El recorrido ya no encuentra conexión entre el origen y el dato crítico en este modelo. Esto no demuestra seguridad real.':'Una ruta plausible fue calculada a partir de las relaciones ficticias. Revisa el origen de cada arista.'}</div>${graphPanel()}<div style="height:14px"></div>${panel('Evidencia por relación',table(['Origen','Relación','Destino','Evidencia'],activeEdges().map(e=>[assets.find(a=>a.id===e[0]).name,e[2],assets.find(a=>a.id===e[1]).name,e[3]]),false))}<div style="margin:16px 0"><button class="primary" onclick="show('remediation')">Revisar acción de reducción de riesgo →</button></div>`}
function remediation(){return heading('Remediate & Verify','Flujo de aprobación y verificación simulada')+`<div class="split">${panel('Acción propuesta · R-001',`<div class="panelbody"><div>${state.verified?badge('VERIFICADO EN DEMO','green'):state.approved?badge('APROBADO','green'):badge('PENDIENTE','amber')}</div><h3 style="margin:12px 0">Restringir el permiso ficticio de lectura</h3><p>La acción modifica únicamente el conjunto de datos local. No se conecta a AWS ni modifica infraestructura.</p><div class="flowrow"><span>1 · Propuesta</span>→<span>2 · Aprobación</span>→<span>3 · Reevaluación</span></div><div class="actions"><button class="primary" ${state.approved?'disabled':''} onclick="action('approve')">Aprobar acción demo</button><button ${!state.approved||state.verified?'disabled':''} onclick="action('verify')">Simular y verificar</button></div></div>`)}${panel('Resultado de reevaluación',`<div class="panelbody"><small>Rutas al activo crítico</small><div style="font-size:38px;font-weight:700;margin:10px 0">1 → <span class="${state.verified?'green':'red'}">${paths().length}</span></div><div class="bar"><span style="width:${paths().length*100}%;background:var(--red)"></span></div><p>${state.verified?'La relación ficticia de lectura fue eliminada; el algoritmo ya no encuentra una ruta al destino.':'La ruta sigue presente hasta la aprobación y verificación.'}</p></div>`)}</div>${graphPanel()}`}
function integrations(){
  return heading('Fuentes de datos','Muestras del escenario de Andina Pay')+
    `<div class="notice">Fuentes del escenario de prueba. Las muestras cargan datos ficticios.</div><div class="sourcegrid">${sources.map(s=>`<div class="card"><div class="glyph">⊕</div><h3>${s[0]}</h3><p>${s[1]}</p><p style="margin:10px 0">${badge(state.imports.includes(s[0])?'IMPORTADO DEMO':'NO CONECTADO',state.imports.includes(s[0])?'green':'')}</p><button ${state.imports.includes(s[0])?'disabled':''} onclick="action('import',${esc(JSON.stringify(s[0]))})">Importar muestra</button></div>`).join('')}</div>`;
}
function show(id){page=id;document.querySelectorAll('.sidebtn').forEach(n=>n.classList.remove('active'));$('n-'+id)?.classList.add('active');$('sidebar').classList.remove('open');$('crumb').textContent=nav.flatMap(n=>n[1]).find(n=>n[0]===id)?.[2]||id;let html='';switch(id){case'overview':html=overview();break;case'graph':html=heading('Security Context Graph','Entidades, aristas y evidencias seleccionables')+`<div class="split graph-inspector">${graphPanel()}${panel('Detalle de entidad',detail())}</div>`;break;case'paths':html=pathsView();break;case'findings':html=heading('Vulnerability Intelligence','Priorización de ejemplo basada en el contexto')+panel('Hallazgos',table(['ID','Hallazgo','Activo','Severidad','Prioridad contextual','Fuente'],findings.map(f=>[f[0],f[1],f[2],sev(f[3]),sev(state.verified&&f[0]==='F-002'?'Media':state.verified&&f[0]==='F-003'?'Resuelto':f[4]),f[5]])));break;case'assets':case'identities':case'cloud':{const list=id==='assets'?assets:id==='identities'?assets.filter(a=>['Identidad','Rol'].includes(a.type)):assets.filter(a=>['API','Datos','Rol'].includes(a.type));html=heading(id==='assets'?'Asset Intelligence':id==='identities'?'Identity & Permission Context':'Cloud Security Context','Inventario ficticio · visión contextual')+panel('Entidades',table(['ID','Nombre','Tipo','Responsable','Criticidad','Fuente'],list.map(a=>[a.id,`<button onclick="selectNode('${a.id}')">${a.name}</button>`,a.type,a.owner,sev(a.critical),a.source])));break}case'remediation':html=remediation();break;case'integrations':html=integrations();break;case'audit':html=heading('Audit Logs','Registro de acciones de demostración')+panel('Eventos',table(['Fecha ISO','Evento','Detalle'],state.logs.map(l=>[esc(l.time),esc(l.event),esc(l.detail)])));break;}$('content').innerHTML=html;redrawNav();window.scrollTo(0,0)}
const iconPaths={overview:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',graph:'<circle cx="12" cy="12" r="3"/><circle cx="5" cy="5" r="2"/><circle cx="19" cy="5" r="2"/><circle cx="5" cy="19" r="2"/><circle cx="19" cy="19" r="2"/><path d="m7 7 3 3m4 4 3 3m0-10-3 3m-4 4-3 3"/>',paths:'<circle cx="5" cy="19" r="2"/><circle cx="19" cy="5" r="2"/><path d="M7 19h5a4 4 0 0 0 4-4V9m-4 4 4-4 4 4"/>',findings:'<path d="M12 3 2 20h20L12 3Zm0 6v5m0 3v.1"/>',assets:'<rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><path d="M7 7.5h.1M7 16.5h.1m4-9h6m-6 9h6"/>',identities:'<circle cx="12" cy="8" r="3"/><path d="M5 21v-2a7 7 0 0 1 14 0v2M2 12h3m14 0h3"/>',cloud:'<path d="M6 17a4 4 0 1 1 1-8 6 6 0 0 1 11 2 3 3 0 0 1 0 6Z"/>',remediation:'<path d="M12 3 4 6v6c0 5 3 8 8 10 5-2 8-5 8-10V6l-8-3Zm-4 9 3 3 5-6"/>',integrations:'<path d="M8 3v5m8-5v5M6 8h12v3a6 6 0 0 1-12 0V8Zm6 9v4"/>',future:'<path d="m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5L12 2Z"/>',audit:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 8h8m-8 4h8m-8 4h5"/>',backend:'<path d="m8 6-6 6 6 6m8-12 6 6-6 6m-3-15-2 18"/>',search:'<circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/>',external:'<path d="M13 4h7v7m0-7L10 14m7-1v7H4V7h7"/>',data:'<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 4 16 4 16 0V5M4 12c0 4 16 4 16 0"/>',key:'<circle cx="8" cy="8" r="4"/><path d="m11 11 9 9m-4-4 3-3m-6 0 3-3"/>',api:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18m-13 4-3 2 3 2m8-4 3 2-3 2"/>',globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c-5 5-5 13 0 18m0-18c5 5 5 13 0 18"/>'};
function ico(k){return `<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconPaths[k]||iconPaths.graph}</svg>`}
const nodeStyle={ 'Exposición':['globe','#74baff'],'API':['api','#66d4fd'],'Aplicación':['assets','#9eafff'],'Identidad':['identities','#b7a7f8'],'Rol':['key','#f5c17c'],'Datos':['data','#ff8798']};let graphZoom=1,graphPathOnly=false;
function redrawNav(){for(const [id] of nav.flatMap(n=>n[1])){const n=$('n-'+id);n.querySelector('span').innerHTML=ico(id);if(id==='paths'&&paths().length){n.querySelector('.count')?.remove();n.insertAdjacentHTML('beforeend',`<span class="count">${paths().length}</span>`)}else n.querySelector('.count')?.remove()}}
function searchOpen(){$('search-layer').classList.remove('hidden');$('global-search').value='';searchRender('');$('global-search').focus()}
function searchClose(){$('search-layer').classList.add('hidden');$('search-label').closest('button').focus()}
function searchRender(q){const items=[...nav.flatMap(n=>n[1]).map(([id,ic,t])=>({title:t,kind:'Vista',go:`show('${id}')`,icon:id})),...assets.map(a=>({title:a.name,kind:a.type,go:`selectNode('${a.id}')`,icon:'assets'})),...findings.map(f=>({title:f[1],kind:f[0],go:`show('findings');document.getElementById('filter').value='${f[0]}';filterTable('${f[0]}')`,icon:'findings'}))];$('search-results').innerHTML=items.filter(x=>(x.title+' '+x.kind).toLowerCase().includes(q.toLowerCase())).slice(0,15).map(x=>`<button onclick="searchClose();${x.go}"><span>${ico(x.icon)} &nbsp; ${esc(x.title)}</span><small>${esc(x.kind)}</small></button>`).join('')||'<div class="empty">No se encontraron resultados</div>'}
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&$('app').style.display==='grid'){e.preventDefault();searchOpen()}if(e.key==='Escape'&&!$('search-layer').classList.contains('hidden'))searchClose()});$('search-label').innerHTML=ico('search')+' Buscar';
function kpi(t,n,sub,c=''){let key=t.includes('Activos')?'assets':t.includes('Hallazgos')?'findings':t.includes('Rutas')?'paths':t.includes('Verific')?'remediation':'backend';return `<div class="kpi"><div class="kpi-head"><small>${t}</small><span class="kpi-icon ${c}">${ico(key)}</span></div><div class="num ${c}">${n}</div><div class="tag">${sub}</div></div>`}
function graph(){const coords={'A-01':[102,78],'A-02':[365,78],'A-03':[630,78],'A-04':[630,235],'A-05':[365,235],'A-06':[102,235],'A-07':[365,385]};const connected=new Set(paths().flat());const present=assets.filter(a=>!graphPathOnly||a.id!=='A-07');return `<div class="graphbar"><span><span class="dot"></span>${present.length} entidades · ${activeEdges().length} relaciones <span style="color:#6c879e">/ Modelo ficticio</span></span><div class="actions" style="gap:5px"><button onclick="togglePathOnly()">${graphPathOnly?'Todos los nodos':'Ruta inicial'}</button><button aria-label="Alejar" onclick="changeZoom(-.2)">−</button><button aria-label="Restablecer zoom" onclick="changeZoom(0)">${Math.round(graphZoom*100)}%</button><button aria-label="Acercar" onclick="changeZoom(.2)">+</button></div></div><div class="graphbg" id="graph-canvas"><svg style="width:${graphZoom*100}%" viewBox="0 0 732 ${graphPathOnly?320:450}" role="img" aria-label="Grafo de relaciones de Andina Pay"><defs><marker id="p-arrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6Z" fill="#ee8290"/></marker><marker id="g-arrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6Z" fill="#6b9abc"/></marker></defs>${activeEdges().map(e=>{const [x,y]=coords[e[0]],[a,b]=coords[e[1]],dx=a-x,dy=b-y,ux=Math.sign(dx),uy=Math.sign(dy),hazard=connected.has(e[0])&&connected.has(e[1]),color=hazard?'#ee8290':'#6b9abc';const x1=x+ux*87,y1=y+uy*34,x2=a-ux*93,y2=b-uy*40;return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="1.8" marker-end="url(#${hazard?'p':'g'}-arrow)"/><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" opacity=".6" stroke-width="2.4" class="dash"/><text x="${(x+a)/2+(dx===0?12:0)}" y="${(y+b)/2-9}" fill="#a9b9cc" text-anchor="${dx===0?'start':'middle'}" font-size="10">${e[2]}</text>`}).join('')}${state.verified?'<line x1="278" y1="235" x2="195" y2="235" stroke="#59d8a9" stroke-dasharray="4 6" opacity=".7"/><text x="234" y="223" text-anchor="middle" fill="#59d8a9" font-size="10">✕ interrumpida</text>':''}${present.map(a=>{const [x,y]=coords[a.id], [ic,color]=nodeStyle[a.type],danger=a.id==='A-06',active=selected===a.id;return `<g class="graph-node" data-node="${a.id}" onclick="selectNode('${a.id}')" tabindex="0" role="button" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();selectNode('${a.id}')}" aria-label="${esc(a.name)}"><rect x="${x-86}" y="${y-32}" width="172" height="64" rx="9" fill="${active?'#173a52':danger?'#2b2230':'#162438'}" stroke="${active?'#63d8ff':danger?'#d8788b':'#354d65'}" stroke-width="${active?2:1}"/><rect x="${x-75}" y="${y-20}" width="28" height="28" rx="6" fill="${color}" opacity=".14"/><svg x="${x-70}" y="${y-15}" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round">${iconPaths[ic]}</svg><text x="${x-41}" y="${y-7}" fill="${color}" font-size="9.5" font-weight="600">${a.type.toUpperCase()}</text><text x="${x-41}" y="${y+9}" fill="#edf4fc" font-size="${a.name.length>18?9.3:11}" font-weight="600">${esc(a.name)}</text><circle cx="${x+75}" cy="${y-22}" r="3" fill="${danger?'#ff8593':'#65a8d3'}"/></g>`}).join('')}</svg></div><div class="legend"><span><i style="background:#ee8290"></i>Ruta de riesgo activa</span><span><i style="background:#6b9abc"></i>Relación del modelo</span><span><i style="background:#59d8a9"></i>Relación interrumpida</span><span>Selecciona un nodo para investigar</span></div>`}
function changeZoom(d){graphZoom=d===0?1:Math.min(1.8,Math.max(.8,Math.round((graphZoom+d)*10)/10));show(page)}function togglePathOnly(){graphPathOnly=!graphPathOnly;show(page)}
function graphPanel(){return panel('Security Context Graph <span class="sub">Visualización de entidades y relaciones de riesgo</span>',graph(),page==='graph'?badge('INTERACTIVO'):`<button onclick="show('graph')" style="font-size:11px">Explorar grafo ↗</button>`)}
function detail(){const a=assets.find(a=>a.id===selected)||assets[0];const [ic,c]=nodeStyle[a.type];return `<div class="panelbody"><div class="detail-type"><div class="kpi-icon" style="color:${c}">${ico(ic)}</div><div><small>${a.type} · ${a.id}</small><h3>${a.name}</h3></div></div><div class="facts"><div><small>Responsable</small><b>${a.owner}</b></div><div><small>Criticidad</small>${sev(a.critical)}</div><div style="grid-column:1/-1"><small>Fuente de evidencia</small><b>${a.source}</b></div></div><h3 style="font-size:13px">Relaciones activas (${activeEdges().filter(e=>e.includes(a.id)).length})</h3><div class="detail-links">${activeEdges().filter(e=>e.includes(a.id)).map(e=>{const other=assets.find(x=>x.id===(e[0]===a.id?e[1]:e[0]));return `<div class="riskrow"><b>${e[2]} · ${other.name}</b><small>${e[3]}</small><br><button onclick="selectNode('${other.id}')">Inspeccionar entidad ↗</button></div>`}).join('')||'<p>Sin relaciones activas.</p>'}</div><h3 style="font-size:13px;margin-top:18px">Hallazgos relacionados</h3>${findings.filter(f=>f[2]===a.name).map(f=>`<div class="riskrow">${sev(prioritized(f))}<b>${esc(f[1])}</b><small>${f[5]}</small></div>`).join('')||'<p style="margin-top:8px">Sin hallazgos asociados.</p>'}</div>`}
function riskcard(){const n=paths().length;return `<div class="panelbody"><div class="risk-score ${n?'':'clear'}"><div class="score">${n?'01':'00'}</div><div><b>${n?'Ruta crítica abierta':'Ruta interrumpida'}</b><small>Resultado del modelo de demostración</small></div></div><div class="riskrow"><div>${badge(n?'CRÍTICA':'VERIFICADO EN DEMO',n?'red':'green')} <small>AP-001</small></div><b>Exposición de datos de transacciones</b><p>${n?'La cadena relaciona un servicio público con un activo de datos crítico.':'La relación de lectura se retiró del grafo ficticio.'}</p><div class="progress-pills" style="margin-top:10px"><span class="badge">5 relaciones iniciales</span><span class="badge">6 entidades en ruta</span></div><button onclick="show('paths')">Investigar ruta ↗</button></div><div class="riskrow"><b>Acción recomendada</b><p>Revisar y restringir el permiso ficticio de lectura con aprobación humana.</p><button onclick="show('remediation')">Abrir remediación →</button></div></div>`}
function workflow(){return `<div class="workflow-mini">${[['Connect','Fuentes'],['Correlate','Entidades'],['Discover','Rutas'],['Prioritize','Impacto'],['Verify','Remediación']].map((p,i)=>`<div class="phase ${i===4&&state.verified?'active':i===2&&!state.verified?'active':''}"><i>0${i+1}</i><div><b>${p[0]}</b><small>${p[1]}</small></div></div>`).join('')}</div>`}
function prioritized(f){return state.verified&&f[0]==='F-002'?'Media':state.verified&&f[0]==='F-003'?'Resuelto':f[4]}
function overview(){return heading('Security Overview','Andina Pay / Postura de seguridad · Datos de demostración','<button class="primary" onclick="show(\'integrations\')">'+ico('integrations')+' &nbsp; Importar fuente</button>')+`<div class="kpis">${kpi('Activos modelados',assets.length,'Inventario unificado · demo')}${kpi('Hallazgos',findings.length,'Evidencia correlacionada')}${kpi('Rutas activas',paths().length,'Rutas derivadas del modelo',paths().length?'red':'green')}${kpi('Verificaciones',state.verified?1:0,'Validaciones simuladas','green')}</div>${workflow()}<div class="split">${graphPanel()}${panel('Prioridad de riesgo <span class="sub">Qué investigar primero</span>',riskcard(),'<span class="badge">DEMO</span>')}</div>${panel('Hallazgos priorizados <span class="sub">La prioridad contextual puede diferir de la severidad técnica</span>',table(['Hallazgo','Activo','Severidad','Prioridad'],findings.map(f=>[`<span class="row-title">${esc(f[1])}</span><span class="row-sub">${f[0]} · ${f[5]}</span>`,f[2],sev(f[3]),sev(prioritized(f))]),false),'<button onclick="show(\'findings\')" style="font-size:11px">Ver todos ↗</button>')}`}
function pathsView(){return heading('Attack Path Intelligence','Investiga relaciones de riesgo con evidencia por eslabón',`<button class="primary" onclick="show('remediation')">${ico('remediation')} &nbsp; Revisar remediación</button>`)+`<div class="notice">${state.verified?'En el modelo ficticio, la ruta ya no alcanza el destino. Esto no demuestra que un sistema real sea seguro.':'AP-001 es una hipótesis calculada a partir de relaciones ficticias, no una prueba de explotación.'}</div><div class="split">${graphPanel()}${panel('Investigación · AP-001',riskcard())}</div>${panel('Trazabilidad de evidencia',table(['Origen','Relación','Destino','Fuente de evidencia'],activeEdges().map(e=>[assets.find(a=>a.id===e[0]).name,e[2],assets.find(a=>a.id===e[1]).name,e[3]]),false))}`}
function remediation(){return heading('Remediation & Verify','Supervisión humana, aprobación y reevaluación del escenario ficticio')+`<div class="split">${panel('Plan de remediación · R-001',`<div class="panelbody">${badge(state.verified?'VERIFICADO EN DEMO':state.approved?'APROBADO':'PENDIENTE DE APROBACIÓN',state.approved?'green':'amber')}<h3 style="font-size:19px;margin:14px 0 8px">Restringir el permiso ficticio de lectura</h3><p>Actúa únicamente sobre el modelo local. No hay conexiones a AWS ni cambios de infraestructura real.</p><div class="remediation-steps"><div class="done"><small>01 · Propuesta</small><b>Preparada</b></div><div class="${state.approved?'done':''}"><small>02 · Revisión humana</small><b>${state.approved?'Aprobada':'Pendiente'}</b></div><div class="${state.verified?'done':''}"><small>03 · Reevaluación</small><b>${state.verified?'Verificada':'Pendiente'}</b></div></div><div class="actions"><button class="primary" ${state.approved?'disabled':''} onclick="action('approve')">Aprobar acción demo</button><button ${!state.approved||state.verified?'disabled':''} onclick="action('verify')">Simular y verificar</button></div></div>`)}${panel('Impacto del cambio',`<div class="panelbody"><small>Rutas hacia el destino crítico</small><div style="font-size:44px;font-weight:740;margin:10px 0;letter-spacing:-.05em">1 → <span class="${state.verified?'green':'red'}">${paths().length}</span></div><div class="bar"><span style="width:${paths().length*100}%;background:var(--red)"></span></div><p>${state.verified?'La arista ficticia se eliminó y el recorrido ya no alcanza el activo crítico.':'La ruta permanece activa hasta completar la aprobación y la reevaluación.'}</p><button style="margin-top:15px" onclick="show('audit')">Ver auditoría ↗</button></div>`)}</div>${graphPanel()}`}
function table(headers,rows,search=true){return `<div class="tablewrap">${search?'<div class="toolbar"><input id="filter" aria-label="Buscar registros" placeholder="Buscar en esta vista…" oninput="filterTable(this.value)"><div style="display:flex;gap:8px;align-items:center"><small id="result-count">'+rows.length+' registros</small><button onclick="exportTable()" style="font-size:11px;padding:7px 10px">Exportar CSV ↓</button></div></div>':''}<table><thead><tr>${headers.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody id="rows">${rows.map(row=>`<tr>${row.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table><div id="empty-table" class="empty hidden">No hay resultados con este filtro.</div></div>`}
function filterTable(v){const trs=[...document.querySelectorAll('#rows tr')];trs.forEach(t=>t.hidden=!t.textContent.toLowerCase().includes(v.toLowerCase()));const count=trs.filter(t=>!t.hidden).length;if($('result-count'))$('result-count').textContent=count+' registros';$('empty-table')?.classList.toggle('hidden',!!count)}
function exportTable(){const table=$('rows')?.closest('table');if(!table)return;const csv=[...table.querySelectorAll('tr')].filter(t=>!t.hidden).map(t=>[...t.cells].map(c=>'"'+c.textContent.trim().replace(/"/g,'""')+'"').join(',')).join('\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));a.download='pacifics-'+page+'-demo.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}

/* SOC diagrams: the existing Andina Pay demonstration model, never live telemetry. */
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
    <div class="soc-exposure-metrics"><button onclick="show('assets')"><strong>${publicCount}</strong><span>Punto público</span></button><button onclick="selectNode('A-06')"><strong>${criticalCount}</strong><span>Destino crítico</span></button><button onclick="show('paths')"><strong class="${open?'red':'green'}">${paths().length}</strong><span>Ruta activa</span></button></div>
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


/* Cloud dashboard: every metric is derived from the original Andina Pay demo. */
let cloudComparisonMetric = 'paths';

function cloudOpenFinding(id) {
  v3OpenFindingQuery(id);
  v3OpenFindingDetail(id);
}

function cloudOpenAssets(query) {
  show('assets');
  const input = document.getElementById('filter');
  if (input) input.value = query;
  filterTable(query);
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
  const config = {
    paths: { label: 'Rutas activas', before: 1, after: paths().length, max: 1, unit: 'ruta', helper: state.verified ? 'La ruta al activo crítico se interrumpió en el modelo.' : 'La ruta sigue activa hasta verificar la remediación.' },
    edges: { label: 'Relaciones', before: edges.length, after: activeEdges().length, max: edges.length, unit: 'relaciones', helper: state.verified ? 'Se retiró la relación de lectura del modelo ficticio.' : 'Las cinco relaciones iniciales siguen presentes.' },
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
  const ranking = { 'Crítica': 0, 'Alta': 1, 'Media': 2, 'Baja': 3, 'Resuelto': 4 };
  const sortedFindings = [...findings].sort((a, b) => ranking[prioritized(a)] - ranking[prioritized(b)]);
  return `<div class="cloud-dashboard">
    <div class="cloud-heading"><div><div class="cloud-kicker">ANDINA PAY / CLOUD SECURITY</div><h2>Resumen cloud</h2><p>Visibilidad y contexto para priorizar la seguridad de tu entorno.</p></div><button type="button" class="cloud-snapshot" onclick="show('audit')">${ico('audit')}<span>Estado de la demo</span><span aria-hidden="true">↗</span></button></div>
    <div class="cloud-kpis">
      ${cloudKpi('Hallazgos abiertos', opened, `${findings.length - opened} resueltos en la demo`, 'findings', cloudMetricMarks(opened, findings.length), "v3OpenFindingQuery('status:open')")}
      ${cloudKpi('Prioridad crítica', critical, 'Según el contexto del modelo', 'paths', cloudMetricMarks(critical, findings.length), "v3OpenCriticalFindings()", 'cyan')}
      ${cloudKpi('Activos modelados', assets.length, 'Inventario unificado', 'assets', cloudMetricMarks(assets.length, assets.length), "show('assets')")}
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


/* PACIFICS V3: two workspaces share one permanent dark palette. */
let consoleView='soc',socFeedFilter='all';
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
function switchConsole(view){applyConsoleView(view);show(view==='cloud'?'cloud':'overview')}
function openApp(){$('landing').style.display='none';$('app').style.display='grid';show(consoleView==='cloud'?'cloud':'overview');window.scrollTo(0,0)}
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
    ['Verificaciones',state.verified?1:0,'remediation']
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
function show(id){
  page=id;
  if(id==='overview')applyConsoleView('soc');else if(id==='cloud')applyConsoleView('cloud');else applyConsoleView(consoleView);
  document.querySelectorAll('.sidebtn').forEach(n=>n.classList.remove('active'));
  $('n-'+id)?.classList.add('active');$('sidebar').classList.remove('open');
  const toggle=$('mobile-menu');if(toggle)toggle.setAttribute('aria-expanded','false');
  $('crumb').textContent=nav.flatMap(n=>n[1]).find(n=>n[0]===id)?.[2]||id;
  let html='';
  switch(id){
    case'overview':html=overview();break;
    case'cloud':html=cloudOverview();break;
    case'graph':html=heading('Security Context Graph','Entidades, relaciones y evidencias seleccionables')+`<div class="split graph-inspector">${graphPanel()}${panel('Detalle de entidad',detail())}</div>`;break;
    case'paths':html=pathsView();break;
    case'findings':html=heading('Vulnerability Intelligence','Hallazgos de Andina Pay ordenados con contexto')+panel('Hallazgos',table(['ID','Hallazgo','Activo','Severidad','Prioridad contextual','Fuente'],findings.map(f=>[f[0],f[1],f[2],sev(f[3]),sev(prioritized(f)),f[5]])));break;
    case'assets':case'identities':{
      const list=id==='assets'?assets:assets.filter(a=>['Identidad','Rol'].includes(a.type));
      html=heading(id==='assets'?'Asset Intelligence':'Identity & Permission Context','Inventario ficticio · Visión contextual')+panel('Entidades',table(['ID','Nombre','Tipo','Responsable','Criticidad','Fuente'],list.map(a=>[a.id,`<button onclick="selectNode('${a.id}')">${esc(a.name)}</button>`,a.type,a.owner,sev(a.critical),a.source])));break;
    }
    case'remediation':html=remediation();break;
    case'integrations':html=integrations();break;
    case'audit':html=heading('Registro de actividad','Historial de acciones del escenario de demostración')+panel('Eventos',table(['Fecha ISO','Evento','Detalle'],state.logs.map(l=>[esc(l.time),esc(l.event),esc(l.detail)])));break;
    default:html=overview();break;
  }
  $('content').innerHTML=html;redrawNav();window.scrollTo(0,0);
}
function toggleMobileMenu(){const isOpen=$('sidebar').classList.toggle('open');$('mobile-menu').setAttribute('aria-expanded',String(isOpen))}
function setupConsole(){
  const labels={overview:'Centro de operaciones',graph:'Grafo de contexto',paths:'Rutas de ataque',findings:'Vulnerabilidades',assets:'Activos',identities:'Identidades e IAM',cloud:'Cloud Security',remediation:'Remediación',integrations:'Integraciones',audit:'Registro de actividad'};
  nav[0][0]='INTELIGENCIA';nav[1][0]='OPERACIONES';
  for(const [,items] of nav)for(const item of items)item[2]=labels[item[0]]||item[2];
  $('sidenav').innerHTML=nav.map(([group,items])=>`<div class="navlabel">${group}</div>${items.map(([id,icon,label])=>`<button id="n-${id}" class="sidebtn" onclick="show('${id}')"><span>${ico(id)}</span>${label}</button>`).join('')}`).join('');
  $('search-label').innerHTML=ico('search')+'<span class="search-copy">Buscar activos, hallazgos…</span>';
  applyConsoleView(consoleView);
}


/* Pacifics investigation workspace — original demo entities and evidence only. */
let v3GraphFilter = 'all', v3GraphDepth = 0, v3GraphScale = 1;
let v3GraphPan = { x: 0, y: 0 }, v3GraphDrag = null;
let v3GraphPinned = null, v3GraphInspectorTab = 'summary';
const v3GraphTabs = [['summary','Resumen'],['evidence','Evidencia'],['relations','Relaciones'],['history','Historial']];
const v3GraphFilters = [['all','Todo el modelo'],['path','Ruta activa'],['iam','IAM'],['cloud','AWS'],['api','API']];

function v3GraphSelection() { return assets.find(a => a.id === selected) || assets[0]; }
function v3GraphInspected() { return assets.find(a => a.id === v3GraphPinned) || v3GraphSelection(); }
function v3GraphNearby(id, depth) {
  const found = new Set([id]);
  let frontier = [id];
  for (let d = 0; d < depth; d++) {
    const next = [];
    for (const node of frontier) for (const edge of activeEdges()) {
      const other = edge[0] === node ? edge[1] : edge[1] === node ? edge[0] : null;
      if (other && !found.has(other)) { found.add(other); next.push(other); }
    }
    frontier = next;
  }
  return found;
}
function v3GraphVisible() {
  const route = new Set(paths().flat());
  const nearby = v3GraphDepth ? v3GraphNearby(selected, v3GraphDepth) : null;
  return assets.filter(a => {
    const matched = v3GraphFilter === 'all' ||
      v3GraphFilter === 'path' && route.has(a.id) ||
      v3GraphFilter === 'iam' && ['Identidad','Rol'].includes(a.type) ||
      v3GraphFilter === 'cloud' && a.source.includes('AWS') ||
      v3GraphFilter === 'api' && a.type === 'API';
    return matched && (!nearby || nearby.has(a.id));
  });
}
function v3GraphRememberFocus() {
  const active = document.activeElement;
  if (!active || !document.getElementById('content')?.contains(active)) return null;
  const node = active.closest?.('[data-v3-node]');
  return node ? {node:node.getAttribute('data-v3-node')} : active.id ? {id:active.id} : null;
}
function v3GraphRestoreFocus(target) {
  if (!target) return;
  const element = target.id ? document.getElementById(target.id) :
    [...document.querySelectorAll('[data-v3-node]')].find(node => node.getAttribute('data-v3-node') === target.node);
  element?.focus({preventScroll:true});
}
function v3GraphRefresh(animateInspector = false) {
  if (page !== 'graph') { show('graph'); return; }
  const top = window.scrollY || 0, focus = v3GraphRememberFocus();
  const inspector = document.querySelector('.v3-entity-inspector');
  const inspectorBody = inspector?.querySelector('.v3-inspector-tabpanel');
  const keepInspector = !animateInspector && inspector?.querySelector('#v3-entity-id')?.value === v3GraphInspected().id &&
    inspectorBody?.getAttribute('aria-labelledby') === 'v3-inspector-tab-' + v3GraphInspectorTab;
  const inspectorScroll = inspectorBody?.scrollTop || 0;
  const inspectorFocus = keepInspector && inspector.contains(document.activeElement) ? document.activeElement : null;
  if (keepInspector) {
    inspector.classList.remove('v3-inspector-enter');
    inspectorBody.classList.remove('v3-inspector-tab-enter');
  }
  document.getElementById('content').innerHTML = investigationView(animateInspector);
  if (keepInspector) {
    document.querySelector('.v3-entity-inspector')?.replaceWith(inspector);
    inspectorBody.scrollTop = inspectorScroll;
    v3GraphUpdatePinNotice();
    inspectorFocus?.focus({preventScroll:true});
  }
  v3GraphRestoreFocus(focus);
  window.scrollTo(0, top);
}
function v3GraphReplaceInspector(animate = false) {
  const inspector = document.querySelector('.v3-entity-inspector');
  if (!inspector) return;
  const top = inspector.querySelector('.v3-inspector-tabpanel')?.scrollTop || 0;
  const focus = v3GraphRememberFocus();
  inspector.outerHTML = v3GraphInspector(animate);
  if (!animate) {
    const body = document.getElementById('v3-inspector-tabpanel');
    if (body) body.scrollTop = top;
  }
  v3GraphRestoreFocus(focus);
}
function v3GraphPinNotice() {
  if (!v3GraphPinned || selected === v3GraphPinned) return '';
  return `<div class="v3-pin-notice"><p>Seleccionada: <b>${esc(v3GraphSelection().name)}</b></p><button onclick="v3GraphFollowSelection()">Mostrar selección</button></div>`;
}
function v3GraphUpdatePinNotice() {
  const inspector = document.querySelector('.v3-entity-inspector');
  const pinButton = inspector?.querySelector('.v3-pin-button');
  if (pinButton) {
    pinButton.classList.toggle('is-pinned', Boolean(v3GraphPinned));
    pinButton.setAttribute('aria-pressed', String(Boolean(v3GraphPinned)));
    pinButton.setAttribute('aria-label', v3GraphPinned ? 'Desfijar inspector' : 'Fijar entidad en el inspector');
    if (pinButton.lastChild?.nodeType === 3) pinButton.lastChild.textContent = v3GraphPinned ? 'Fijado' : 'Fijar';
  }
  const notice = inspector?.querySelector('.v3-pin-notice');
  if (!v3GraphPinned || selected === v3GraphPinned) { notice?.remove(); return; }
  if (notice) {
    const name = notice.querySelector('b');
    if (name) name.textContent = v3GraphSelection().name;
  } else inspector?.querySelector('.v3-entity-id-row')?.insertAdjacentHTML('afterend', v3GraphPinNotice());
}
function v3GraphUpdateSelection() {
  for (const node of document.querySelectorAll('[data-v3-node]')) {
    const active = node.getAttribute('data-v3-node') === selected;
    node.classList.toggle('is-selected', active);
    node.setAttribute('aria-pressed', String(active));
  }
  let order = 0;
  for (const edge of document.querySelectorAll('[data-v3-edge]')) {
    const relevant = edge.dataset.v3Source === selected || edge.dataset.v3Target === selected;
    edge.classList.toggle('v3-edge-relevant', relevant);
    edge.classList.toggle('v3-edge-muted', !relevant);
    edge.style.setProperty('--v3-edge-delay', (relevant ? order++ * 70 : 0) + 'ms');
  }
}
function v3GraphAnimateSelection() {
  const svg = document.querySelector('.v3-graph-svg');
  if (!svg) return;
  svg.classList.remove('v3-selection-motion');
  void svg.getBoundingClientRect().width;
  svg.classList.add('v3-selection-motion');
}
function v3GraphOpenFiltered(filter = 'all', entityId) {
  v3GraphFilter = v3GraphFilters.some(([key]) => key === filter) ? filter : 'all';
  v3GraphDepth = 0;
  if (assets.some(a => a.id === entityId)) selected = entityId;
  show('graph');
}
function v3GraphSetFilter(filter) {
  if (!v3GraphFilters.some(([key]) => key === filter)) return;
  v3GraphFilter = filter;
  v3GraphRefresh();
  document.getElementById('v3-graph-filter-' + filter)?.focus();
}
function v3GraphSetDepth(value) {
  v3GraphDepth = Math.max(0, Math.min(3, Number(value) || 0));
  v3GraphRefresh();
  document.getElementById('v3-graph-depth')?.focus();
}
function v3InspectNode(id, replacePinned = false) {
  if (!assets.some(a => a.id === id)) return;
  const previousInspected = v3GraphInspected().id;
  const previousSelection = selected;
  const fromInspector = Boolean(document.activeElement?.closest?.('.v3-entity-inspector'));
  selected = id;
  if (replacePinned && v3GraphPinned) v3GraphPinned = id;
  const inspectorChanged = previousInspected !== v3GraphInspected().id;
  if (inspectorChanged) v3GraphInspectorTab = 'summary';
  const canUpdateCanvas = page === 'graph' && !v3GraphDepth &&
    document.querySelector('.v3-graph-svg') && !document.querySelector('.v3-selection-outside') &&
    v3GraphVisible().some(a => a.id === selected);
  if (canUpdateCanvas) {
    v3GraphUpdateSelection();
    if (inspectorChanged) v3GraphReplaceInspector(true);
    else if (v3GraphPinned) v3GraphUpdatePinNotice();
  } else v3GraphRefresh(inspectorChanged);
  if (previousSelection !== selected) v3GraphAnimateSelection();
  if (fromInspector && inspectorChanged) document.querySelector('.v3-entity-head h3')?.focus({preventScroll:true});
}
function v3GraphRevealSelected() { v3GraphFilter = 'all'; v3GraphDepth = 0; v3GraphRefresh(); }
function v3GraphPin() {
  const previous = v3GraphInspected().id;
  v3GraphPinned = v3GraphPinned ? null : selected;
  const changed = previous !== v3GraphInspected().id;
  if (changed) v3GraphInspectorTab = 'summary';
  v3GraphRefresh(changed);
}
function v3GraphFollowSelection() {
  v3GraphPinned = null; v3GraphInspectorTab = 'summary';
  v3GraphRefresh(true);
  document.querySelector('.v3-entity-head h3')?.focus({preventScroll:true});
}
function v3GraphSetTab(tab) {
  if (!v3GraphTabs.some(([id]) => id === tab)) return;
  if (tab === v3GraphInspectorTab) return;
  v3GraphInspectorTab = tab;
  const body = document.getElementById('v3-inspector-tabpanel'), entity = v3GraphInspected();
  if (!body) { v3GraphRefresh(); return; }
  for (const [key] of v3GraphTabs) {
    const button = document.getElementById('v3-inspector-tab-' + key);
    button?.setAttribute('aria-selected', String(tab === key));
    if (button) button.tabIndex = tab === key ? 0 : -1;
  }
  body.setAttribute('aria-labelledby', 'v3-inspector-tab-' + tab);
  body.innerHTML = v3GraphInspectorBody(entity, tab);
  body.scrollTop = 0;
  body.classList.remove('v3-inspector-tab-enter');
  void body.getBoundingClientRect().width;
  body.classList.add('v3-inspector-tab-enter');
  document.getElementById('v3-inspector-tab-' + tab)?.focus({preventScroll:true});
}
function v3GraphTabKey(event, tab) {
  const keys = ['ArrowRight','ArrowLeft','Home','End'];
  if (!keys.includes(event.key)) return;
  event.preventDefault();
  const index = v3GraphTabs.findIndex(([id]) => id === tab);
  const next = event.key === 'Home' ? 0 : event.key === 'End' ? v3GraphTabs.length - 1 :
    (index + (event.key === 'ArrowRight' ? 1 : -1) + v3GraphTabs.length) % v3GraphTabs.length;
  v3GraphSetTab(v3GraphTabs[next][0]);
}
async function v3GraphCopyId() {
  const id = v3GraphInspected().id;
  try {
    if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(id); notify('Identificador copiado: ' + id); return; }
  } catch (_) {}
  const field = document.getElementById('v3-entity-id');
  field?.focus(); field?.select();
  notify('Identificador seleccionado. Usa Ctrl+C o el menú Copiar.');
}
function v3GraphZoom(delta) {
  if (!delta) { v3GraphScale = 1; v3GraphPan = { x: 0, y: 0 }; }
  else v3GraphScale = Math.max(.6, Math.min(1.8, Math.round((v3GraphScale + delta) * 10) / 10));
  const layer = document.getElementById('v3-graph-layer');
  if (layer) layer.setAttribute('transform', v3GraphTransform());
  const label = document.getElementById('v3-graph-zoom-reset');
  if (label) label.textContent = Math.round(v3GraphScale * 100) + '%';
}
function v3GraphPanStart(event) {
  if (event.target.closest('[data-v3-node]') || event.button !== 0) return;
  const svg = event.currentTarget;
  const bounds = svg.getBoundingClientRect();
  v3GraphDrag = { id:event.pointerId, x:event.clientX, y:event.clientY, px:v3GraphPan.x, py:v3GraphPan.y, factor:Math.max(780 / bounds.width, 550 / bounds.height) };
  svg.setPointerCapture?.(event.pointerId);
}
function v3GraphPanMove(event) {
  if (!v3GraphDrag || event.pointerId !== v3GraphDrag.id) return;
  v3GraphPan.x = v3GraphDrag.px + (event.clientX - v3GraphDrag.x) * v3GraphDrag.factor;
  v3GraphPan.y = v3GraphDrag.py + (event.clientY - v3GraphDrag.y) * v3GraphDrag.factor;
  document.getElementById('v3-graph-layer')?.setAttribute('transform', v3GraphTransform());
}
function v3GraphPanEnd(event) {
  if (!v3GraphDrag || event.pointerId !== v3GraphDrag.id) return;
  v3GraphDrag = null;
  if (event.currentTarget.hasPointerCapture?.(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
}
function v3GraphTransform() { return `translate(${390 + v3GraphPan.x} ${275 + v3GraphPan.y}) scale(${v3GraphScale}) translate(-390 -275)`; }

function v3GraphIcon(key, x, y, size=24) {
  return `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconPaths[key] || iconPaths.graph}</svg>`;
}
function v3GraphCanvas(visible) {
  if (!visible.length) return `<div class="v3-graph-empty">${ico('graph')}<h3>${v3GraphFilter === 'path' && state.verified ? 'La ruta está interrumpida' : 'No hay entidades con estos filtros'}</h3><p>${v3GraphFilter === 'path' && state.verified ? 'La verificación retiró el permiso de lectura del modelo. Puedes explorar las relaciones restantes.' : 'Amplía el alcance o cambia el tipo de entidad.'}</p><button onclick="v3GraphRevealSelected()">Mostrar todo el modelo</button></div>`;
  const coords = {'A-01':[110,100],'A-02':[390,100],'A-03':[670,100],'A-04':[670,300],'A-05':[390,300],'A-06':[110,300],'A-07':[390,475]};
  const visual = {'Exposición':['globe','#6dcbd6'],'API':['api','#6ab9ed'],'Aplicación':['assets','#99a5e9'],'Identidad':['identities','#b5a0ef'],'Rol':['key','#dfbd7e'],'Datos':['data','#ef8fa2']};
  const ids = new Set(visible.map(a => a.id));
  const route = new Set(paths().flat());
  const links = activeEdges().filter(e => ids.has(e[0]) && ids.has(e[1]));
  let focusOrder = 0;
  const edgesMarkup = links.map((e, edgeIndex) => {
    const [x,y] = coords[e[0]], [tx,ty] = coords[e[1]];
    const vertical = x === tx, dx = Math.sign(tx-x), dy = Math.sign(ty-y);
    const sx = x + dx*92, sy = y+dy*38, ex = tx-dx*100, ey = ty-dy*45;
    const active = route.has(e[0]) && route.has(e[1]);
    const relevant = e[0] === selected || e[1] === selected;
    const delay = relevant ? focusOrder++ * 70 : 0;
    const labelX = (x+tx)/2+(vertical?-17:0), labelY = (y+ty)/2+(vertical?0:-12);
    const packets = [0, 1].map(packet => `<g class="v5-edge-packet" style="--v5-packet-delay:${-edgeIndex * 480 - packet * 1700}ms"><circle class="v5-packet-bloom" r="8"/><circle class="v5-packet-core" r="3"/><circle class="v5-packet-center" r="1.2"/></g>`).join('');
    return `<g data-v3-edge="${e[0]}-${e[1]}" data-v3-source="${e[0]}" data-v3-target="${e[1]}" class="v3-graph-edge ${active?'v3-edge-risk':''} ${relevant?'v3-edge-relevant':'v3-edge-muted'}" style="--v3-edge-delay:${delay}ms;--v5-travel-x:${ex-sx}px;--v5-travel-y:${ey-sy}px"><line class="v5-edge-aura" x1="${sx}" y1="${sy}" x2="${ex}" y2="${ey}" aria-hidden="true"/><line class="v3-edge-base-line" x1="${sx}" y1="${sy}" x2="${ex}" y2="${ey}" marker-end="url(#v3-${active?'risk':'context'}-arrow)"/><line class="v3-edge-focus-line" x1="${sx}" y1="${sy}" x2="${ex}" y2="${ey}" pathLength="1" marker-end="url(#v3-focus-arrow)" aria-hidden="true"/><line class="v4-edge-flow" x1="${sx}" y1="${sy}" x2="${ex}" y2="${ey}" aria-hidden="true"/><g class="v5-edge-packets" transform="translate(${sx} ${sy})" aria-hidden="true">${packets}</g><text x="${labelX}" y="${labelY}" text-anchor="${vertical?'end':'middle'}">${esc(e[2])}</text></g>`;
  }).join('');
  const nodesMarkup = visible.map((a, nodeIndex) => {
    const [x,y]=coords[a.id], [icon,color]=visual[a.type];
    const isSelected = selected===a.id, isPinned = v3GraphPinned===a.id;
    const connected = links.some(e => e[0] === a.id || e[1] === a.id);
    return `<g class="v3-graph-node ${isSelected?'is-selected':''} ${a.critical==='Crítica'?'is-critical':''}" data-v3-node="${a.id}" transform="translate(${x} ${y})" role="button" tabindex="0" aria-pressed="${isSelected}" aria-label="Inspeccionar ${esc(a.name)}, ${esc(a.type)}" onclick="v3InspectNode('${a.id}')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();v3InspectNode('${a.id}')}" style="--v3-entity-color:${color};--v5-node-delay:${-nodeIndex * 650}ms"><title>${esc(a.name)} · ${esc(a.type)} · Criticidad ${esc(a.critical)}</title><rect class="v4-node-halo" x="-94" y="-39" width="188" height="78" rx="12" aria-hidden="true"/><rect class="v3-node-surface" x="-91" y="-36" width="182" height="72" rx="10"/><path class="v5-node-accent" d="M-73-35H-40" aria-hidden="true"/>${connected?'<circle class="v5-node-signal" cx="-63.5" cy="-7.5" r="18" aria-hidden="true"/>':''}<rect class="v3-node-icon-bg" x="-79" y="-23" width="31" height="31" rx="7"/>${v3GraphIcon(icon,-74,-18,21)}<text class="v3-node-type" x="-38" y="-9">${esc(a.type)}</text><text class="v3-node-name" x="-79" y="25">${esc(a.name)}</text><text class="v3-node-id" x="78" y="-13" text-anchor="end">${a.id}</text><circle cx="84" cy="-29" r="4" class="v3-node-selected-dot"/>${isPinned?'<text class="v3-node-pin" x="78" y="23" text-anchor="end">●</text>':''}</g>`;
  }).join('');
  return `<svg class="v3-graph-svg" viewBox="0 0 780 550" role="group" aria-label="Grafo interactivo: ${visible.length} entidades y ${links.length} relaciones visibles" onpointerdown="v3GraphPanStart(event)" onpointermove="v3GraphPanMove(event)" onpointerup="v3GraphPanEnd(event)" onpointercancel="v3GraphPanEnd(event)"><defs><pattern id="v3-graph-dot-grid" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".7" fill="var(--v3-grid-dot)"/></pattern><marker id="v3-risk-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M1 1 7 4 1 7" fill="none" stroke="var(--v3-risk)" stroke-width="1.2"/></marker><marker id="v3-focus-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M1 1 7 4 1 7" fill="none" stroke="var(--v3-selected)" stroke-width="1.2"/></marker><marker id="v3-context-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M1 1 7 4 1 7" fill="none" stroke="var(--v3-context)" stroke-width="1.2"/></marker></defs><rect width="780" height="550" fill="url(#v3-graph-dot-grid)"/><g id="v3-graph-layer" transform="${v3GraphTransform()}">${edgesMarkup}${nodesMarkup}</g></svg>`;
}

function v3GraphEvidence(a) {
  const records = [{kind:'Inventario',title:a.name,source:a.source,detail:`${a.type} · Responsable: ${a.owner} · Criticidad: ${a.critical}`}];
  for (const f of findings.filter(f=>f[2]===a.name)) records.push({kind:'Hallazgo '+f[0],title:f[1],source:f[5],detail:`Severidad: ${f[3]} · Prioridad contextual: ${prioritized(f)}`});
  for (const e of activeEdges().filter(e=>e[0]===a.id||e[1]===a.id)) records.push({kind:'Relación',title:`${assets.find(n=>n.id===e[0]).name} · ${e[2]} · ${assets.find(n=>n.id===e[1]).name}`,source:e[3],detail:'Relación definida en el conjunto de demostración.'});
  return records;
}
function v3GraphInspectorSummary(a) {
  const localFindings = findings.filter(f=>f[2]===a.name);
  const related = activeEdges().filter(e=>e[0]===a.id||e[1]===a.id);
  return `<dl class="v3-entity-facts"><div><dt>Responsable</dt><dd>${esc(a.owner)}</dd></div><div><dt>Criticidad</dt><dd>${sev(a.critical)}</dd></div><div><dt>Fuente</dt><dd>${esc(a.source)}</dd></div><div><dt>Relaciones activas</dt><dd>${related.length}</dd></div></dl><div class="v3-inspector-section-head"><h4>Hallazgos relacionados</h4><span>${localFindings.length}</span></div>${localFindings.map(f=>`<button class="v3-entity-finding" onclick="${typeof openFinding==='function'?'openFinding':'cloudOpenFinding'}('${f[0]}')"><span>${sev(prioritized(f))}<small>${f[0]}</small></span><b>${esc(f[1])}</b><small>${esc(f[5])}</small></button>`).join('')||'<p class="v3-inspector-empty">No hay hallazgos asociados a esta entidad.</p>'}<div class="v3-entity-context"><span>${ico('graph')}</span><p>${a.id==='A-07'?'Esta entidad está aislada en el modelo actual.':state.verified&&['A-05','A-06'].includes(a.id)?'La verificación interrumpió la relación de lectura entre el rol y el destino crítico.':v3GraphRouteContains(a.id)?'Esta entidad forma parte de la ruta activa AP-001. Consulta la evidencia antes de decidir.':'No forma parte de una ruta activa al destino crítico.'}</p></div>`;
}
function v3GraphRouteContains(id) { return paths().some(route=>route.includes(id)); }
function v3GraphInspectorEvidence(a) {
  return `<div class="v3-evidence-intro"><b>${v3GraphEvidence(a).length} registros de evidencia</b><p>Fuentes del escenario de demostración.</p></div>${v3GraphEvidence(a).map((item,i)=>`<details class="v3-evidence-record" ${i===0?'open':''}><summary><span>${ico(item.kind.startsWith('Hallazgo')?'findings':item.kind==='Relación'?'graph':'assets')}</span><div><b>${esc(item.kind)}</b><small>${esc(item.source)}</small></div><i aria-hidden="true">+</i></summary><div class="v3-evidence-detail"><strong>${esc(item.title)}</strong><p>${esc(item.detail)}</p><span class="v3-demo-label">Evidencia de demo</span></div></details>`).join('')}`;
}
function v3GraphInspectorRelations(a) {
  const relations=activeEdges().filter(e=>e[0]===a.id||e[1]===a.id);
  return `<div class="v3-evidence-intro"><b>${relations.length} relaciones activas</b><p>Cada conexión conserva su fuente.</p></div>${relations.map(e=>{const outgoing=e[0]===a.id, other=assets.find(n=>n.id===(outgoing?e[1]:e[0]));return `<button class="v3-related-entity" onclick="v3InspectNode('${other.id}',true)"><span class="v3-related-icon">${ico((nodeStyle[other.type]||['graph'])[0])}</span><span><small>${outgoing?'Salida':'Entrada'} · ${esc(e[2])}</small><b>${esc(other.name)}</b><small>${esc(e[3])}</small></span></button>`}).join('')||'<p class="v3-inspector-empty">No hay relaciones activas para esta entidad.</p>'}`;
}
function v3GraphInspectorHistory() {
  return `<div class="v3-evidence-intro"><b>Actividad del escenario</b><p>Registro local de revisión y remediación.</p></div><div class="v3-entity-history">${state.logs.slice(0,8).map(l=>{const date=new Date(l.time);const when=Number.isNaN(date.getTime())?l.time:date.toLocaleString('es-PE',{dateStyle:'short',timeStyle:'short'});return `<article><i aria-hidden="true"></i><div><b>${esc(typeof auditTitle==='function'?auditTitle(l.event):l.event)}</b><p>${esc(l.detail)}</p><time datetime="${esc(l.time)}">${esc(when)}</time></div></article>`}).join('')}</div><button class="v3-inspector-log-link" onclick="show('audit')">Abrir registro completo</button>`;
}
function v3GraphInspectorBody(a, tab) {
  return tab==='evidence'?v3GraphInspectorEvidence(a):tab==='relations'?v3GraphInspectorRelations(a):tab==='history'?v3GraphInspectorHistory():v3GraphInspectorSummary(a);
}
function v3GraphInspector(animate = false) {
  const a=v3GraphInspected(), [icon,color]=nodeStyle[a.type]||['graph','#6ac8ed'];
  const tab=v3GraphInspectorTab;
  const body=v3GraphInspectorBody(a, tab);
  return `<aside class="v3-entity-inspector ${animate?'v3-inspector-enter':''}" aria-label="Inspector contextual de entidad"><div class="v3-inspector-topline"><span>CONTEXT INSPECTOR</span><button id="v3-pin-inspector" class="v3-pin-button ${v3GraphPinned?'is-pinned':''}" aria-pressed="${Boolean(v3GraphPinned)}" onclick="v3GraphPin()" aria-label="${v3GraphPinned?'Desfijar inspector':'Fijar entidad en el inspector'}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="m8 3 8 0-1 6 4 4v2H5v-2l4-4-1-6Zm4 12v7"/></svg>${v3GraphPinned?'Fijado':'Fijar'}</button></div><div class="v3-entity-head"><span class="v3-entity-avatar" style="--v3-entity-color:${color}">${ico(icon)}</span><div><small>${esc(a.type)}</small><h3 tabindex="-1">${esc(a.name)}</h3></div></div><div class="v3-entity-id-row"><label for="v3-entity-id">ID</label><input id="v3-entity-id" readonly value="${a.id}" aria-label="Identificador de la entidad"><button onclick="v3GraphCopyId()" aria-label="Copiar identificador ${a.id}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V4H4v12h4"/></svg>Copiar</button><span class="v3-demo-label">Demo</span></div>${v3GraphPinNotice()}<div class="v3-inspector-tabs" role="tablist" aria-label="Información de la entidad">${v3GraphTabs.map(([key,label])=>`<button id="v3-inspector-tab-${key}" role="tab" aria-selected="${tab===key}" aria-controls="v3-inspector-tabpanel" tabindex="${tab===key?0:-1}" onclick="v3GraphSetTab('${key}')" onkeydown="v3GraphTabKey(event,'${key}')">${label}</button>`).join('')}</div><div class="v3-inspector-tabpanel" id="v3-inspector-tabpanel" role="tabpanel" aria-labelledby="v3-inspector-tab-${tab}" tabindex="0">${body}</div><div class="v3-inspector-actions"><button class="primary" onclick="show('decisions')">Revisar decisión HITL</button><button onclick="show('simulation')">Simular cambio</button></div></aside>`;
}

function investigationView(animateInspector = true) {
  const visible=v3GraphVisible(), ids=new Set(visible.map(a=>a.id));
  const linkCount=activeEdges().filter(e=>ids.has(e[0])&&ids.has(e[1])).length;
  const selection=v3GraphSelection();
  return `<section class="v3-investigation"><div class="v3-investigation-heading"><div><span class="v3-section-kicker">INVESTIGATION WORKSPACE</span><h2>Security Context Graph</h2><p>Conecta entidades, revisa la evidencia y decide con contexto.</p></div><button class="v3-case-pill" onclick="show('paths')"><span class="${paths().length?'red':'green'}">${ico('paths')}</span><span>AP-001 <small>${paths().length?'Ruta crítica activa':'Ruta interrumpida'}</small></span></button></div>${v3FindingGraphBanner()}<div class="v3-graph-workspace"><div class="v3-graph-main"><section class="v3-graph-card"><div class="v3-graph-topline"><div><b>Andina Pay</b><span>Modelo de demostración</span></div><span class="v3-graph-count">${visible.length} / ${assets.length} entidades</span></div><div class="v3-graph-filters" role="group" aria-label="Filtrar entidades del grafo">${v3GraphFilters.map(([key,label])=>`<button id="v3-graph-filter-${key}" class="${v3GraphFilter===key?'active':''}" aria-pressed="${v3GraphFilter===key}" onclick="v3GraphSetFilter('${key}')">${label}</button>`).join('')}</div><div class="v3-graph-toolbar"><label for="v3-graph-depth">Alcance<select id="v3-graph-depth" onchange="v3GraphSetDepth(this.value)" aria-label="Profundidad desde la entidad seleccionada">${[[0,'Todo el modelo'],[1,'1 salto'],[2,'2 saltos'],[3,'3 saltos']].map(([n,label])=>`<option value="${n}" ${v3GraphDepth===n?'selected':''}>${label}</option>`).join('')}</select></label><div class="v3-graph-zoom" role="group" aria-label="Zoom del grafo"><button id="v3-graph-zoom-out" onclick="v3GraphZoom(-.2)" aria-label="Alejar grafo">−</button><button id="v3-graph-zoom-reset" onclick="v3GraphZoom(0)" aria-label="Recentrar grafo y restablecer zoom">${Math.round(v3GraphScale*100)}%</button><button id="v3-graph-zoom-in" onclick="v3GraphZoom(.2)" aria-label="Acercar grafo">+</button></div></div>${v3GraphDepth?`<div class="v3-scope-caption">Hasta ${v3GraphDepth} ${v3GraphDepth===1?'salto':'saltos'} desde <b>${esc(selection.name)}</b></div>`:''}${!ids.has(selected)&&visible.length?'<div class="v3-selection-outside">La selección está fuera del filtro. <button onclick="v3GraphRevealSelected()">Mostrarla en el grafo</button></div>':''}<div class="v3-graph-viewport">${v3GraphCanvas(visible)}</div><div class="v3-graph-legend"><span><i class="v3-legend-risk"></i>Ruta activa</span><span><i class="v3-legend-context"></i>Relación del modelo</span><span><i class="v3-legend-selection"></i>Selección</span><span class="v4-flow-label" title="Representación animada de las relaciones del modelo; no muestra tráfico real."><i aria-hidden="true"></i>Flujo visual · Demo</span><span>${linkCount} relaciones visibles</span></div><div class="v3-graph-hint">Arrastra el lienzo para desplazarlo. Selecciona una entidad para destacar sus relaciones e inspeccionarla.</div></section><section class="v3-route-evidence"><span class="v3-route-evidence-icon">${ico('remediation')}</span><div><h3>De la evidencia a la decisión</h3><p>${state.verified?'El permiso de lectura fue retirado del modelo. Consulta el resultado y su historial.':'La ruta conecta exposición pública, una aplicación y permisos IAM con datos críticos.'}</p></div><button onclick="show('decisions')">Revisar AP-001</button></section></div>${v3GraphInspector(animateInspector)}</div></section>`;
}


/* HITL and local what-if evaluation. These views use the existing demo model. */
let v3Simulation = {status:'idle',removeRead:true,step:0,job:0,result:null,error:''};
let v3DecisionMotion = null, v3VerificationBusy = false;
function v3HitlFocus(id){const target=document.getElementById(id);if(target&&!target.disabled)target.focus({preventScroll:true});}
function v3DecisionFeedback(){
  const banner=document.getElementById('v3-decision-feedback');
  const live=document.getElementById('v3-hitl-live');
  if(!banner||!live)return;
  const message=banner.dataset.message;
  setTimeout(()=>{if(page==='decisions'&&live.isConnected&&live.textContent!==message)live.textContent=message;},0);
}
function v3DecisionConfirmation(motion){return `<div id="v3-hitl-live" class="v3-hitl-sr" role="status" aria-live="polite" aria-atomic="true"></div>${motion?`<div id="v3-decision-feedback" class="v3-decision-feedback v3-feedback-${motion.tone}" data-message="${esc(motion.message)}" aria-hidden="true"><span>${ico(motion.tone==='danger'?'findings':motion.tone==='success'?'remediation':'audit')}</span><div><b>${esc(motion.message)}</b><small>Decisión registrada en el historial del escenario.</small></div></div>`:''}`;}


function v3DecisionState(){
  if(!state.decision || typeof state.decision!=='object'){
    state.decision={status:state.approved?'approved':'pending',reason:'',evidenceRevision:1,approvedRevision:state.approved?1:null,history:[],executionRecorded:false};
  }
  const d=state.decision;
  if(!['pending','approved','rejected','awaiting_evidence'].includes(d.status))d.status='pending';
  if(!Number.isInteger(d.evidenceRevision)||d.evidenceRevision<1)d.evidenceRevision=1;
  if(!Array.isArray(d.history))d.history=[];
  if(typeof d.reason!=='string')d.reason='';
  if(d.status==='approved'&&d.approvedRevision!==d.evidenceRevision){d.status='pending';state.approved=false;}
  if(d.status!=='approved'&&!state.verified)state.approved=false;
  return d;
}

function v3DecisionLabel(){
  if(state.verified)return ['Verificado en demo','success'];
  return {pending:['Pendiente de revisión','warning'],approved:['Aprobado · sin ejecutar','success'],rejected:['Rechazado','danger'],awaiting_evidence:['Esperando evidencia','warning']}[v3DecisionState().status];
}

function v3DecisionBadge(changed=false){const [label,tone]=v3DecisionLabel();return `<span class="v3-status v3-status-${tone}${changed?' v3-status-changed':''}">${label}</span>`;}
function v3CanExecuteDecision(){const d=v3DecisionState();return (!sessionRequired||allowedActions.includes('verify'))&&!state.verified&&state.approved===true&&d.status==='approved'&&d.approvedRevision===d.evidenceRevision;}
function v3DecisionHistory(event,title,note){const d=v3DecisionState();d.history.unshift({at:new Date().toISOString(),event,title,note,revision:d.evidenceRevision,actor:'Analista demo'});log(event,`${title} · Revisión ${d.evidenceRevision}${note?' · '+note:''}`);}
function v3Reason(explicit){return String(explicit===undefined?(document.getElementById('v3-decision-reason')?.value||''):explicit).trim().slice(0,2000);}
function v3ReasonRequired(reason){if(reason)return true;const input=document.getElementById('v3-decision-reason');if(input){input.setAttribute('aria-invalid','true');input.focus();}const err=document.getElementById('v3-reason-error');if(err)err.textContent='Añade un motivo para registrar esta decisión.';notify('Añade un motivo para continuar.');return false;}
function v3DecisionRefresh(message,focusId){
  const wasHere=page==='decisions',scroll=typeof window!=='undefined'?window.scrollY:0;
  const d=v3DecisionState(),[,tone]=v3DecisionLabel();
  v3DecisionMotion={at:d.history[0]?.at,message:message||d.history[0]?.title||'Revisión actualizada',tone};
  save();show('decisions');
  if(wasHere&&typeof window!=='undefined')window.scrollTo(0,scroll);
  v3HitlFocus(focusId||(!wasHere?'v3-decision-title':d.status==='pending'?'v3-review-ack':d.status==='approved'?'v3-decision-verify':'v3-decision-reopen'));
  v3DecisionFeedback();
}

async function v3ServerDecision(type,note,reviewed=false){
  if(v3DecisionBusy)return false;
  v3DecisionBusy=true;
  try{
    const saved=await legacyAction(type,note,{revision:v3DecisionState().evidenceRevision,reviewed});
    if(saved&&page==='decisions')v3HitlFocus('v3-decision-title');
    return saved;
  }finally{v3DecisionBusy=false;}
}
let v3DecisionBusy=false;

function v3ApproveDecision(reviewed){
  const d=v3DecisionState();
  if(state.verified){notify('La propuesta ya fue verificada en la demo.');return false;}
  if(d.status!=='pending'){notify('Reabre la revisión antes de aprobar.');return false;}
  const acknowledged=reviewed===undefined?document.getElementById('v3-review-ack')?.checked:reviewed;
  if(!acknowledged){notify('Confirma que revisaste el alcance y la evidencia.');document.getElementById('v3-review-ack')?.focus();return false;}
  if(sessionRequired)return v3ServerDecision('approve',v3Reason(),true);
  d.status='approved';d.reason=v3Reason();d.approvedRevision=d.evidenceRevision;state.approved=true;
  v3DecisionHistory('HITL_APPROVED','Propuesta aprobada',d.reason||'Alcance y evidencia revisados. Ejecución pendiente.');
  v3DecisionRefresh('Aprobación registrada. La ejecución sigue pendiente.');return true;
}

function v3RejectDecision(reason){
  const d=v3DecisionState();if(state.verified){notify('Esta propuesta ya se verificó.');return false;}
  const note=v3Reason(reason);if(!v3ReasonRequired(note))return false;
  if(sessionRequired)return v3ServerDecision('reject',note);
  d.status='rejected';d.reason=note;d.approvedRevision=null;state.approved=false;
  v3DecisionHistory('HITL_REJECTED','Propuesta rechazada',note);v3DecisionRefresh('Propuesta rechazada. La ejecución queda bloqueada.');return true;
}

function v3RequestEvidence(reason){
  const d=v3DecisionState();if(state.verified){notify('Esta propuesta ya se verificó.');return false;}
  const note=v3Reason(reason);if(!v3ReasonRequired(note))return false;
  if(sessionRequired)return v3ServerDecision('request-evidence',note);
  d.status='awaiting_evidence';d.reason=note;d.approvedRevision=null;state.approved=false;
  v3DecisionHistory('HITL_EVIDENCE_REQUESTED','Evidencia solicitada',note);v3DecisionRefresh('Evidencia solicitada. La ejecución queda bloqueada.');return true;
}

function v3ReopenDecision(){
  const d=v3DecisionState();if(state.verified){notify('Esta propuesta ya se verificó.');return false;}
  if(sessionRequired)return v3ServerDecision('reopen');
  d.status='pending';d.approvedRevision=null;state.approved=false;
  v3DecisionHistory('HITL_REOPENED','Revisión reabierta','Se requiere una nueva decisión del analista.');v3DecisionRefresh();return true;
}

function v3RefreshEvidence(){
  const d=v3DecisionState();if(state.verified){notify('La revisión verificada se conserva en el historial.');return false;}
  if(sessionRequired)return v3ServerDecision('refresh-evidence');
  d.evidenceRevision+=1;d.status='pending';d.approvedRevision=null;state.approved=false;
  v3DecisionHistory('HITL_EVIDENCE_REVISED','Evidencia de prueba revisada','Nueva versión de la misma muestra ficticia. Cualquier aprobación anterior queda invalidada.');
  v3DecisionRefresh('Nueva revisión de evidencia. Revisa y decide de nuevo.','v3-decision-refresh');return true;
}

async function v3VerifyDecision(){
  if(v3VerificationBusy)return false;
  if(!v3CanExecuteDecision()){notify('Hace falta una aprobación vigente para aplicar la demo.');return false;}
  v3VerificationBusy=true;
  const trigger=document.getElementById('v3-decision-verify');if(trigger){trigger.disabled=true;trigger.setAttribute('aria-busy','true');}
  try{await action('verify');if(state.verified&&page==='decisions')v3HitlFocus('v3-decision-title');return state.verified===true;}
  finally{v3VerificationBusy=false;const button=document.getElementById('v3-decision-verify');if(button){button.disabled=!v3CanExecuteDecision();button.removeAttribute('aria-busy');}}
}

function v3AfterLegacyAction(type){
  if(type==='reset'){v3DecisionMotion=null;v3Simulation.job+=1;v3Simulation={status:'idle',removeRead:true,step:0,job:v3Simulation.job,result:null,error:''};return;}
  if(type==='verify'&&state.verified){const d=v3DecisionState();if(!d.executionRecorded){d.executionRecorded=true;v3DecisionHistory('HITL_VERIFIED','Cambio verificado en el modelo','La relación de lectura se retiró y la ruta ya no alcanza el destino crítico.');v3DecisionMotion={at:d.history[0]?.at,message:'Cambio verificado. La ruta ya no alcanza el activo crítico.',tone:'success'};save();}}
}

function v3FormatTime(value){return new Date(value).toLocaleString('es-PE',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'});}
function v3DecisionTimeline(changedAt){const d=v3DecisionState();return d.history.length?`<ol class="v3-history">${d.history.slice(0,8).map((h,i)=>`<li class="${i===0&&changedAt===h.at?'v3-history-new':''}"><span class="v3-history-dot" aria-hidden="true"></span><div><strong>${esc(h.title)}</strong><p>${esc(h.note)}</p><small>${esc(h.actor)} · Rev. ${h.revision} · <time datetime="${esc(h.at)}">${esc(v3FormatTime(h.at))}</time></small></div></li>`).join('')}</ol>`:'<div class="v3-history-empty">Todavía no hay decisiones registradas. La revisión de esta propuesta empieza aquí.</div>';}

function decisionCenterView(){
  const d=v3DecisionState();const canReview=!state.verified&&(!sessionRequired||allowedActions.includes('approve'));const pending=d.status==='pending';const motion=v3DecisionMotion;v3DecisionMotion=null;
  return `<div class="v3-hitl-page"><div class="heading"><div><div class="eyebrow">OPERACIONES / HUMAN-IN-THE-LOOP</div><h2 id="v3-decision-title" tabindex="-1">Centro de decisiones</h2><p>Revisa la evidencia y autoriza una acción sobre el modelo de demostración.</p></div><button onclick="show('simulation')">${ico('paths')} Simular impacto</button></div>
    ${v3DecisionConfirmation(motion)}<div class="v3-decision-layout"><div class="v3-decision-main"><section class="v3-work-card"><div class="v3-work-head"><div><span class="v3-overline">DEC-0042 · PLAN R-001</span><h3>Restringir el permiso de lectura</h3></div>${v3DecisionBadge(!!motion)}</div><div class="v3-plan-body"><p class="v3-plan-intro">La identidad de pagos alcanza un activo de datos crítico a través de un rol con permisos amplios.</p><div class="v3-resource-chain"><span>${ico('key')}<span><small>Rol afectado</small><b>payment-read-role</b></span></span><span class="v3-chain-connector" aria-hidden="true">${ico('paths')}</span><span>${ico('data')}<span><small>Destino crítico</small><b>transactions-backup</b></span></span></div><div class="v3-change-grid"><div><span class="v3-overline">CONFIGURACIÓN ACTUAL</span><code>payment-read-role <b>lee</b> transactions-backup</code><span class="v3-change-foot">${state.verified?'Relación retirada del modelo':'Relación presente en el grafo'}</span></div><div class="v3-change-proposed"><span class="v3-overline">CAMBIO PROPUESTO</span><code>Retirar la relación de lectura</code><span class="v3-change-foot">Alcance: un vínculo del escenario ficticio</span></div></div><div class="v3-review-facts"><div><small>Prioridad del hallazgo</small><b>${state.verified?'Resuelto en demo':'Crítica por contexto'}</b></div><div><small>Evidencia</small><b>Revisión ${d.evidenceRevision}</b></div><div><small>Rutas al destino</small><b>${paths().length} ${paths().length===1?'ruta activa':'rutas activas'}</b></div></div><div class="v3-evidence-block"><div class="v3-subhead"><h4>Evidencia para decidir</h4><button class="v3-quiet-button" ${!canReview?'disabled':''} id="v3-decision-refresh" onclick="if(event.detail<2)v3RefreshEvidence()">Actualizar muestra</button></div><button class="v3-evidence-row" onclick="selected='A-05';show('graph')"><span class="v3-evidence-symbol">${ico('identities')}</span><span><strong>F-003 · Permisos de lectura amplios</strong><small>AWS IAM demo · payment-read-role</small></span><span class="v3-evidence-tag">Hallazgo</span></button><button class="v3-evidence-row" onclick="show('paths')"><span class="v3-evidence-symbol">${ico('graph')}</span><span><strong>Rol y activo de datos relacionados</strong><small>Política IAM ficticia · evidencia del vínculo</small></span><span class="v3-evidence-tag">Relación</span></button><button class="v3-evidence-row" onclick="show('paths')"><span class="v3-evidence-symbol">${ico('paths')}</span><span><strong>AP-001 · Exposición hasta datos críticos</strong><small>Grafo de Andina Pay · ${state.verified?'ruta interrumpida':'5 vínculos en la ruta inicial'}</small></span><span class="v3-evidence-tag">Contexto</span></button></div><div class="v3-scope-note">${ico('remediation')} La aprobación autoriza únicamente este plan y esta revisión de evidencia. El impacto operativo real está pendiente de validar.</div></div></section><section class="v3-work-card"><div class="v3-work-head"><div><span class="v3-overline">TRAZABILIDAD</span><h3>Historial de decisiones</h3></div><button class="v3-quiet-button" onclick="show('audit')">Abrir auditoría</button></div>${v3DecisionTimeline(motion?.at)}</section></div>
    <aside class="v3-decision-review v3-work-card"><div class="v3-work-head"><div><span class="v3-overline">REVISIÓN HUMANA</span><h3>Tu decisión</h3></div>${ico('remediation')}</div><div class="v3-review-body"><div class="v3-review-assignee"><span class="v3-review-avatar">DA</span><div><b>Analista demo</b><small>Revisor del escenario</small></div></div>${d.reason?`<div class="v3-existing-note"><span>${d.status==='awaiting_evidence'?'Evidencia requerida':'Último comentario'}</span><p>${esc(d.reason)}</p></div>`:''}${state.verified?`<div class="v3-complete-state">${ico('remediation')}<h4>Verificación completada</h4><p>El modelo ya no encuentra una ruta al activo crítico. La evidencia de la decisión queda en el historial.</p><button onclick="show('graph')">Revisar grafo actualizado</button></div>`:`<label class="v3-field-label" for="v3-decision-reason">Comentario de revisión</label><textarea id="v3-decision-reason" class="v3-review-comment" maxlength="2000" rows="4" placeholder="Documenta el contexto, el motivo de rechazo o la evidencia que falta…" aria-describedby="v3-reason-error"></textarea><p id="v3-reason-error" class="v3-form-error" role="alert"></p><small class="v3-field-hint">Obligatorio para rechazar o solicitar evidencia.</small>${pending?`<label class="v3-acknowledge"><input id="v3-review-ack" type="checkbox"><span>Revisé el alcance y la evidencia de la revisión ${d.evidenceRevision}.</span></label><div class="v3-decision-buttons"><button class="primary" id="v3-decision-approve" ${canReview?'':'disabled'} onclick="if(event.detail<2)v3ApproveDecision()">${ico('remediation')} Aprobar propuesta</button><button id="v3-decision-request" ${canReview?'':'disabled'} onclick="if(event.detail<2)v3RequestEvidence()">Solicitar evidencia</button><button class="v3-danger-button" id="v3-decision-reject" ${canReview?'':'disabled'} onclick="if(event.detail<2)v3RejectDecision()">Rechazar propuesta</button></div>`:d.status==='approved'?`<div class="v3-approval-state">${ico('remediation')}<span>Aprobación vigente · revisión ${d.approvedRevision}</span></div><p class="v3-execute-copy">La aprobación está registrada. Puedes aplicar el cambio al modelo ficticio y reevaluar la ruta.</p><div class="v3-decision-buttons"><button class="primary" id="v3-decision-verify" onclick="if(event.detail<2)v3VerifyDecision()" ${v3CanExecuteDecision()?'':'disabled'}>Aplicar al modelo y verificar</button><button id="v3-decision-request" ${canReview?'':'disabled'} onclick="if(event.detail<2)v3RequestEvidence()">Solicitar más evidencia</button><button class="v3-danger-button" id="v3-decision-reject" ${canReview?'':'disabled'} onclick="if(event.detail<2)v3RejectDecision()">Revocar y rechazar</button></div>`:`<div class="v3-decision-held">${ico('audit')}<span>${d.status==='rejected'?'La propuesta está rechazada.':'La revisión espera evidencia adicional.'} La ejecución está bloqueada.</span></div><button class="v3-wide-button" id="v3-decision-reopen" ${canReview?'':'disabled'} onclick="if(event.detail<2)v3ReopenDecision()">Reabrir revisión</button>`}<div class="v3-local-note">DEMO LOCAL · Las acciones afectan al modelo de Andina Pay.</div>`}</div></aside></div></div>`;
}

function v3CountPaths(list){
  const nodeIds=new Set(assets.map(a=>a.id));if(!nodeIds.has('A-01')||!nodeIds.has('A-06'))throw Error('Faltan entidades necesarias para evaluar el escenario.');
  const result=[];function visit(node,trail){if(node==='A-06'){result.push(trail);return;}for(const e of list){if(!Array.isArray(e)||!nodeIds.has(e[0])||!nodeIds.has(e[1]))throw Error('El modelo contiene una relación no válida.');if(e[0]===node&&!trail.includes(e[1]))visit(e[1],[...trail,e[1]]);}}visit('A-01',['A-01']);return result;
}
function v3ModelSignature(){return JSON.stringify(activeEdges().map(e=>e.slice(0,4)));}
function v3SimulationStale(){return !!v3Simulation.result&&(v3Simulation.result.signature!==v3ModelSignature()||v3Simulation.result.revision!==v3DecisionState().evidenceRevision);}
function v3SimulationStage(){return ['Preparando escenario','Evaluando relaciones','Comparando resultados'][Math.min(2,v3Simulation.step)];}
function v3SimulationStatus(){return {idle:'Sin ejecutar',running:'Evaluando',ready:v3SimulationStale()?'Desactualizado':'Completado',cancelled:'Cancelado',error:'Error'}[v3Simulation.status];}
function v3SimulationAnnouncement(){
  if(v3Simulation.status==='running')return `Paso ${v3Simulation.step+1} de 3. ${v3SimulationStage()}. Evaluación local sobre una copia.`;
  if(v3Simulation.status==='ready')return `Simulación completada. ${v3Simulation.result.beforePaths} rutas actuales y ${v3Simulation.result.afterPaths} en el escenario. El modelo activo conserva su estado.`;
  return v3Simulation.status==='cancelled'?'Simulación cancelada. El modelo conserva su estado.':'';
}
function v3SimulationRefresh(){
  if(page!=='simulation')return;
  const output=document.getElementById('v3-simulation-output-body');
  if(!output){show('simulation');return;}
  const running=v3Simulation.status==='running';
  const pipeline=document.getElementById('v3-simulation-pipeline');if(pipeline)pipeline.innerHTML=v3SimulationPipeline();
  const status=document.getElementById('v3-simulation-status');if(status)status.textContent=v3SimulationStatus();
  const panel=document.getElementById('v3-simulation-output');if(panel)panel.setAttribute('aria-busy',String(running));
  const previousStatus=output.dataset.status;
  if(previousStatus!==v3Simulation.status||!running)output.innerHTML=v3SimulationResults(v3Simulation.status==='ready'&&previousStatus!=='ready');
  output.dataset.status=v3Simulation.status;
  const title=document.getElementById('v3-simulation-stage-title');if(title)title.textContent=v3SimulationStage();
  const progress=document.getElementById('v3-simulation-progress');
  if(progress){progress.setAttribute('aria-valuenow',String(v3Simulation.step));progress.setAttribute('aria-valuetext',`${v3Simulation.step} de 3 etapas completadas`);progress.style.setProperty('--v3-progress',`${v3Simulation.step/3*100}%`);}
  const counter=document.getElementById('v3-simulation-counter');if(counter)counter.textContent=`${v3Simulation.step} de 3 etapas completadas`;
  const option=document.getElementById('v3-simulation-remove');if(option){option.disabled=running;option.checked=v3Simulation.removeRead;}
  const run=document.getElementById('v3-simulation-run');if(run){run.disabled=running;run.innerHTML=ico('graph')+' '+(running?'Evaluando escenario':v3Simulation.status==='ready'?'Volver a simular':v3Simulation.status==='error'?'Reintentar':'Simular impacto');}
  const cancel=document.getElementById('v3-simulation-cancel');if(cancel){const hadFocus=document.activeElement===cancel;cancel.hidden=!running;if(!running&&hadFocus)v3HitlFocus('v3-simulation-run');}
  const live=document.getElementById('v3-simulation-live'),message=v3SimulationAnnouncement();if(live&&live.textContent!==message)live.textContent=message;
}
// The demo presents its real local operations in visible stages. Motion controls never pause calculation.
function v3SimulationYield(){
  const started=Date.now(),job=v3Simulation.job;
  return new Promise(resolve=>{
    const finishStage=()=>{
      if(job!==v3Simulation.job||Date.now()-started>=900){resolve();return;}
      setTimeout(finishStage,50);
    };
    setTimeout(finishStage,50);
  });
}
function v3SetSimulationRemove(checked){if(v3Simulation.status==='running')return;v3Simulation.removeRead=!!checked;v3Simulation.result=null;v3Simulation.status='idle';v3Simulation.error='';v3Simulation.step=0;v3SimulationRefresh();}
async function v3RunSimulation(){
  if(v3Simulation.status==='running')return false;
  const focusRun=['v3-simulation-run','v3-simulation-retry'].includes(document.activeElement?.id);
  const job=++v3Simulation.job;v3Simulation.status='running';v3Simulation.step=0;v3Simulation.error='';v3Simulation.result=null;v3SimulationRefresh();
  if(focusRun)v3HitlFocus('v3-simulation-cancel');
  try{
    await v3SimulationYield();if(job!==v3Simulation.job)return false;
    const before=activeEdges().map(e=>[...e]);const revision=v3DecisionState().evidenceRevision;const signature=JSON.stringify(before.map(e=>e.slice(0,4)));const removeRead=v3Simulation.removeRead;
    v3Simulation.step=1;v3SimulationRefresh();
    await v3SimulationYield();if(job!==v3Simulation.job)return false;
    const initialPaths=v3CountPaths(before);const after=removeRead?before.filter(e=>!(e[0]==='A-05'&&e[1]==='A-06')):before.map(e=>[...e]);const projectedPaths=v3CountPaths(after);
    v3Simulation.step=2;v3SimulationRefresh();
    await v3SimulationYield();if(job!==v3Simulation.job)return false;
    v3Simulation.result={at:new Date().toISOString(),revision,signature,before:before.length,after:after.length,beforePaths:initialPaths.length,afterPaths:projectedPaths.length,changed:before.length-after.length,initialPaths,projectedPaths,affected:before.length!==after.length?['A-05','A-06']:[]};v3Simulation.step=3;v3Simulation.status='ready';v3SimulationRefresh();return true;
  }catch(error){if(job!==v3Simulation.job)return false;v3Simulation.status='error';v3Simulation.error=String(error?.message||'No se pudo evaluar el modelo.');v3SimulationRefresh();return false;}
}
function v3CancelSimulation(){if(v3Simulation.status!=='running')return;v3Simulation.job+=1;v3Simulation.status='cancelled';v3Simulation.result=null;v3SimulationRefresh();}
function v3SubmitSimulation(){
  const r=v3Simulation.result;if(v3Simulation.status!=='ready'||!r||v3SimulationStale()){notify('Vuelve a simular el estado actual antes de enviar la propuesta.');return false;}
  if(!r.changed||state.verified){notify('El escenario no propone un cambio nuevo.');return false;}
  const d=v3DecisionState();d.status='pending';d.approvedRevision=null;d.reason='';d.sourceSimulation={at:r.at,revision:r.revision,beforePaths:r.beforePaths,afterPaths:r.afterPaths};state.approved=false;
  v3DecisionHistory('HITL_SIMULATION_SUBMITTED','Escenario enviado a revisión',`${r.beforePaths} ruta activa en el estado actual; ${r.afterPaths} en el escenario. Se requiere una nueva aprobación.`);v3DecisionRefresh('Propuesta enviada a revisión. Se requiere aprobación humana.');return true;
}
function v3SimulationPipeline(){
  const status=v3Simulation.status;
  return `<ol class="v3-simulation-pipeline">${['Preparando escenario','Evaluando relaciones','Comparando resultados'].map((title,i)=>`<li class="${v3Simulation.step>i?'is-done':status==='running'&&v3Simulation.step===i?'is-active':''}" ${status==='running'&&v3Simulation.step===i?'aria-current="step"':''}><span aria-hidden="true">${v3Simulation.step>i?ico('remediation'):ico(i===0?'assets':i===1?'graph':'paths')}</span><div><b>${title}</b><small>${v3Simulation.step>i?'Completado':status==='running'&&v3Simulation.step===i?'Evaluación local en curso':status==='cancelled'?'Cancelado':status==='error'?'Interrumpido':'Pendiente'}</small></div></li>`).join('')}</ol>`;
}
function v3ScenarioPath(label,count,removed){const ids=['A-01','A-02','A-03','A-04','A-05','A-06'];return `<div class="v3-scenario-path ${removed?'is-projected':''}"><div class="v3-scenario-path-title"><b>${label}</b><span class="v3-status ${count?'v3-status-danger':'v3-status-success'}">${count} ${count===1?'ruta activa':'rutas activas'}</span></div><div class="v3-path-chips">${ids.map((id,i)=>`<span class="${removed&&id==='A-06'?'is-isolated':''}">${ico(id==='A-01'?'globe':id==='A-05'?'key':id==='A-06'?'data':id==='A-04'?'identities':'assets')}<small>${esc(assets.find(a=>a.id===id)?.name||id)}</small></span>${i<ids.length-1?`<i class="${removed&&i===4?'is-cut':''}" aria-label="${removed&&i===4?'Relación retirada':'Relación'}">${removed&&i===4?'×':'—'}</i>`:''}`).join('')}</div></div>`;}
function v3SimulationResults(animate=false){
  const r=v3Simulation.result;const status=v3Simulation.status;
  if(status==='running')return `<div class="v3-simulation-placeholder v3-running-state"><div class="v3-loading-icon" aria-hidden="true">${ico('graph')}</div><h3 id="v3-simulation-stage-title">${v3SimulationStage()}</h3><p>Demo visual de evaluación local, por etapas, sobre una copia del grafo. El modelo activo conserva su estado.</p><div id="v3-simulation-progress" class="v3-run-progress" role="progressbar" aria-label="Progreso de la simulación local" aria-valuemin="0" aria-valuemax="3" aria-valuenow="${v3Simulation.step}" aria-valuetext="${v3Simulation.step} de 3 etapas completadas" style="--v3-progress:${v3Simulation.step/3*100}%"><span></span></div><small id="v3-simulation-counter" class="v3-run-counter">${v3Simulation.step} de 3 etapas completadas</small><div class="v3-skeleton-lines" aria-hidden="true"><i></i><i></i><i></i></div></div>`;
  if(status==='error')return `<div class="v3-simulation-placeholder v3-error-state" role="alert">${ico('findings')}<h3>No se pudo evaluar el escenario</h3><p>${esc(v3Simulation.error)}</p><button id="v3-simulation-retry" onclick="v3RunSimulation()">Reintentar simulación</button></div>`;
  if(!r)return `<div class="v3-simulation-placeholder">${ico('graph')}<span class="v3-overline">WHAT-IF / CONTEXT GRAPH</span><h3>${status==='cancelled'?'Simulación cancelada':'Anticipa el efecto de la remediación'}</h3><p>Retira una relación en una copia del grafo y compara las rutas que alcanzan el activo crítico.</p><div class="v3-empty-metric"><span>Estado actual<strong>${paths().length} ${paths().length===1?'ruta':'rutas'}</strong></span><span>Escenario<strong>Pendiente</strong></span></div></div>`;
  const stale=v3SimulationStale();
  return `<div class="v3-simulation-results ${animate?'is-fresh':''}">${stale?'<div class="v3-stale-note" role="status">El modelo o la evidencia cambió. Vuelve a simular antes de enviar esta propuesta.</div>':''}<div class="v3-simulation-metrics"><div><small>Rutas al destino crítico</small><strong><span>${r.beforePaths}</span><i aria-label="pasa a">/</i><b>${r.afterPaths}</b></strong><p>Estado actual / escenario</p></div><div><small>Relaciones en el modelo</small><strong><span>${r.before}</span><i aria-label="pasa a">/</i><b>${r.after}</b></strong><p>${r.changed} vínculo retirado en la copia</p></div><div><small>Entidades del cambio</small><strong>${r.affected.length}</strong><p>Rol IAM y activo de datos</p></div></div>${v3ScenarioPath('Estado actual',r.beforePaths,state.verified)}${v3ScenarioPath('Escenario simulado',r.afterPaths,r.afterPaths===0)}<div class="v3-simulation-conclusion">${ico(r.changed?'remediation':'audit')}<div><b>${r.changed?'La ruta se interrumpe en el escenario':'Este escenario no cambia el grafo'}</b><p>${r.changed?'Retirar la relación de lectura impide alcanzar transactions-backup desde Internet en este modelo.':'El vínculo ya está retirado o no seleccionaste ningún cambio.'}</p></div></div><div class="v3-result-footer"><small>Revisión ${r.revision} · ${esc(v3FormatTime(r.at))}</small><button class="primary" onclick="v3SubmitSimulation()" ${stale||!r.changed||state.verified?'disabled':''}>Enviar propuesta a revisión</button></div></div>`;
}
function simulationLabView(){return `<div class="v3-hitl-page"><div id="v3-simulation-live" class="v3-hitl-sr" role="status" aria-live="polite" aria-atomic="true"></div><div class="heading"><div><div class="eyebrow">INVESTIGACIÓN / RISK SIMULATION LAB</div><h2>Laboratorio de riesgo</h2><p>Compara un escenario antes de someter la remediación a revisión humana.</p></div><span class="v3-status v3-status-neutral">Simulación local · Dry run</span></div><div class="v3-simulation-layout"><section class="v3-work-card v3-simulation-settings"><div class="v3-work-head"><div><span class="v3-overline">CONFIGURAR ESCENARIO</span><h3>Cambio propuesto</h3></div>${ico('paths')}</div><div class="v3-simulation-settings-body"><label class="v3-simulation-option"><input id="v3-simulation-remove" type="checkbox" ${v3Simulation.removeRead?'checked':''} ${v3Simulation.status==='running'?'disabled':''} onchange="v3SetSimulationRemove(this.checked)"><span><strong>Retirar el permiso de lectura</strong><small>payment-read-role sobre transactions-backup</small></span></label><p class="v3-simulation-description">Evalúa el efecto de retirar la relación A-05 / A-06. El resto del grafo conserva sus relaciones.</p><div class="v3-simulation-inputs"><div><span>Modelo</span><b>Andina Pay</b></div><div><span>Entidades</span><b>${assets.length}</b></div><div><span>Relaciones activas</span><b>${activeEdges().length}</b></div><div><span>Evidencia</span><b>Revisión ${v3DecisionState().evidenceRevision}</b></div></div><div id="v3-simulation-pipeline">${v3SimulationPipeline()}</div><div class="v3-decision-buttons"><button id="v3-simulation-run" class="primary" onclick="v3RunSimulation()" ${v3Simulation.status==='running'?'disabled':''}>${ico('graph')} ${v3Simulation.status==='running'?'Evaluando escenario':v3Simulation.status==='ready'?'Volver a simular':v3Simulation.status==='error'?'Reintentar':'Simular impacto'}</button><button id="v3-simulation-cancel" onclick="v3CancelSimulation()" ${v3Simulation.status==='running'?'':'hidden'}>Cancelar simulación</button></div><div class="v3-local-note">La evaluación usa una copia en memoria. Aplicar un cambio requiere una decisión aprobada.</div></div></section><section id="v3-simulation-output" class="v3-work-card v3-simulation-output" aria-busy="${v3Simulation.status==='running'}"><div class="v3-work-head"><div><span class="v3-overline">COMPARACIÓN DE ESCENARIOS</span><h3>Resultado de la simulación</h3></div><span id="v3-simulation-status" class="v3-status v3-status-neutral">${v3SimulationStatus()}</span></div><div id="v3-simulation-output-body" data-status="${v3Simulation.status}">${v3SimulationResults()}</div></section></div></div>`;}


/* Analyst Command Center. Local search and filters over the existing demo. */
let v3CommandResults = [], v3CommandActive = -1;
let v3FindingQuery = v3QueryFromHash();
let v3FindingDetailId = null, v3FindingGraphContext = null;

function v3SearchNorm(value) {
  return String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}
function v3ParseSearch(raw) {
  const input = String(raw || '').slice(0, 300), tokens = [], fields = {};
  const aliases = { fuente:'source', source:'source', severidad:'severity', severity:'severity', prioridad:'priority', priority:'priority', tipo:'type', type:'type', exposure:'exposure', exposicion:'exposure', estado:'status', status:'status' };
  const rest = input.replace(/(?:^|\s)(source|fuente|severity|severidad|priority|prioridad|type|tipo|exposure|exposicion|estado|status):(?:"([^"]*)"|'([^']*)'|(\S+))/gi, (whole, key, quoted, single, bare) => {
    const field = aliases[key.toLowerCase()], value = quoted ?? single ?? bare ?? '';
    fields[field] = v3SearchNorm(value); tokens.push({ field, value, raw:whole.trim() });
    return ' ';
  });
  return { input, fields, tokens, text:rest.replace(/\s+/g, ' ').trim(), terms:v3SearchNorm(rest).split(/\s+/).filter(Boolean) };
}
function v3SeverityValue(value) {
  const v = v3SearchNorm(value);
  return ({ critical:'critica', critico:'critica', critica:'critica', high:'alta', alto:'alta', alta:'alta', medium:'media', medio:'media', media:'media', low:'baja', bajo:'baja', baja:'baja', resolved:'resuelto', resuelta:'resuelto', resuelto:'resuelto' })[v] || v;
}
function v3IsPublicAsset(asset) {
  if (!asset) return false;
  return asset.type === 'Exposición' || activeEdges().some(e => e[1] === asset.id && assets.some(a => a.id === e[0] && a.type === 'Exposición'));
}
function v3MatchesType(asset, value) {
  if (!value) return true;
  if (!asset) return false;
  const type = v3SearchNorm(asset.type), v = v3SearchNorm(value);
  if (['iam','identity','identidad','identidades','role','roles'].includes(v)) return ['identidad','rol'].includes(type);
  if (v === 'cloud') return v3SearchNorm(asset.source).includes('aws');
  if (['application','app','aplicaciones'].includes(v)) return type === 'aplicacion';
  if (['data','datos','database'].includes(v)) return type === 'datos';
  if (['exposed','public','expuestos','exposicion'].includes(v)) return v3IsPublicAsset(asset);
  return type.includes(v);
}
function v3MatchesFinding(finding, parsed) {
  const p = typeof parsed === 'string' ? v3ParseSearch(parsed) : parsed;
  const a = assets.find(item => item.name === finding[2]), f = p.fields;
  if (f.source && !v3SearchNorm(finding[5]).includes(f.source)) return false;
  if (f.severity && v3SeverityValue(finding[3]) !== v3SeverityValue(f.severity)) return false;
  if (f.priority && v3SeverityValue(prioritized(finding)) !== v3SeverityValue(f.priority)) return false;
  if (!v3MatchesType(a, f.type)) return false;
  if (f.exposure && (['public','publica','publico','internet','true'].includes(f.exposure) ? !v3IsPublicAsset(a) : true)) return false;
  if (f.status) {
    const resolved = prioritized(finding) === 'Resuelto';
    if (['open','abierto','abiertos'].includes(f.status) ? resolved : ['resolved','resuelto','resueltos'].includes(f.status) ? !resolved : true) return false;
  }
  const corpus = v3SearchNorm([...finding, prioritized(finding), a?.type || ''].join(' '));
  return p.terms.every(term => corpus.includes(term));
}
function v3MatchesAsset(asset, parsed) {
  const p = typeof parsed === 'string' ? v3ParseSearch(parsed) : parsed, f = p.fields;
  if (f.source && !v3SearchNorm(asset.source).includes(f.source)) return false;
  if (f.severity && v3SeverityValue(asset.critical) !== v3SeverityValue(f.severity)) return false;
  if (f.priority && !findings.some(item => item[2] === asset.name && v3SeverityValue(prioritized(item)) === v3SeverityValue(f.priority))) return false;
  if (!v3MatchesType(asset, f.type)) return false;
  if (f.exposure && (['public','publica','publico','internet','true'].includes(f.exposure) ? !v3IsPublicAsset(asset) : true)) return false;
  if (f.status && !findings.some(item => item[2] === asset.name && v3MatchesFinding(item, { fields:{status:f.status}, terms:[] }))) return false;
  const corpus = v3SearchNorm([asset.id, asset.name, asset.type, asset.owner, asset.source, asset.critical].join(' '));
  return p.terms.every(term => corpus.includes(term));
}
const sessionViewPreferences=new Map();
function v3ReadLocal(key, fallback) {
  if(sessionRequired)return sessionViewPreferences.get(key)??fallback;
  try { const parsed = JSON.parse(localStorage.getItem(key)); return parsed ?? fallback; } catch (_) { return fallback; }
}
function v3WriteLocal(key, value) { if(sessionRequired){sessionViewPreferences.set(key,value);return true}try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (_) { return false; } }
function v3CommandCatalog() {
  const views = nav.flatMap(group => group[1]).map(([id, , label]) => ({ key:'view:'+id, kind:'view', id, title:label, detail:'Abrir vista', group:'Vistas', icon:id }));
  const entities = assets.map(a => ({ key:'asset:'+a.id, kind:'asset', id:a.id, title:a.name, detail:`${a.type} · ${a.source}`, group:'Activos', icon:nodeStyle[a.type]?.[0] || 'assets', asset:a }));
  const issues = findings.map(f => ({ key:'finding:'+f[0], kind:'finding', id:f[0], title:f[1], detail:`${f[0]} · ${prioritized(f)} · ${f[2]}`, group:'Hallazgos', icon:'findings', finding:f }));
  const commands = [
    { key:'action:review', kind:'view', id:'decisions', title:'Revisar una decisión HITL', detail:'Aprobar, rechazar o pedir evidencia', group:'Acciones', icon:'remediation' },
    { key:'action:simulate', kind:'view', id:'simulation', title:'Simular una remediación', detail:'Comparar escenarios sin aplicar cambios', group:'Acciones', icon:'graph' },
    { key:'query:critical', kind:'query', id:'priority:critical', title:'Investigar hallazgos críticos', detail:'Prioridad contextual crítica', group:'Acciones', icon:'findings' }
  ];
  return [...commands, ...views, ...entities, ...issues];
}
function v3RecentCommands(catalog) {
  const stored = v3ReadLocal('pacifics-v3-recent-commands', []);
  if (!Array.isArray(stored)) return [];
  return stored.slice(0, 4).map(item => {
    const exact = catalog.find(c => c.key === item?.key);
    if (exact) return { ...exact, group:'Recientes' };
    if (item?.kind === 'query' && typeof item.id === 'string' && item.id.length <= 300) return { key:'query:'+item.id, kind:'query', id:item.id, title:item.id, detail:'Vista de hallazgos', icon:'search', group:'Recientes' };
    return null;
  }).filter(Boolean);
}
function v3RecordCommand(item) {
  const previous = v3ReadLocal('pacifics-v3-recent-commands', []);
  const recent = Array.isArray(previous) ? previous.filter(x => x?.key !== item.key) : [];
  v3WriteLocal('pacifics-v3-recent-commands', [{ key:item.key, kind:item.kind, id:item.id }, ...recent].slice(0, 8));
}
function v3BuildCommandResults(query) {
  const parsed = v3ParseSearch(query), catalog = v3CommandCatalog();
  if (parsed.tokens.length) {
    const matches = catalog.filter(item => item.kind === 'asset' ? v3MatchesAsset(item.asset, parsed) : item.kind === 'finding' ? v3MatchesFinding(item.finding, parsed) : false);
    const count = findings.filter(f => v3MatchesFinding(f, parsed)).length;
    return [{ key:'query:'+query, kind:'query', id:query, title:'Abrir hallazgos con estos filtros', detail:`${count} de ${findings.length} hallazgos · Consulta local`, group:'Vista filtrada', icon:'search' }, ...matches].slice(0, 18);
  }
  if (parsed.text) return catalog.filter(item => parsed.terms.every(term => v3SearchNorm(item.title+' '+item.detail+' '+item.id).includes(term))).slice(0, 18);
  const recent = v3RecentCommands(catalog), used = new Set(recent.map(item => item.key));
  const preferred = catalog.filter(item => item.group === 'Acciones' || item.kind === 'view' && ['overview','cloud','graph','decisions','simulation'].includes(item.id));
  return [...recent, ...preferred.filter(item => !used.has(item.key))].slice(0, 12);
}
function searchOpen() {
  $('search-layer').classList.remove('hidden');
  const input = $('global-search'); input.value = '';
  input.placeholder = 'Buscar o escribir source:aws priority:critical';
  input.setAttribute('role', 'combobox'); input.setAttribute('aria-expanded', 'true');
  input.setAttribute('aria-autocomplete', 'list'); input.setAttribute('aria-controls', 'v3-command-list');
  input.setAttribute('aria-label', 'Buscar activos, hallazgos, vistas y acciones');
  searchRender(''); input.focus();
  const hint = document.querySelector('#search-layer .search-hint');
  if (hint) hint.textContent = '↑ ↓ Seleccionar · Enter Abrir · Esc Cerrar · Consulta local sobre la demo';
}
function searchClose() {
  $('search-layer').classList.add('hidden'); $('global-search').setAttribute('aria-expanded', 'false');
  $('search-label')?.closest('button')?.focus();
}
function searchRender(query) {
  const items = v3BuildCommandResults(query), groupNames = [...new Set(items.map(item => item.group))];
  v3CommandResults = groupNames.flatMap(group => items.filter(item => item.group === group));
  v3CommandActive = v3CommandResults.length ? 0 : -1;
  let index = 0;
  const groups = groupNames.map(group => `<div class="v3-command-group" role="group" aria-label="${esc(group)}"><div class="v3-command-group-title" role="presentation">${esc(group)}</div>${v3CommandResults.filter(item => item.group === group).map(item => {
    const n = index++;
    return `<button type="button" id="v3-command-result-${n}" class="v3-command-result ${n===0?'active':''}" role="option" aria-selected="${n===0}" tabindex="-1" onmouseenter="v3SelectCommand(${n})" onclick="v3RunCommand(${n})"><span class="v3-command-icon">${ico(item.icon)}</span><span class="v3-command-copy"><b>${esc(item.title)}</b><small>${esc(item.detail)}</small></span><span class="v3-command-enter" aria-hidden="true">↵</span></button>`;
  }).join('')}</div>`).join('');
  $('search-results').innerHTML = `<div class="v3-command-top"><div><strong>Command Center</strong><span>Buscar, investigar y navegar</span></div><button type="button" class="v3-command-close" onclick="searchClose()" aria-label="Cerrar búsqueda">×</button></div><div class="v3-command-shortcuts" aria-label="Filtros rápidos">${[['Críticos','priority:critical'],['AWS','source:aws'],['IAM','type:iam'],['Expuestos','exposure:public']].map(([label,q])=>`<button type="button" onclick="v3CommandQuery('${q}')">${label}</button>`).join('')}</div><div id="v3-command-list" role="listbox" aria-label="Resultados de búsqueda">${groups || '<div class="v3-command-empty"><b>No encontramos coincidencias.</b><p>Prueba con un nombre, F-002 o un filtro como source:aws.</p></div>'}</div><div class="v3-command-syntax"><code>source:</code> fuente <code>type:</code> entidad <code>priority:</code> prioridad <span>${v3CommandResults.length} resultados</span></div>`;
  $('global-search').setAttribute('aria-activedescendant', v3CommandActive >= 0 ? 'v3-command-result-'+v3CommandActive : '');
}
function v3CommandQuery(query) { $('global-search').value = query; searchRender(query); $('global-search').focus(); }
function v3SelectCommand(index) {
  if (!v3CommandResults.length) return;
  v3CommandActive = (index + v3CommandResults.length) % v3CommandResults.length;
  document.querySelectorAll('.v3-command-result').forEach((button, n) => { button.classList.toggle('active', n === v3CommandActive); button.setAttribute('aria-selected', String(n === v3CommandActive)); });
  $('global-search').setAttribute('aria-activedescendant', 'v3-command-result-'+v3CommandActive);
  $('v3-command-result-'+v3CommandActive)?.scrollIntoView?.({ block:'nearest' });
}
function v3RunCommand(index) {
  const item = v3CommandResults[index]; if (!item) return;
  v3RecordCommand(item); searchClose();
  if (item.kind === 'query') v3OpenFindingQuery(item.id);
  else if (item.kind === 'finding') v3OpenFindingQuery(item.id);
  else if (item.kind === 'asset') selectNode(item.id);
  else show(item.id);
}
function v3CommandKeydown(event) {
  if ($('search-layer').classList.contains('hidden')) return;
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault(); event.stopImmediatePropagation(); v3SelectCommand(v3CommandActive + (event.key==='ArrowDown'?1:-1));
  } else if (event.key === 'Enter' && event.target === $('global-search')) {
    event.preventDefault(); event.stopImmediatePropagation(); if (v3CommandActive >= 0) v3RunCommand(v3CommandActive);
  } else if (event.key === 'Escape') {
    event.preventDefault(); event.stopImmediatePropagation(); searchClose();
  } else if (event.key === 'Tab') {
    const focusable = [...document.querySelectorAll('#search-layer input, #search-layer button:not([tabindex="-1"])')].filter(node => node.offsetParent !== null);
    if (!focusable.length) return;
    if (event.shiftKey && document.activeElement === focusable[0]) { event.preventDefault(); focusable[focusable.length-1].focus(); }
    else if (!event.shiftKey && document.activeElement === focusable[focusable.length-1]) { event.preventDefault(); focusable[0].focus(); }
  }
}
document.addEventListener('keydown', v3CommandKeydown, true);

function v3QueryFromHash() {
  try { const p = new URLSearchParams(String(location.hash || '').replace(/^#/, '')); return p.get('view') === 'findings' ? (p.get('q') || '').slice(0,300) : ''; } catch (_) { return ''; }
}
function v3WriteQueryHash() {
  try {
    const params = new URLSearchParams(); params.set('view','findings'); if (v3FindingQuery) params.set('q',v3FindingQuery);
    const hash = '#'+params.toString();
    if (typeof history !== 'undefined' && history.replaceState) history.replaceState(null,'',hash);
    else location.hash = hash;
    return hash;
  } catch (_) { return '#view=findings&q='+encodeURIComponent(v3FindingQuery); }
}
function v3OpenFindingQuery(query) { v3FindingDetailId=null; v3FindingQuery=String(query||'').slice(0,300); v3WriteQueryHash(); show('findings'); }
function v3FindingChips() {
  const parsed=v3ParseSearch(v3FindingQuery), labels={source:'Fuente',severity:'Severidad',priority:'Prioridad',type:'Tipo',exposure:'Exposición',status:'Estado'};
  return parsed.tokens.map((token,index)=>`<button type="button" class="v3-filter-token" onclick="v3RemoveFindingToken(${index})" aria-label="Quitar filtro ${esc(labels[token.field]+': '+token.value)}"><span>${labels[token.field]}: <b>${esc(token.value)}</b></span><span aria-hidden="true">×</span></button>`).join('') + (parsed.text ? `<button type="button" class="v3-filter-token" onclick="v3RemoveFindingText()" aria-label="Quitar búsqueda de texto"><span>Texto: <b>${esc(parsed.text)}</b></span><span aria-hidden="true">×</span></button>` : '') + (v3FindingQuery ? '<button type="button" class="v3-filter-clear" onclick="v3OpenFindingQuery(\'\')">Limpiar filtros</button>' : '<span class="v3-filter-explainer">Selecciona un filtro o escribe una consulta.</span>');
}
function v3RemoveFindingToken(index) { const p=v3ParseSearch(v3FindingQuery);v3OpenFindingQuery([...p.tokens.filter((_,n)=>n!==index).map(t=>t.raw),p.text].filter(Boolean).join(' ')); }
function v3RemoveFindingText() { v3OpenFindingQuery(v3ParseSearch(v3FindingQuery).tokens.map(t=>t.raw).join(' ')); }
function v3ToggleFindingFilter(query) {
  const p=v3ParseSearch(v3FindingQuery), target=v3ParseSearch(query).tokens[0];
  const exists=p.tokens.some(t=>t.field===target.field && v3SearchNorm(t.value)===v3SearchNorm(target.value));
  const next=p.tokens.filter(t=>t.field!==target.field).map(t=>t.raw);
  if(!exists)next.push(query); if(p.text)next.push(p.text);v3OpenFindingQuery(next.join(' '));
}
function v3FilterFindings(value) {
  v3FindingQuery=String(value||'').slice(0,300);const parsed=v3ParseSearch(v3FindingQuery);
  const input=$('filter');if(input&&input.value!==v3FindingQuery)input.value=v3FindingQuery;
  let count=0;
  document.querySelectorAll('#rows tr').forEach(row=>{const finding=findings.find(f=>f[0]===row.getAttribute('data-finding'));row.hidden=!finding||!v3MatchesFinding(finding,parsed);if(!row.hidden)count++;});
  if($('result-count'))$('result-count').textContent=count+' de '+findings.length+' hallazgos';
  $('empty-table')?.classList.toggle('hidden',count>0);
  if($('v3-active-filters'))$('v3-active-filters').innerHTML=v3FindingChips();
  document.querySelectorAll('.v3-quick-filter').forEach(button=>{const q=v3ParseSearch(button.getAttribute('data-query')||'').tokens[0];const on=!!q&&parsed.fields[q.field]===v3SearchNorm(q.value);button.classList.toggle('active',on);button.setAttribute('aria-pressed',String(on));});
  if(v3FindingDetailId&&!v3VisibleFindingDetail(parsed))v3CloseFindingDetail(false);
  v3WriteQueryHash();
}
function filterTable(value) {
  if (page==='findings' && $('v3-finding-controls')) { v3FilterFindings(value); return; }
  const rows=[...document.querySelectorAll('#rows tr')];rows.forEach(row=>row.hidden=!v3SearchNorm(row.textContent).includes(v3SearchNorm(value)));
  const count=rows.filter(row=>!row.hidden).length;if($('result-count'))$('result-count').textContent=count+' registros';$('empty-table')?.classList.toggle('hidden',!!count);
}
function v3SavedViews() {
  const saved=v3ReadLocal('pacifics-v3-saved-views',[]);
  return Array.isArray(saved)?saved.filter(item=>typeof item?.name==='string'&&typeof item.query==='string').slice(0,6).map(item=>({name:item.name.slice(0,40),query:item.query.slice(0,300)})):[];
}
function v3SavedViewsMarkup() {
  const saved=v3SavedViews();return saved.length?saved.map((item,index)=>`<span class="v3-saved-view"><button type="button" onclick="v3LoadSavedView(${index})">${esc(item.name)}</button><button type="button" onclick="v3DeleteSavedView(${index})" aria-label="Eliminar vista ${esc(item.name)}">×</button></span>`).join(''):'<span class="v3-filter-explainer">Guarda los filtros que utilizas con frecuencia.</span>';
}
function v3ToggleSaveView() {const panel=$('v3-save-view');panel?.classList.toggle('hidden');if(panel&&!panel.classList.contains('hidden'))$('v3-view-name')?.focus();}
function v3SaveView() {
  const name=String($('v3-view-name')?.value||'').trim().slice(0,40);if(!name){notify('Escribe un nombre para esta vista.');$('v3-view-name')?.focus();return;}
  const current=v3SavedViews().filter(item=>v3SearchNorm(item.name)!==v3SearchNorm(name));
  if(!v3WriteLocal('pacifics-v3-saved-views',[{name,query:v3FindingQuery},...current].slice(0,6))){notify('No se pudo guardar la vista en este navegador.');return;}
  $('v3-saved-view-list').innerHTML=v3SavedViewsMarkup();$('v3-save-view').classList.add('hidden');notify('Vista guardada: '+name);
}
function v3LoadSavedView(index) {const item=v3SavedViews()[index];if(item)v3OpenFindingQuery(item.query);}
function v3DeleteSavedView(index) {const saved=v3SavedViews();saved.splice(index,1);if(v3WriteLocal('pacifics-v3-saved-views',saved)){$('v3-saved-view-list').innerHTML=v3SavedViewsMarkup();notify('Vista eliminada.');}else notify('No se pudo actualizar la lista de vistas.');}
async function v3CopyInvestigation() {
  const hash=v3WriteQueryHash();let value=hash;
  try {if(location.protocol==='http:'||location.protocol==='https:')value=location.href.split('#')[0]+hash;}catch(_){}
  try {if(!navigator.clipboard?.writeText)throw Error('unavailable');await navigator.clipboard.writeText(value);notify('Referencia de la vista copiada.');}
  catch(_){const container=$('v3-copy-view');container?.classList.remove('hidden');const input=$('v3-copy-value');if(input){input.value=value;input.focus();input.select?.();}notify('Selecciona y copia la referencia de esta vista.');}
}
function v3FindingsToGraph() {
  const p=v3ParseSearch(v3FindingQuery);let filter='all',entity;
  if(p.fields.exposure){filter='path';entity='A-02';}
  else if(['iam','identity','identidad','roles','role'].includes(p.fields.type)){filter='iam';}
  else if(p.fields.type==='api')filter='api';
  else if(p.fields.source==='aws'||p.fields.type==='cloud')filter='cloud';
  else if(p.fields.priority&&v3SeverityValue(p.fields.priority)==='critica')filter='path';
  const specific=findings.find(f=>v3SearchNorm(f[0])===v3SearchNorm(p.text));if(specific)entity=assets.find(a=>a.name===specific[2])?.id;
  if(typeof v3GraphOpenFiltered==='function')v3GraphOpenFiltered(filter,entity);else if(entity)selectNode(entity);else show('graph');
}

function v3VisibleFindingDetail(parsed = v3ParseSearch(v3FindingQuery)) {
  return findings.find(f => f[0] === v3FindingDetailId && v3MatchesFinding(f,parsed));
}

function v3FindingEvidencePanel(finding) {
  const [id, title, assetName, severity, , source] = finding;
  const asset = assets.find(a => a.name === assetName);
  const priority = prioritized(finding);
  const route = paths().find(ids => ids.includes(asset?.id));
  const destination = assets.find(a => a.id === route?.at(-1));
  const relations = activeEdges().filter(([from,to]) => from === asset?.id || to === asset?.id);
  const explanation = route
    ? `El activo participa en la ruta activa AP-001, desde Internet hasta ${destination?.name || 'el destino crítico'}.`
    : 'El activo no figura en una ruta activa hacia el destino crítico del escenario.';
  return `<div class="v3-finding-detail-header">
    <div><small>${esc(id)} · Escenario de Andina Pay</small><h3 id="finding-detail-title" tabindex="-1">${esc(title)}</h3></div>
    <button type="button" class="v3-finding-detail-close" onclick="v3CloseFindingDetail()">Cerrar</button>
  </div>
  <div class="v3-finding-detail-body">
    <dl class="v3-finding-detail-facts">
      <div><dt>Severidad técnica</dt><dd>${sev(severity)}</dd></div>
      <div><dt>Prioridad contextual</dt><dd>${sev(priority)}</dd></div>
      <div><dt>Activo afectado</dt><dd>${esc(assetName)}</dd></div>
      ${asset ? `<div><dt>Responsable del activo</dt><dd>${esc(asset.owner)}</dd></div>` : ''}
    </dl>
    <section class="v3-finding-context">
      <h4>Por qué se prioriza</h4>
      <p>${esc(explanation)}</p>
      ${asset ? `<p>Criticidad del activo <strong>${esc(asset.critical)}</strong></p>` : ''}
    </section>
    <section>
      <h4>Evidencia del hallazgo</h4>
      <p>${esc(source)}</p>
      ${relations.length ? `<ul class="v3-finding-evidence-list">${relations.map(([from,to,relation,edgeSource]) => {
        const fromName = assets.find(a => a.id === from)?.name || from;
        const toName = assets.find(a => a.id === to)?.name || to;
        return `<li><strong>${esc(fromName)} → ${esc(toName)}</strong>
          <small>${esc(relation)} · ${esc(edgeSource)}</small></li>`;
      }).join('')}</ul>` : ''}
    </section>
  </div>
  ${asset ? `<div class="v3-finding-detail-actions">
    <button type="button" class="primary" onclick="v3OpenFindingGraph()">${ico('graph')} Ver activo en el grafo</button>
  </div>` : ''}`;
}

function v3RenderFindingDetail(focus = false) {
  const panel = $('finding-detail');
  if (!panel) return;
  const finding = v3VisibleFindingDetail();
  if (!finding) v3FindingDetailId = null;
  panel.hidden = !finding;
  panel.innerHTML = finding ? v3FindingEvidencePanel(finding) : '';
  panel.parentElement.classList.toggle('has-detail', Boolean(finding));
  for (const row of $('rows').rows) {
    const active = Boolean(finding && row.dataset.finding === finding[0]);
    row.classList.toggle('is-inspected', active);
    row.querySelector('.v3-finding-inspect').setAttribute('aria-expanded', String(active));
  }
  if (focus) $('finding-detail-title')?.focus();
}

function v3OpenFindingDetail(id) {
  v3FindingDetailId = id;
  v3RenderFindingDetail(true);
}

function v3CloseFindingDetail(restoreFocus = true) {
  const id = v3FindingDetailId;
  v3FindingDetailId = null;
  v3RenderFindingDetail();
  if (restoreFocus) {
    const row = [...$('rows').rows].find(item => item.dataset.finding === id);
    row?.querySelector('.v3-finding-inspect')?.focus();
  }
}

function v3OpenFindingGraph() {
  const finding = v3VisibleFindingDetail();
  const asset = assets.find(a => a.name === finding?.[2]);
  if (!asset) return;
  v3FindingGraphContext = {id:finding[0], title:finding[1], query:v3FindingQuery};
  v3GraphScale = 1;
  v3GraphPan = {x:0, y:0};
  v3GraphPinned = null;
  v3GraphInspectorTab = 'relations';
  v3GraphOpenFiltered(v3GraphRouteContains(asset.id) ? 'path' : 'all', asset.id);
  $('finding-graph-return')?.focus();
}

function v3FindingGraphBanner() {
  if (!v3FindingGraphContext) return '';
  const {id, title} = v3FindingGraphContext;
  return `<div class="v3-finding-graph-context">
    <p><small>Hallazgo iniciado en la lista</small><strong>${esc(id)} · ${esc(title)}</strong></p>
    <button type="button" id="finding-graph-return" onclick="v3ReturnToFinding()">Volver a hallazgos</button>
  </div>`;
}

function v3ReturnToFinding() {
  if (!v3FindingGraphContext) return;
  const {id, query} = v3FindingGraphContext;
  v3FindingGraphContext = null;
  v3FindingQuery = query;
  v3FindingDetailId = id;
  v3WriteQueryHash();
  show('findings');
  $('finding-detail-title')?.focus();
}

function analystFindingsView() {
  const parsed=v3ParseSearch(v3FindingQuery), count=findings.filter(f=>v3MatchesFinding(f,parsed)).length;
  const quick=[['Críticos','priority:critical','findings'],['AWS','source:aws','cloud'],['IAM','type:iam','identities'],['Expuestos','exposure:public','globe']];
  return `<div class="v3-analyst-findings">${heading('Hallazgos con contexto','Filtra las señales y abre su evidencia sin perder la investigación.',`<div class="actions"><button onclick="v3CopyInvestigation()">${ico('external')} Copiar vista</button><button class="primary" onclick="v3FindingsToGraph()">${ico('graph')} Ver en el grafo</button></div>`)}<div class="v3-finding-workspace"><section class="panel v3-finding-list"><div id="v3-finding-controls" class="v3-finding-controls"><div class="v3-query-row"><label for="filter" class="v3-query-input">${ico('search')}<input id="filter" value="${esc(v3FindingQuery)}" aria-label="Buscar y filtrar hallazgos" placeholder="Buscar o escribir source:aws priority:critical" oninput="filterTable(this.value)"></label><button onclick="v3ToggleSaveView()">Guardar vista</button></div><div class="v3-quick-filters" aria-label="Filtros rápidos de hallazgos">${quick.map(([label,query,icon])=>{const token=v3ParseSearch(query).tokens[0],on=parsed.fields[token.field]===v3SearchNorm(token.value);return `<button type="button" class="v3-quick-filter ${on?'active':''}" data-query="${query}" aria-pressed="${on}" onclick="v3ToggleFindingFilter('${query}')">${ico(icon)} ${label}</button>`;}).join('')}<span>Severidad técnica y prioridad contextual se filtran por separado.</span></div><div id="v3-active-filters" class="v3-active-filters">${v3FindingChips()}</div><div id="v3-save-view" class="v3-save-panel hidden"><label for="v3-view-name">Nombre de la vista</label><input id="v3-view-name" maxlength="40" placeholder="Ej. Riesgos críticos de AWS"><button class="primary" onclick="v3SaveView()">Guardar</button><button onclick="v3ToggleSaveView()">Cancelar</button></div><div class="v3-saved-row"><span>Mis vistas</span><div id="v3-saved-view-list">${v3SavedViewsMarkup()}</div></div><div id="v3-copy-view" class="v3-copy-panel hidden"><label for="v3-copy-value">Referencia de la investigación</label><input id="v3-copy-value" readonly aria-label="Referencia de vista para copiar"><button onclick="document.getElementById('v3-copy-view').classList.add('hidden')">Cerrar</button></div></div><div class="v3-findings-meta"><span id="result-count" aria-live="polite">${count} de ${findings.length} hallazgos</span><button onclick="exportTable()">${ico('audit')} Exportar CSV</button></div><div class="tablewrap"><table class="v3-findings-table"><thead><tr><th>ID</th><th>Hallazgo / Activo</th><th>Severidad</th><th>Prioridad contextual</th><th>Fuente de evidencia</th><th><span class="v3-sr-only">Acción</span></th></tr></thead><tbody id="rows">${findings.map(f=>`<tr data-finding="${f[0]}" ${v3MatchesFinding(f,parsed)?'':'hidden'}><td>${f[0]}</td><td><span class="row-title">${esc(f[1])}</span><span class="row-sub">${esc(f[2])}</span></td><td>${sev(f[3])}</td><td>${sev(prioritized(f))}</td><td>${esc(f[5])}</td><td><button type="button" class="v3-finding-inspect" aria-controls="finding-detail" aria-expanded="false" aria-label="Inspeccionar ${esc(f[0])}" onclick="v3OpenFindingDetail('${f[0]}')">Inspeccionar</button></td></tr>`).join('')}</tbody></table></div><div id="empty-table" class="v3-findings-empty ${count?'hidden':''}"><b>No hay hallazgos con estos filtros.</b><p>La demo contiene severidades Alta y Media. Usa <code>priority:critical</code> para buscar prioridad contextual crítica.</p><button onclick="v3OpenFindingQuery('')">Limpiar filtros</button></div></section><aside id="finding-detail" class="panel v3-finding-detail" aria-labelledby="finding-detail-title" hidden onkeydown="if(event.key==='Escape'){event.stopPropagation();v3CloseFindingDetail()}"></aside></div><div class="v3-query-help"><b>Sintaxis rápida</b><code>source:aws</code><code>type:iam</code><code>severity:high</code><code>priority:critical</code><code>exposure:public</code><span>También puedes combinar filtros con un nombre o ID.</span></div></div>`;
}


/* Pacifics V3 — investigation, evidence and deliberate decisions. */
function setupConsole(){
  iconPaths.decisions='<path d="M12 3 4 6v6c0 5 3 8 8 10 5-2 8-5 8-10V6l-8-3Z"/><path d="m8 12 3 3 5-6"/>';
  iconPaths.simulation='<circle cx="5" cy="6" r="2"/><circle cx="5" cy="18" r="2"/><circle cx="19" cy="12" r="2"/><path d="M7 6h4a3 3 0 0 1 3 3v0a3 3 0 0 0 3 3M7 18h4a3 3 0 0 0 3-3v0a3 3 0 0 1 3-3"/>';
  nav.splice(0,nav.length,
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
  );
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
function selectNode(id){
  if(!assets.some(a=>a.id===id))return;
  if(typeof v3InspectNode==='function'){v3InspectNode(id);return;}
  selected=id;show('graph');
}
async function action(type,value){
  if(type==='approve'){show('decisions');return;}
  if(type==='verify'&&!v3CanExecuteDecision()){notify('Revisa y aprueba la propuesta vigente antes de verificar.');show('decisions');return;}
  if(type==='verify'&&sessionRequired)return v3ServerDecision('verify');
  const succeeded=await legacyAction(type,value);
  if(!succeeded)return;
  v3AfterLegacyAction(type);
  if($('app').style.display==='grid')show(page);
}
function remediation(){
  const allowed=v3CanExecuteDecision(),done=state.verified;
  return heading('Verificación de remediación','Una decisión aprobada y un resultado comprobado son pasos distintos.',`<button onclick="show('decisions')">${ico('decisions')} Revisar decisión</button>`)+
  `<div class="v3-verification-grid"><section class="panel"><div class="panelhead"><h3>R-001 · Permiso de lectura</h3>${badge(done?'VERIFICADO':allowed?'APROBADO':'REQUIERE REVISIÓN',done?'green':allowed?'':'amber')}</div><div class="panelbody"><h3>Restringir acceso a transactions-backup</h3><p class="v3-verification-copy">La verificación retira la relación de lectura del escenario local y vuelve a calcular las rutas de acceso. El resto de relaciones permanece en el modelo.</p><div class="v3-verification-facts"><div><small>Origen del permiso</small><b>payment-read-role</b></div><div><small>Relación</small><b>A-05 · lee · A-06</b></div><div><small>Resultado esperado</small><b>Ruta AP-001 interrumpida</b></div></div><div class="v3-verification-actions"><button class="primary" onclick="action('verify')" ${!allowed||done?'disabled':''}>${ico('remediation')} Verificar en la demo</button><button onclick="show('simulation')">${ico('simulation')} Simular primero</button></div><p class="v3-secondary">${done?'El resultado ya está registrado en la auditoría.':allowed?'La propuesta vigente cuenta con aprobación humana.':'Completa la revisión de evidencias en el Decision Center.'}</p></div></section><section class="panel"><div class="panelhead"><h3>Impacto observado</h3>${badge('ESCENARIO LOCAL')}</div><div class="panelbody"><div class="v3-impact-number"><span>1</span><span class="v3-impact-divider">/</span><b class="${done?'green':'amber'}">${paths().length}</b></div><p>Ruta inicial / rutas activas actuales</p><div class="v3-verification-facts"><div><small>Relaciones actuales</small><b>${activeEdges().length} de ${edges.length} iniciales</b></div><div><small>Hallazgos críticos</small><b>${findings.filter(f=>prioritized(f)==='Crítica').length}</b></div></div><button onclick="show('audit')">${ico('audit')} Consultar evidencia de ejecución</button></div></section></div>`;
}
function v3OpenCriticalFindings(){v3OpenFindingQuery('priority:critical')}
function v3PolishButtons(){
  if(typeof document.createTreeWalker!=='function'||typeof NodeFilter==='undefined')return;
  document.querySelectorAll('#app button').forEach(button=>{
    const textNodes=document.createTreeWalker(button,NodeFilter.SHOW_TEXT);let current;
    while(current=textNodes.nextNode())if(/[↗→↓]/.test(current.textContent))current.textContent=current.textContent.replace(/[↗→↓]/g,'');
  });
}
function v3RiskActions(){
  const d=v3DecisionState(),pending=!state.verified&&d.status!=='rejected';
  return `<section class="v3-next-action"><span class="v3-next-icon">${ico('decisions')}</span><div><b>${state.verified?'La ruta AP-001 está verificada':'Una decisión conecta el análisis con la acción'}</b><p>${state.verified?'Consulta la evidencia del cambio y los hallazgos que permanecen abiertos.':d.status==='awaiting_evidence'?'Hay evidencia adicional solicitada antes de aprobar la propuesta.':d.status==='approved'?'La propuesta está aprobada. Puedes verificar el resultado en el escenario.':'Investiga la ruta, compara el escenario y revisa la propuesta de remediación.'}</p></div><button class="primary" onclick="show('${state.verified?'audit':'decisions'}')">${state.verified?'Ver auditoría':'Abrir decisión'}${pending?'<span class="v3-button-dot" aria-hidden="true"></span>':''}</button></section>`;
}
function show(id){
  const previousPage=$('app').dataset.page;
  if(previousPage==='graph'&&id!=='graph')v3FindingGraphContext=null;
  page=id;
  if(id==='cloud')applyConsoleView('cloud');else if(['graph','paths','overview'].includes(id))applyConsoleView('soc');else applyConsoleView(consoleView);
  $('app').dataset.page=id;
  document.querySelectorAll('.sidebtn').forEach(n=>n.classList.remove('active'));
  $('n-'+id)?.classList.add('active');$('sidebar').classList.remove('open');
  $('mobile-menu')?.setAttribute('aria-expanded','false');
  $('crumb').textContent=nav.flatMap(n=>n[1]).find(n=>n[0]===id)?.[2]||id;
  let html='';
  switch(id){
    case'cloud':html=cloudOverview()+v3RiskActions();break;
    case'overview':html=overview();break;
    case'graph':html=investigationView();break;
    case'paths':html=pathsView();break;
    case'findings':html=analystFindingsView();break;
    case'decisions':html=decisionCenterView();break;
    case'simulation':html=simulationLabView();break;
    case'assets':case'identities':{
      const list=id==='assets'?assets:assets.filter(a=>['Identidad','Rol'].includes(a.type));
      html=heading(id==='assets'?'Inventario de activos':'Identidades y permisos','Entidades de Andina Pay con su contexto y fuente de evidencia.')+panel('Entidades',table(['ID','Nombre','Tipo','Responsable','Criticidad','Fuente'],list.map(a=>[a.id,`<button onclick="selectNode('${a.id}')">${esc(a.name)}</button>`,a.type,a.owner,sev(a.critical),a.source])));break;
    }
    case'remediation':html=remediation();break;
    case'integrations':html=integrations();break;
    case'audit':html=heading('Registro de actividad','Trazabilidad de decisiones, evidencias y acciones del escenario.',(!sessionRequired||allowedActions.includes('reset'))?`<button onclick="if(confirm('¿Restablecer datos de la demo?'))action('reset')">Restablecer demo</button>`:'')+panel('Eventos',table(['Fecha ISO','Evento','Detalle'],state.logs.map(l=>[esc(l.time),esc(l.event),esc(l.detail)])));break;
    default:html=cloudOverview();break;
  }
  $('content').innerHTML=html;
  if(id==='findings')v3RenderFindingDetail();
  redrawNav();v3PolishButtons();window.scrollTo(0,0);
  v3MotionAfterPage(id,previousPage);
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
