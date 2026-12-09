(()=>{
const $$=(s,r=document)=>[...r.querySelectorAll(s)],q=s=>document.querySelector(s),wait=ms=>new Promise(r=>setTimeout(r,ms));
const app=q('#app'),VIEWS=['overview','cloud','graph','paths','findings','assets','identities','decisions','simulation','remediation','integrations','audit'];
const name=id=>(assets.find(a=>a.id===id)||{}).name||id;
const right=q('#app .topbar .right');
right?.insertAdjacentHTML('afterbegin','<button class="icon-button" id="v6-print" title="Exportar informe (PDF)" aria-label="Exportar informe">⎙</button>');
app.insertAdjacentHTML('beforeend',`<a class="v6-skip" href="#content">Saltar al contenido</a>
<div class="v6-dock" role="toolbar" aria-label="Acciones rápidas"><button id="v6-play" class="primary" aria-label="Reproducir recorrido">▶ <span>Reproducir ataque</span></button><button id="v6-live" class="live" aria-label="Actividad simulada" aria-expanded="false"><i></i><span>En vivo</span><em id="v6-n">0</em></button><button id="v6-q" aria-label="Atajos de teclado">?</button></div>
<div class="v6-cap" id="v6-cap" hidden aria-live="polite"></div>
<aside class="v6-feed" id="v6-feed" hidden aria-label="Actividad en vivo"><header><b>Actividad en vivo</b><small>Simulada · datos ficticios</small><button id="v6-pause">Pausar</button><button id="v6-x" aria-label="Cerrar">✕</button></header><ol id="v6-list"></ol></aside>
<div class="v6-help" id="v6-help" hidden role="dialog" aria-label="Atajos de teclado"><div><h3>Atajos de teclado</h3><dl><dt>/</dt><dd>Buscar</dd><dt>g + o c g p f a i d s v u l</dt><dd>Ir a Centro SOC, Cloud, Grafo, Rutas, Hallazgos, Activos, Identidades, Decisiones, Simulación, Verificación, Fuentes, Auditoría</dd><dt>r</dt><dd>Reproducir / detener ataque</dd><dt>e</dt><dd>Mostrar u ocultar actividad en vivo</dd><dt>?</dt><dd>Esta ayuda</dd><dt>Esc</dt><dd>Cerrar paneles</dd></dl></div></div>`);
const hlp=q('#v6-help'),feedEl=q('#v6-feed'),cap=q('#v6-cap'),pb=q('#v6-play');
// ir a un activo en el grafo
function go(id){if(page!=='graph')show('graph');setTimeout(()=>selectNode(id),60)}
// ordenar tablas
const RK={'Crítica':4,'Alta':3,'Media':2,'Baja':1},key=(r,i)=>{const s=(r.cells[i]?.textContent||'').trim();return RK[s]??(s===''||isNaN(+s)?s.toLowerCase():+s)};
function sort(th){const tb=th.closest('table'),i=[...th.parentNode.children].indexOf(th),d=th.dataset.d==='1'?-1:1,body=tb.tBodies[0];
[...body.rows].sort((a,b)=>{const x=key(a,i),y=key(b,i);return(x>y?1:x<y?-1:0)*d}).forEach(r=>body.append(r));
$$('th',tb).forEach(h=>{h.removeAttribute('aria-sort');delete h.dataset.d});th.dataset.d=d;th.setAttribute('aria-sort',d>0?'ascending':'descending')}
// números que cuentan, tablas interactivas
const NUM='.workspace-metric strong:not([data-risk]),.soc-metric-value:not(.word),.cloud-kpi strong,.kpi .num';
function deco(){
$$(NUM).forEach(e=>{const v=e.textContent.trim();if(e.dataset.v6||!/^\d+$/.test(v))return;e.dataset.v6=1;const to=+v,t0=performance.now();(function f(t){const p=Math.min(1,(t-t0)/800);e.textContent=Math.round(to*(1-Math.pow(1-p,3)));if(p<1)requestAnimationFrame(f);else e.textContent=v})(t0)});
$$('#content table').forEach(tb=>{$$('thead th',tb).forEach(h=>{h.tabIndex=0;h.title='Ordenar'});$$('tbody tr',tb).forEach(r=>{if(r.dataset.finding){r.classList.add('v6-row');r.title='Ver evidencia';return}const a=assets.find(x=>r.textContent.includes(x.name)||r.textContent.includes(x.id));if(a){r.classList.add('v6-row');r.dataset.a=a.id;r.title='Abrir en Context Graph'}})})}
deco();new MutationObserver(deco).observe(q('#content'),{childList:true});
document.addEventListener('click',e=>{const th=e.target.closest('#content thead th');if(th)return sort(th);
const tr=e.target.closest('#content tr.v6-row');if(tr&&!e.target.closest('button,a,input,select')){if(tr.dataset.finding)v3OpenFindingDetail(tr.dataset.finding);else go(tr.dataset.a)}});
// actividad en vivo (simulada)
const EV=[['Crítica','Lectura masiva detectada en','A-06'],['Alta','Token de servicio usado desde IP nueva:','A-04'],['Media','Pico de errores 401 en','A-02'],['Baja','Escaneo de puertos bloqueado en','A-01'],['Alta','Rol con permisos amplios invocado:','A-05'],['Media','Dependencia vulnerable cargada en','A-03']];
let feed=[],paused=false,cnt=0;
function render(){q('#v6-list').innerHTML=feed.map(e=>`<li><button data-a="${e.id}"><span class="badge ${e.s==='Crítica'?'red':e.s==='Alta'?'amber':e.s==='Baja'?'green':''}">${e.s}</span> ${e.t}<small>${e.at.toLocaleTimeString('es-PE')} · Abrir en el grafo →</small></button></li>`).join('');q('#v6-n').textContent=cnt}
function tick(){if(paused)return;const[s,t,id]=EV[Math.random()*EV.length|0];feed.unshift({s,t:`${t} ${name(id)}`,id,at:new Date()});feed.length=Math.min(feed.length,8);cnt++;render()}
const setFeed=on=>{feedEl.hidden=!on;q('#v6-live').setAttribute('aria-expanded',on)};
q('#v6-live').onclick=()=>setFeed(feedEl.hidden);q('#v6-x').onclick=()=>setFeed(false);
q('#v6-pause').onclick=e=>{paused=!paused;e.target.textContent=paused?'Reanudar':'Pausar';q('#v6-live').classList.toggle('off',paused)};
q('#v6-list').onclick=e=>{const b=e.target.closest('button');if(b)go(b.dataset.a)};
tick();tick();tick();setInterval(tick,4500);
// reproducir la ruta de ataque paso a paso
const ROUTE=['A-01','A-02','A-03','A-04','A-05','A-06'];let run=0;
const stop=()=>{run=0;pb.setAttribute('aria-label','Reproducir recorrido');pb.innerHTML='▶ <span>Reproducir ataque</span>'};
async function replay(){
if(run){stop();cap.hidden=true;return}
const my=run=Date.now();pb.setAttribute('aria-label','Detener recorrido');pb.innerHTML='■ <span>Detener</span>';
if(page!=='graph'){show('graph');await wait(600)}
for(let i=0;i<ROUTE.length&&run===my;i++){const id=ROUTE[i],e=edges.find(x=>x[1]===id);
cap.hidden=false;cap.innerHTML=`<b>Paso ${i+1}/${ROUTE.length}</b> · ${e?`${name(e[0])} <i>${e[2]}</i> ${name(id)}`:`Punto de entrada: ${name(id)}`}`;
selectNode(id);await wait(2000)}
if(run===my){cap.innerHTML=`<b>Ruta completa</b> · ${name(ROUTE[0])} alcanza ${name(ROUTE[5])} en ${ROUTE.length-1} saltos. <button onclick="show('simulation')">Simular corte</button>`;stop()}}
pb.onclick=replay;
// atajos, ayuda, informe, accesibilidad
q('#v6-q').onclick=()=>hlp.hidden=false;hlp.onclick=e=>{if(e.target===hlp)hlp.hidden=true};
q('#v6-print')?.addEventListener('click',()=>print());
q('.v6-skip').onclick=e=>{e.preventDefault();const c=q('#content');c.tabIndex=-1;c.focus()};
let gk=0;const M={o:'overview',c:'cloud',g:'graph',p:'paths',f:'findings',a:'assets',i:'identities',d:'decisions',s:'simulation',v:'remediation',u:'integrations',l:'audit'};
document.addEventListener('keydown',e=>{
if(e.key==='Enter'&&e.target.matches?.('#content thead th'))return sort(e.target);
if(e.ctrlKey||e.metaKey||e.altKey||getComputedStyle(app).display==='none'||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||e.target.isContentEditable)return;
const k=e.key;
if(k==='Escape'){hlp.hidden=true;setFeed(false);return}
if(gk&&Date.now()-gk<1500&&M[k]){gk=0;show(M[k]);return}
gk=k==='g'?Date.now():0;
if(k==='?')hlp.hidden=!hlp.hidden;else if(k==='/'){e.preventDefault();searchOpen()}else if(k==='r')replay();else if(k==='e')setFeed(feedEl.hidden)});
// Actualiza el enlace de la vista para poder volver a abrirla directamente.
const _s=window.show;window.show=function(id){const r=_s.apply(this,arguments);try{if(VIEWS.includes(id)&&id!=='findings')history.replaceState(null,'','#view='+id)}catch(_){}return r};
})();
