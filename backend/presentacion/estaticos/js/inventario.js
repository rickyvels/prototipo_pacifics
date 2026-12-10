const camposInventario = {
  type: 'Tipo',
  owner: 'Responsable',
  critical: 'Criticidad',
  source: 'Fuente'
};
let filtrosInventario = {};
let activoInventario = null;

function abrirInventario(filtros) {
  filtrosInventario = filtros;
  activoInventario = null;
  show('assets');
}

function vistaInventario() {
  const filtros = Object.entries(camposInventario).map(([campo, etiqueta]) => {
    const opciones = [...new Set(assets.map(activo => activo[campo]))]
      .sort((a, b) => a.localeCompare(b, 'es'));
    return `<label><span>${etiqueta}</span><select name="${campo}">
      <option value="">—</option>${opciones.map(valor =>
        `<option value="${esc(valor)}" ${filtrosInventario[campo] === valor ? 'selected' : ''}>${esc(valor)}</option>`
      ).join('')}</select></label>`;
  }).join('');

  const filas = assets.map(activo => `
    <tr data-inventario-activo="${esc(activo.id)}">
      <td><button type="button" class="inventario-abrir" aria-controls="inventario-ficha" aria-expanded="false">
        <b>${esc(activo.name)}</b><small>${esc(activo.id)}</small>
      </button></td>
      <td>${esc(activo.type)}</td><td>${esc(activo.owner)}</td>
      <td>${sev(esc(activo.critical))}</td><td>${esc(activo.source)}</td>
    </tr>`).join('');

  return heading('Inventario de activos', 'Activos del escenario de demostración Andina Pay.') + `
    <div class="inventario">
      <section class="panel inventario-lista" aria-label="Activos">
        <form class="inventario-controles" role="search" aria-label="Buscar en Inventario">
          <label class="inventario-busqueda">
            <span>Buscar activo</span>
            <input type="search" name="busqueda" maxlength="120" value="${esc(filtrosInventario.busqueda || '')}" placeholder="Nombre o ID">
          </label>
          ${filtros}
          <button type="reset">Limpiar filtros</button>
        </form>
        <div class="inventario-resultados" role="status"></div>
        <div class="tablewrap" tabindex="0" role="region" aria-label="Tabla de activos">
          <table><thead><tr><th scope="col">Activo</th><th scope="col">Tipo</th><th scope="col">Responsable</th><th scope="col">Criticidad</th><th scope="col">Fuente</th></tr></thead>
          <tbody>${filas}</tbody></table>
        </div>
        <p class="inventario-vacio" hidden>No hay activos que coincidan con la búsqueda y los filtros.</p>
      </section>
      <aside id="inventario-ficha" class="panel inventario-ficha" aria-labelledby="inventario-titulo" hidden></aside>
    </div>`;
}

function fichaInventario(activo) {
  const asociados = findings.filter(hallazgo => hallazgo[2] === activo.name);
  return `
    <header>
      <div><small>${esc(activo.id)} · ${esc(activo.type)}</small>
      <h3 id="inventario-titulo" tabindex="-1">${esc(activo.name)}</h3></div>
      <button type="button" data-cerrar-ficha aria-label="Cerrar ficha">×</button>
    </header>
    <dl>
      <div><dt>Responsable</dt><dd>${esc(activo.owner)}</dd></div>
      <div><dt>Criticidad del activo</dt><dd>${sev(esc(activo.critical))}</dd></div>
      <div><dt>Fuente del dato</dt><dd>${esc(activo.source)}</dd></div>
    </dl>
    <section aria-labelledby="inventario-hallazgos">
      <h4 id="inventario-hallazgos">Hallazgos asociados <span>${asociados.length}</span></h4>
      ${asociados.length ? `<ul>${asociados.map(hallazgo => `
        <li><button type="button" data-hallazgo="${esc(hallazgo[0])}">
          <small>${esc(hallazgo[0])}</small><b>${esc(hallazgo[1])}</b>
          <span>${sev(prioritized(hallazgo))} <small>Prioridad contextual</small></span>
        </button></li>`).join('')}</ul>` : '<p>Sin hallazgos asociados en la demo.</p>'}
    </section>
    <footer><button type="button" class="primary" data-inventario-grafo>${ico('graph')} Ver en el grafo</button></footer>`;
}

function activarInventario() {
  const vista = document.querySelector('.inventario');
  const form = vista.querySelector('form');
  const ficha = vista.querySelector('.inventario-ficha');
  const filas = [...vista.querySelectorAll('[data-inventario-activo]')];

  function actualizarFicha(moverFoco = false) {
    const activo = assets.find(item => item.id === activoInventario);
    ficha.hidden = !activo;
    ficha.innerHTML = activo ? fichaInventario(activo) : '';
    vista.classList.toggle('con-ficha', Boolean(activo));
    for (const fila of filas) {
      const abierta = fila.dataset.inventarioActivo === activoInventario;
      fila.classList.toggle('seleccionada', abierta);
      fila.querySelector('button').setAttribute('aria-expanded', String(abierta));
    }
    if (moverFoco) ficha.querySelector('h3')?.focus();
  }

  function filtrar() {
    filtrosInventario = Object.fromEntries(new FormData(form));
    const consulta = v3SearchNorm(filtrosInventario.busqueda);
    let total = 0;
    for (const fila of filas) {
      const activo = assets.find(item => item.id === fila.dataset.inventarioActivo);
      const coincide = v3SearchNorm(`${activo.id} ${activo.name}`).includes(consulta)
        && Object.keys(camposInventario).every(campo => !filtrosInventario[campo] || activo[campo] === filtrosInventario[campo]);
      fila.hidden = !coincide;
      if (coincide) total++;
      if (!coincide && activo.id === activoInventario) activoInventario = null;
    }
    vista.querySelector('.inventario-resultados').textContent = `${total} de ${filas.length} activos`;
    vista.querySelector('.inventario-vacio').hidden = total > 0;
    actualizarFicha();
  }

  form.addEventListener('input', filtrar);
  form.addEventListener('submit', evento => evento.preventDefault());
  form.addEventListener('reset', evento => {
    evento.preventDefault();
    for (const campo of form.querySelectorAll('input, select')) campo.value = '';
    filtrar();
  });

  function cerrarFicha() {
    const fila = filas.find(item => item.dataset.inventarioActivo === activoInventario);
    activoInventario = null;
    actualizarFicha();
    fila?.querySelector('button').focus();
  }

  vista.addEventListener('click', evento => {
    const boton = evento.target.closest('button');
    if (!boton) return;
    const fila = boton.closest('[data-inventario-activo]');
    if (fila) {
      activoInventario = fila.dataset.inventarioActivo;
      actualizarFicha(true);
    } else if (boton.hasAttribute('data-cerrar-ficha')) {
      cerrarFicha();
    } else if (boton.dataset.hallazgo) {
      cloudOpenFinding(boton.dataset.hallazgo);
    } else if (boton.hasAttribute('data-inventario-grafo')) {
      v3GraphPinned = null;
      v3GraphInspectorTab = 'relations';
      v3GraphOpenFiltered('all', activoInventario);
    }
  });

  ficha.addEventListener('keydown', evento => {
    if (evento.key === 'Escape') cerrarFicha();
  });
  filtrar();
}
