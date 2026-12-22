(() => {
  const app = $('app');
  const content = $('content');
  const shortcuts = {
    m: 'command', o: 'overview', c: 'cloud', g: 'graph', p: 'paths', f: 'findings', a: 'assets',
    i: 'identities', d: 'decisions', s: 'simulation', v: 'verification', u: 'integrations', l: 'audit'
  };
  const severityRank = { Crítica: 4, Alta: 3, Media: 2, Baja: 1 };
  const metricSelector = '.workspace-metric strong:not([data-risk]), .soc-metric-value:not(.word), .cloud-kpi strong, .kpi .num, .v7-kpi strong';
  const assetName = id => assets.find(asset => asset.id === id)?.name || id;

  app.querySelector('.topbar .right')?.insertAdjacentHTML('afterbegin',
    '<button class="icon-button" id="v6-print" title="Imprimir o guardar PDF" aria-label="Imprimir o guardar PDF">⎙</button>');
  app.querySelector('.topbar .search-trigger')?.insertAdjacentHTML('afterend', `
    <div class="v6-dock" role="toolbar" aria-label="Acciones rápidas">
      <button id="v6-play" class="primary" aria-label="Animar la ruta de ataque">▶ <span>Animar ruta</span></button>
      <button id="v6-live" class="live" aria-label="Actividad simulada" aria-expanded="false">
        <i></i><span>Actividad</span><em id="v6-n">0</em>
      </button>
      <button id="v6-hold" class="icon-button" aria-pressed="false" aria-label="Pausar animaciones y actividad" title="Pausar animaciones y actividad">II</button>
      <button id="v6-q" class="icon-button" aria-label="Atajos de teclado">?</button>
    </div>
    <span class="core-load" role="status">Carga no disponible</span>`);
  app.insertAdjacentHTML('beforeend', `
    <a class="v6-skip" href="#content">Saltar al contenido</a>
    <div class="v6-cap" id="v6-cap" hidden aria-live="polite"></div>
    <aside class="v6-feed" id="v6-feed" hidden aria-label="Actividad en vivo">
      <header><b>Actividad en vivo</b><small>Simulada · datos ficticios</small>
        <button id="v6-pause">Pausar</button><button id="v6-x" aria-label="Cerrar">✕</button>
      </header>
      <ol id="v6-list"></ol>
    </aside>
    <div class="v6-help" id="v6-help" hidden role="dialog" aria-label="Atajos de teclado">
      <div><h3>Atajos de teclado</h3><dl>
        <dt>/</dt><dd>Buscar</dd>
        <dt>g + m o g p f a i c</dt><dd>Ir a Centro de mando, Centro SOC, Grafo, Rutas, Vulnerabilidades, Inventario, Identidades, Seguridad cloud</dd>
        <dt>g + d s v u l</dt><dd>Ir a Decisión, Simulación, Verificación, Conectores, Auditoría</dd>
        <dt>r</dt><dd>Animar / detener la ruta de ataque</dd>
        <dt>e</dt><dd>Mostrar u ocultar actividad en vivo</dd>
        <dt>?</dt><dd>Esta ayuda</dd>
        <dt>Esc</dt><dd>Cerrar paneles</dd>
      </dl></div>
    </div>`);

  const help = $('v6-help');
  const feedPanel = $('v6-feed');
  const feedToggle = $('v6-live');
  const replayCaption = $('v6-cap');
  const replayButton = $('v6-play');

  function openGraphAsset(id) {
    if (page !== 'graph') show('graph');
    setTimeout(() => selectNode(id), 60);
  }

  function sortKey(row, column) {
    const value = (row.cells[column]?.textContent || '').trim();
    return severityRank[value] ?? (value !== '' && !Number.isNaN(Number(value))
      ? Number(value)
      : value.toLowerCase());
  }

  function sortTable(header) {
    const table = header.closest('table');
    const body = table.tBodies[0];
    if (!body) return;

    const column = header.cellIndex;
    const ascending = header.getAttribute('aria-sort') !== 'ascending';
    const rows = [...body.rows].sort((first, second) => {
      const a = sortKey(first, column);
      const b = sortKey(second, column);
      const order = a > b ? 1 : a < b ? -1 : 0;
      return ascending ? order : -order;
    });
    body.append(...rows);
    table.querySelectorAll('th[aria-sort]').forEach(cell => cell.removeAttribute('aria-sort'));
    header.setAttribute('aria-sort', ascending ? 'ascending' : 'descending');
  }

  function animateMetric(element) {
    const value = element.textContent.trim();
    if (element.dataset.v6 || !/^\d+$/.test(value)) return;

    element.dataset.v6 = '1';
    const start = performance.now();
    function step(now) {
      const progress = Math.min(1, (now - start) / 800);
      element.textContent = Math.round(Number(value) * (1 - Math.pow(1 - progress, 3)));
      if (progress < 1) requestAnimationFrame(step);
    }
    step(start);
  }

  function decorateView() {
    content.querySelectorAll(metricSelector).forEach(animateMetric);
    for (const header of content.querySelectorAll('thead th')) {
      header.tabIndex = 0;
      header.title = 'Ordenar';
    }
    for (const row of content.querySelectorAll('tbody tr:not([data-inventario-activo])')) {
      if (row.dataset.finding) {
        row.classList.add('v6-row');
        row.title = 'Ver evidencia';
        continue;
      }
      const asset = assets.find(item => row.textContent.includes(item.name) || row.textContent.includes(item.id));
      if (asset) {
        row.classList.add('v6-row');
        row.dataset.a = asset.id;
        row.title = 'Abrir en el grafo de contexto';
      }
    }
  }

  content.addEventListener('click', event => {
    const header = event.target.closest('thead th');
    if (header) {
      sortTable(header);
      return;
    }
    const row = event.target.closest('tr.v6-row');
    if (!row || event.target.closest('button,a,input,select')) return;
    if (row.dataset.finding) v3OpenFindingDetail(row.dataset.finding);
    else openGraphAsset(row.dataset.a);
  });
  decorateView();
  new MutationObserver(decorateView).observe(content, { childList: true });

  const sampleEvents = [
    ['Crítica', 'Lectura masiva detectada en', 'A-06'],
    ['Alta', 'Token de servicio usado desde IP nueva:', 'A-04'],
    ['Media', 'Pico de errores 401 en', 'A-02'],
    ['Baja', 'Escaneo de puertos bloqueado en', 'A-01'],
    ['Alta', 'Rol con permisos amplios invocado:', 'A-05'],
    ['Media', 'Dependencia vulnerable cargada en', 'A-03']
  ];
  const eventColors = { Crítica: 'red', Alta: 'amber', Baja: 'green' };
  const feed = [];
  let feedPaused = false;
  let eventCount = 0;

  function addSampleEvent() {
    if (feedPaused) return;
    const [severity, text, id] = sampleEvents[Math.floor(Math.random() * sampleEvents.length)];
    feed.unshift({ severity, text: `${text} ${assetName(id)}`, id, at: new Date() });
    if (feed.length > 8) feed.pop();
    eventCount++;
    $('v6-n').textContent = eventCount;
    $('v6-list').innerHTML = feed.map(event => `
      <li><button data-a="${esc(event.id)}">
        <span class="badge ${eventColors[event.severity] || ''}">${event.severity}</span>
        ${esc(event.text)}<small>${event.at.toLocaleTimeString('es-PE')} · Abrir en el grafo →</small>
      </button></li>`).join('');
  }

  function setFeed(open) {
    feedPanel.hidden = !open;
    feedToggle.setAttribute('aria-expanded', String(open));
  }

  function setHold(paused) {
    feedPaused = paused;
    app.dataset.motion = paused ? 'static' : 'dynamic';
    document.body.dataset.motion = app.dataset.motion;
    const hold = $('v6-hold');
    hold.setAttribute('aria-pressed', String(paused));
    hold.textContent = paused ? '▶' : 'II';
    hold.setAttribute('aria-label', paused ? 'Reanudar animaciones y actividad' : 'Pausar animaciones y actividad');
    $('v6-pause').textContent = paused ? 'Reanudar' : 'Pausar';
    feedToggle.classList.toggle('off', paused);
  }

  $('v6-hold').addEventListener('click', () => setHold(!feedPaused));
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) setHold(true);
  feedToggle.addEventListener('click', () => setFeed(feedPanel.hidden));
  $('v6-x').addEventListener('click', () => setFeed(false));
  $('v6-pause').addEventListener('click', () => setHold(!feedPaused));
  $('v6-list').addEventListener('click', event => {
    const button = event.target.closest('button[data-a]');
    if (button) openGraphAsset(button.dataset.a);
  });
  for (let i = 0; i < 3; i++) addSampleEvent();
  setInterval(addSampleEvent, 4500);

  const demoRoute = ['A-01', 'A-02', 'A-03', 'A-04', 'A-05', 'A-06'];
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  let activeReplay = null;

  function stopReplay() {
    activeReplay = null;
    replayButton.setAttribute('aria-label', 'Animar la ruta de ataque');
    replayButton.innerHTML = '▶ <span>Animar ruta</span>';
  }

  async function replayDemo() {
    if (activeReplay) {
      stopReplay();
      replayCaption.hidden = true;
      return;
    }

    const replay = Symbol();
    activeReplay = replay;
    replayButton.setAttribute('aria-label', 'Detener recorrido');
    replayButton.innerHTML = '■ <span>Detener</span>';
    if (page !== 'graph') {
      show('graph');
      await wait(600);
    }

    for (const [index, id] of demoRoute.entries()) {
      if (activeReplay !== replay) return;
      const edge = edges.find(item => item[1] === id);
      const detail = edge
        ? `${esc(assetName(edge[0]))} <i>${esc(edge[2])}</i> ${esc(assetName(id))}`
        : `Punto de entrada: ${esc(assetName(id))}`;
      replayCaption.hidden = false;
      replayCaption.innerHTML = `<b>Paso ${index + 1}/${demoRoute.length}</b> · ${detail}`;
      selectNode(id);
      await wait(2000);
    }
    if (activeReplay !== replay) return;

    replayCaption.innerHTML = `<b>Ruta completa</b> · ${esc(assetName(demoRoute[0]))} alcanza
      ${esc(assetName(demoRoute.at(-1)))} en ${demoRoute.length - 1} saltos.
      <button onclick="show('simulation')">Comparar escenarios</button>`;
    stopReplay();
  }

  replayButton.addEventListener('click', replayDemo);
  $('v6-q').addEventListener('click', () => { help.hidden = false; });
  help.addEventListener('click', event => {
    if (event.target === help) help.hidden = true;
  });
  $('v6-print')?.addEventListener('click', () => print());
  app.querySelector('.v6-skip').addEventListener('click', event => {
    event.preventDefault();
    content.tabIndex = -1;
    content.focus();
  });

  let shortcutStarted = 0;
  document.addEventListener('keydown', event => {
    if (event.key === 'Enter' && event.target.matches?.('#content thead th')) {
      sortTable(event.target);
      return;
    }
    if (event.ctrlKey || event.metaKey || event.altKey || getComputedStyle(app).display === 'none'
      || /INPUT|TEXTAREA|SELECT/.test(event.target.tagName) || event.target.isContentEditable) return;

    const key = event.key;
    if (key === 'Escape') {
      help.hidden = true;
      setFeed(false);
      return;
    }
    if (shortcutStarted && Date.now() - shortcutStarted < 1500 && shortcuts[key]) {
      shortcutStarted = 0;
      show(shortcuts[key]);
      return;
    }

    shortcutStarted = key === 'g' ? Date.now() : 0;
    if (key === '?') help.hidden = !help.hidden;
    else if (key === '/') {
      event.preventDefault();
      searchOpen();
    } else if (key === 'r') replayDemo();
    else if (key === 'e') setFeed(feedPanel.hidden);
  });
})();
