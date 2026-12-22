/* El caso del CVE de PHP: seis servidores ficticios ante un CVE real (CVE-2024-4577).
   Dibuja el mapa en [data-mapa] y la tabla de servidores en [data-servidores]. */
(() => {
  "use strict";

  const { t } = window.Pacifics;

  const RESULTADOS = {
    afectado: { es: "Afectado", en: "Affected" },
    libre: { es: "No afectado", en: "Not affected" },
    validar: { es: "Por validar", en: "Needs a check" },
  };

  const SERVIDORES = [
    {
      nombre: "web-clientes-01", php: "8.1.25", sistema: "Windows Server 2019", vistoPor: "Qualys, CrowdStrike", resultado: "afectado",
      motivo: {
        es: "Versión anterior a la 8.1.29, en Windows y con PHP-CGI. Recibe tráfico de internet y corre con una cuenta que llega a la base de clientes. Va primero.",
        en: "Older than 8.1.29, on Windows, running PHP-CGI. It takes internet traffic and runs on an account that reaches the customer database. Goes first.",
      },
      evidencia: {
        es: "Qualys: PHP 8.1.25 en el último escaneo. CrowdStrike: httpd.exe lanza php-cgi.exe con la cuenta svc-despliegue.",
        en: "Qualys: PHP 8.1.25 in the last scan. CrowdStrike: httpd.exe launches php-cgi.exe as svc-despliegue.",
      },
      pendiente: {
        es: "Si se puede explotar con Windows en español. Está demostrado en chino y japonés; en español no se descarta, así que se corrige igual.",
        en: "Whether it can be exploited on Windows in Spanish. It is proven in Chinese and Japanese; in Spanish it is not ruled out, so it gets fixed anyway.",
      },
    },
    {
      nombre: "web-promos-02", php: "8.2.12", sistema: "Windows Server 2016", vistoPor: "CrowdStrike", resultado: "afectado",
      motivo: {
        es: "Una web de promociones antigua que nadie incluyó en el escaneo. Es vulnerable, está en internet y usa la misma cuenta que web-clientes-01.",
        en: "An old promotions site nobody added to the scan. It is vulnerable, on the internet, and runs on the same account as web-clientes-01.",
      },
      evidencia: {
        es: "CrowdStrike: XAMPP con PHP 8.2.12 y conexiones desde IP públicas. De fábrica, XAMPP deja php-cgi.exe accesible en /php-cgi/. Qualys: sin registros de este servidor.",
        en: "CrowdStrike: XAMPP with PHP 8.2.12 and connections from public IPs. By default, XAMPP leaves php-cgi.exe reachable at /php-cgi/. Qualys: no record of this server.",
      },
      pendiente: { es: "Quién es responsable del servidor y, como en los demás, si se puede explotar con Windows en español.", en: "Who owns the server and, as with the others, whether it can be exploited on Windows in Spanish." },
    },
    {
      nombre: "intranet-docs-01", php: "8.1.20", sistema: "Windows Server 2019", vistoPor: "Qualys, CrowdStrike", resultado: "afectado",
      motivo: {
        es: "Es vulnerable, pero solo responde en la red interna y su cuenta no llega a datos sensibles. Hay que corregirlo; puede ir después.",
        en: "It is vulnerable, but only answers on the internal network and its account does not reach sensitive data. It needs fixing; it can go later.",
      },
      evidencia: {
        es: "Qualys: PHP 8.1.20 con Apache. CrowdStrike: sin conexiones entrantes desde fuera de la red.",
        en: "Qualys: PHP 8.1.20 with Apache. CrowdStrike: no inbound connections from outside the network.",
      },
      pendiente: { es: "Lo mismo que en web-clientes-01: si se puede explotar con Windows en español.", en: "Same as web-clientes-01: whether it can be exploited on Windows in Spanish." },
    },
    {
      nombre: "srv-reportes-03", php: { es: "Sin dato", en: "Unknown" }, sistema: "Windows Server 2012 R2", vistoPor: "Qualys, CrowdStrike", resultado: "validar",
      motivo: {
        es: "Hay un php-cgi.exe en el disco, pero ninguna fuente dice qué versión es ni si Apache lo deja accesible. Alguien tiene que entrar a mirarlo.",
        en: "There is a php-cgi.exe on disk, but no source says which version it is or whether Apache exposes it. Someone has to go and look.",
      },
      evidencia: { es: "CrowdStrike: archivo presente, sin ejecuciones registradas. Qualys: escaneo sin credenciales.", en: "CrowdStrike: file present, no recorded executions. Qualys: unauthenticated scan." },
      pendiente: { es: "La versión de PHP y si se llega a él desde la red.", en: "The PHP version, and whether it can be reached over the network." },
    },
    {
      nombre: "api-pagos-01", php: "8.2.10", sistema: "Ubuntu 22.04", vistoPor: "Qualys", resultado: "libre",
      motivo: {
        es: "La versión está dentro del rango, pero este CVE solo afecta a PHP en Windows. Quien mire solo la versión lo marcará por error.",
        en: "The version is in range, but this CVE only affects PHP on Windows. Anyone checking the version alone will flag it by mistake.",
      },
      evidencia: { es: "Qualys: Ubuntu 22.04, PHP 8.2.10 con PHP-FPM.", en: "Qualys: Ubuntu 22.04, PHP 8.2.10 with PHP-FPM." },
      pendiente: { es: "Nada para este CVE.", en: "Nothing for this CVE." },
    },
    {
      nombre: "portal-rrhh-01", php: "8.3.12", sistema: "Windows Server 2022", vistoPor: "Qualys, CrowdStrike", resultado: "libre",
      motivo: {
        es: "Tiene la corrección, que llegó con la 8.3.8, y también la 8.3.12, que cerró una forma de saltársela (CVE-2024-8926).",
        en: "It has the fix, which shipped in 8.3.8, and also 8.3.12, which closed a way around it (CVE-2024-8926).",
      },
      evidencia: { es: "Qualys y CrowdStrike coinciden: PHP 8.3.12.", en: "Qualys and CrowdStrike agree: PHP 8.3.12." },
      pendiente: { es: "Nada para este CVE.", en: "Nothing for this CVE." },
    },
  ];

  /* ---- Mapa ------------------------------------------------------------- */

  // Posición de cada punto, y de sus rótulos respecto al punto, en los dos formatos.
  const PLANOS = {
    ancho: {
      caja: "0 0 1120 310",
      internet: { x: 80, y: 155, rotulo: 34 }, a: { x: 400, y: 112, rotulo: -60 }, b: { x: 400, y: 198, rotulo: 34 },
      cuenta: { x: 735, y: 155, rotulo: 34 }, datos: { x: 1035, y: 155, rotulo: 34 },
    },
    alto: {
      caja: "0 0 360 560",
      internet: { x: 180, y: 58, rotulo: -22 }, a: { x: 70, y: 190, rotulo: 34 }, b: { x: 290, y: 190, rotulo: 34 },
      cuenta: { x: 180, y: 345, rotulo: -2, alLado: 24 }, datos: { x: 180, y: 480, rotulo: 34 },
    },
  };
  const ALTO_LINEA = 19;

  // abierto: los dos servidores son vulnerables. parche: solo se corrigió el primero. corte: la cuenta perdió el permiso.
  const ESTADOS = {
    abierto: { parcheado: false, cortado: false },
    parche: { parcheado: true, cortado: false },
    corte: { parcheado: true, cortado: true },
  };

  const DESCRIPCIONES = {
    abierto: {
      es: "Mapa: desde internet se llega a web-clientes-01 y a web-promos-02. Los dos usan la cuenta svc-despliegue, que llega a la base db-clientes. Los dos caminos están abiertos.",
      en: "Map: the internet reaches web-clientes-01 and web-promos-02. Both run on the svc-despliegue account, which reaches the db-clientes database. Both paths are open.",
    },
    parche: {
      es: "Mapa: web-clientes-01 está parcheado y su camino, cerrado. Desde internet todavía se llega a web-promos-02, de ahí a la cuenta svc-despliegue y a la base db-clientes.",
      en: "Map: web-clientes-01 is patched and its path is closed. The internet still reaches web-promos-02, then the svc-despliegue account and the db-clientes database.",
    },
    corte: {
      es: "Mapa: la cuenta svc-despliegue ya no llega a la base db-clientes. web-promos-02 sigue siendo vulnerable.",
      en: "Map: the svc-despliegue account no longer reaches the db-clientes database. web-promos-02 is still vulnerable.",
    },
  };

  // Curva entre dos puntos y su punto medio, donde se dibuja el corte.
  function trazo(desde, hasta, tipo) {
    if (tipo === "esquina") {
      return {
        d: `M${desde.x} ${desde.y}Q${hasta.x} ${desde.y} ${hasta.x} ${hasta.y}`,
        medio: { x: (desde.x + 3 * hasta.x) / 4, y: (3 * desde.y + hasta.y) / 4 },
      };
    }
    const medio = { x: (desde.x + hasta.x) / 2, y: (desde.y + hasta.y) / 2 };
    const controles = tipo === "vertical"
      ? `${desde.x} ${medio.y} ${hasta.x} ${medio.y}`
      : `${medio.x} ${desde.y} ${medio.x} ${hasta.y}`;
    return { d: `M${desde.x} ${desde.y}C${controles} ${hasta.x} ${hasta.y}`, medio };
  }

  const marcaDeCorte = ({ x, y }) =>
    `<circle class="corte-fondo" cx="${x}" cy="${y}" r="15"/><path class="corte" d="M${x - 7} ${y - 7}l14 14m0 -14l-14 14"/>`;

  function rotulo(punto, nombre, lineas, clase = "") {
    const { alLado = 0 } = punto; // separación a la derecha del punto; sin ella el rótulo va centrado
    const x = punto.x + alLado;
    const inicio = punto.y + punto.rotulo;
    const base = alLado ? "rotulo rotulo--lado" : "rotulo";
    const textos = lineas.map((linea, i) =>
      `<text class="${base} rotulo--2 ${clase}" x="${x}" y="${inicio + ALTO_LINEA * (i + 1)}">${t(linea)}</text>`);
    return `<text class="${base}" x="${x}" y="${inicio}">${nombre}</text>${textos.join("")}`;
  }

  function dibujarPlano(formato, { parcheado, cortado }) {
    const p = PLANOS[formato];
    const [entrada, salida] = formato === "alto" ? ["vertical", "esquina"] : ["horizontal", "horizontal"];
    const tramos = [
      { ...trazo(p.internet, p.a, entrada), clase: parcheado ? "" : "tramo--abierto" },
      { ...trazo(p.a, p.cuenta, salida), clase: parcheado ? "tramo--cerrado" : "tramo--abierto", corte: parcheado },
      { ...trazo(p.internet, p.b, entrada), clase: "tramo--abierto" },
      { ...trazo(p.b, p.cuenta, salida), clase: "tramo--abierto" },
      { ...trazo(p.cuenta, p.datos, entrada), clase: cortado ? "tramo--cerrado" : "tramo--abierto", corte: cortado },
    ];
    const circulo = ({ x, y }, clase) => `<circle class="nodo ${clase}" cx="${x}" cy="${y}" r="10"/>`;
    return `<svg class="${formato}" viewBox="${p.caja}" aria-hidden="true" focusable="false">
      ${tramos.map(({ d, clase }) => `<path class="tramo ${clase}" d="${d}"/>`).join("")}
      ${tramos.filter(({ corte }) => corte).map(({ medio }) => marcaDeCorte(medio)).join("")}
      ${circulo(p.internet, "")}${circulo(p.a, parcheado ? "" : "nodo--expuesto")}${circulo(p.b, "nodo--expuesto")}${circulo(p.cuenta, "nodo--lleno")}
      <rect class="nodo ${cortado ? "" : "nodo--expuesto"}" x="${p.datos.x - 11}" y="${p.datos.y - 11}" width="22" height="22"/>
      ${rotulo(p.internet, "Internet", [])}
      ${parcheado
        ? rotulo(p.a, "web-clientes-01", ["PHP 8.3", { es: "ticket cerrado", en: "ticket closed" }])
        : rotulo(p.a, "web-clientes-01", ["PHP 8.1.25", { es: "vulnerable", en: "vulnerable" }], "rotulo--peligro")}
      ${rotulo(p.b, "web-promos-02", ["PHP 8.2.12", { es: "nadie lo escaneó", en: "never scanned" }], "rotulo--peligro")}
      ${rotulo(p.cuenta, "svc-despliegue", [{ es: "la misma cuenta", en: "the same account" }])}
      ${cortado
        ? rotulo(p.datos, "db-clientes", [{ es: "ya no se llega", en: "out of reach" }])
        : rotulo(p.datos, "db-clientes", [parcheado ? { es: "se sigue llegando", en: "still reachable" } : { es: "datos de clientes", en: "customer data" }], "rotulo--peligro")}
    </svg>`;
  }

  function dibujarMapa(el) {
    const nombre = el.dataset.mapa;
    el.setAttribute("role", "img");
    el.setAttribute("aria-label", t(DESCRIPCIONES[nombre]));
    el.innerHTML = dibujarPlano("ancho", ESTADOS[nombre]) + dibujarPlano("alto", ESTADOS[nombre]);
  }

  /* ---- Tabla de servidores ---------------------------------------------- */

  const COLUMNAS = [
    { es: "Servidor", en: "Server" }, "PHP", { es: "Sistema", en: "System" },
    { es: "Visto por", en: "Seen by" }, { es: "Resultado", en: "Result" },
  ];

  const fila = (servidor, indice, elegido) => `
    <tr data-fila="${indice}" class="${indice === elegido ? "elegida" : ""}">
      <th scope="row"><button type="button" aria-pressed="${indice === elegido}">${servidor.nombre}</button></th>
      <td>${t(servidor.php)}</td><td>${servidor.sistema}</td><td>${servidor.vistoPor}</td>
      <td><span class="resultado resultado--${servidor.resultado}">${t(RESULTADOS[servidor.resultado])}</span></td>
    </tr>`;

  const dato = (nombre, valor) => `<div><dt>${t(nombre)}</dt><dd>${t(valor)}</dd></div>`;

  const ficha = (servidor) => `
    <h3>${servidor.nombre}</h3>
    <p>${t(servidor.motivo)}</p>
    <dl>
      ${dato({ es: "Sistema", en: "System" }, `${servidor.sistema}, PHP ${t(servidor.php).toLowerCase()}`)}
      ${dato({ es: "Evidencia", en: "Evidence" }, servidor.evidencia)}
      ${dato({ es: "Falta confirmar", en: "Still to confirm" }, servidor.pendiente)}
    </dl>`;

  function dibujarServidores(el, elegido) {
    el.innerHTML = `
      <table class="tabla">
        <caption class="sr-only">${t({ es: "Servidores revisados. Elige uno para ver la evidencia.", en: "Servers reviewed. Pick one to see the evidence." })}</caption>
        <thead><tr>${COLUMNAS.map((columna) => `<th scope="col">${t(columna)}</th>`).join("")}</tr></thead>
        <tbody>${SERVIDORES.map((servidor, i) => fila(servidor, i, elegido)).join("")}</tbody>
      </table>
      <div class="ficha" aria-live="polite">${ficha(SERVIDORES[elegido])}</div>`;
  }

  function elegir(el, indice) {
    el.dataset.elegido = indice;
    el.querySelectorAll("[data-fila]").forEach((tr) => {
      const activa = Number(tr.dataset.fila) === indice;
      tr.classList.toggle("elegida", activa);
      tr.querySelector("button").setAttribute("aria-pressed", String(activa));
    });
    el.querySelector(".ficha").innerHTML = ficha(SERVIDORES[indice]);
  }

  document.addEventListener("click", (evento) => {
    const tr = evento.target.closest("[data-fila]");
    if (tr) elegir(tr.closest("[data-servidores]"), Number(tr.dataset.fila));
  });

  function dibujarTodo() {
    document.querySelectorAll("[data-mapa]").forEach(dibujarMapa);
    document.querySelectorAll("[data-servidores]").forEach((el) => dibujarServidores(el, Number(el.dataset.elegido || 0)));
  }

  Object.assign(window.Pacifics, { dibujarMapa });
  document.addEventListener("idioma", dibujarTodo);
})();
