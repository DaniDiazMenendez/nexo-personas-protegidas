"use strict";
const { nodes, links, stages, createState, advance, approve, visibleRecord, savings, originalValue, candidateValue, createException, expireException, transitionException, originalPdf } = Nexo;
const $ = (id) => document.getElementById(id);
let state = createState();
let timer = null;
let view = "vision";
let selectedNode = "api";
let exception = createException();
let exceptionTimer = null;
let pdfUrl = null;
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

function stop() { clearInterval(timer); timer = null; }
function changeStep(index) {
  stop();
  // Replaying an earlier step invalidates its downstream confirmation.
  state = { ...state, step: index, approved: index > 3 ? state.approved : false, reviewed: index > 3 ? state.reviewed : false, savedValue: index > 3 ? state.savedValue : null, blocked: undefined };
  if (index > 3 && !state.approved) state.step = 3;
  if (index > 3 && state.approved && state.savedValue === null) state.savedValue = Number(candidateValue(state));
  render();
}
function next() {
  state = advance(state);
  if (state.blocked || state.step === 5) stop();
  render();
}
function play() {
  if (timer) { stop(); render(); return; }
  if (state.step === 5) state = { ...createState(), module: state.module, role: state.role, scenario: state.scenario };
  if (state.step === 3 && !state.approved) { next(); return; }
  if (state.step === 2 && state.scenario === "error") { next(); return; }
  timer = setInterval(next, 2600);
  render();
}
function switchView() {
  const requested = location.hash.slice(1);
  view = ["vision", "proceso", "arquitectura", "privacidad"].includes(requested) ? requested : "vision";
  render();
}
function intro(kicker, title, subtitle) {
  return `<div class="section-label">${kicker}</div><h2 class="page-title">${title}</h2><p class="page-subtitle">${subtitle}</p>`;
}
function vision() {
  return `${intro("LA OPORTUNIDAD", "Automatizar no debería<br>significar exponer.", "Una plataforma modular para liberar tiempo operativo y mantener la información confidencial bajo gobierno de Personas.")}
    <div class="metrics">
      <article><span class="metric-label">DOCUMENTOS / MES</span><strong>1.200</strong><p>Volumen ficticio de referencia</p><div class="spark"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div></article>
      <article><span class="metric-label">TIEMPO POR DOCUMENTO</span><strong>18 <small>→</small> 5<small> min</small></strong><p>Manual → asistido, supuesto ilustrativo</p><div class="mini-bars"><span></span><span></span></div></article>
      <article class="accent"><span class="metric-label">CAPACIDAD LIBERADA</span><strong>${savings(1200, 18, 5)}<small> h/mes</small></strong><p>Potencial bajo estos supuestos</p><span class="metric-arrow">↗</span></article>
    </div>
    <div class="comparison"><article class="before"><div class="section-label">HOY / FRICCIÓN OPERATIVA</div><h3>El proceso depende<br>de las personas.</h3><ul><li>Planillas, PDFs y correos dispersos</li><li>Lectura y transcripción repetitivas</li><li>Permisos amplios para resolver urgencias</li><li>Difícil reconstrucción de quién accedió</li></ul><div class="paper-stack" aria-hidden="true"><span>PDF</span><span>XLS</span><span>MAIL</span></div></article>
    <article class="after"><div class="section-label">PROPUESTA / CONTROL POR DISEÑO</div><h3>La plataforma asiste.<br>Personas mantiene el control.</h3><ul><li>Lectura con IA y validación humana</li><li>BD dedicada y columnas protegidas</li><li>Acceso por rol, ámbito y propósito</li><li>Excepciones temporales y auditadas</li></ul><a href="#proceso" class="inline-link">Ver cómo funciona <span>→</span></a></article></div>
    <div class="callout"><span>◇</span><div><strong>Separar la base es el comienzo, no la garantía.</strong><p>La confidencialidad depende también de quién controla las claves, las identidades y el backend que puede descifrar.</p></div></div>
    <p class="small">Escenario ilustrativo: 1.200 × (18 − 5) / 60 = 260 h/mes. No es una medición, ahorro garantizado ni sustitución de personal.</p>`;
}
function recordCard() {
  const raw = state.step >= 4 ? state.savedValue : candidateValue(state);
  const valid = raw !== "" && raw !== null && Number.isFinite(Number(raw));
  const record = visibleRecord(state.role, state.module, valid ? Number(raw) : originalValue(state.module));
  const extracted = state.step >= 2 && !(state.scenario === "error" && state.step === 2);
  return `<article class="document-card">
    <div class="document-top"><span class="file-icon">▤</span><div><strong>${record.document}</strong><span>Documento sintético · sin datos reales</span></div><span class="pill">${state.step === 5 ? "Consulta" : state.step >= 4 ? "Protegido" : "En proceso"}</span></div>
    <div class="record-fields"><div><span>PERSONA / ÁMBITO</span><strong>${record.person}</strong></div><div><span>PERÍODO</span><strong>${record.period}</strong></div><div><span>${record.label.toUpperCase()}</span><strong class="sensitive">${extracted ? (state.role === "people" && !valid ? "Valor pendiente de corrección" : record.value) : "Pendiente de lectura"}</strong></div><div><span>ESTADO DE EXTRACCIÓN</span><strong>${state.role !== "people" ? "Detalle no expuesto" : state.approved ? "Revisado por Personas" : extracted ? (state.scenario === "review" ? "76% · revisar original" : "98% · confirmar original") : state.scenario === "error" && state.step === 2 ? "Servicio no disponible" : "Pendiente"}</strong></div></div>
    <div class="record-access"><span>◇</span> ${record.access}</div>
  </article>`;
}
function reviewPanel() {
  if (state.role !== "people") return `<div class="callout"><span>◇</span><div><strong>Original y edición disponibles solo para Personas.</strong><p>El rol seleccionado no puede revisar el documento ni modificar sus campos.</p></div></div>`;
  const original = visibleRecord("people", state.module);
  return `<div class="review-grid"><article class="source-document"><div class="section-label">ORIGINAL / VISTA DEL PDF FICTICIO</div><div class="paper-preview"><div class="paper-brand">nexo. <span>DOCUMENTO DEMO</span></div><h3>${state.module === "payroll" ? "Resumen de remuneración" : "Evaluación de desempeño"}</h3><p>${original.person}<br>${original.period}</p><div class="paper-value"><span>${original.label}</span><strong>${original.value}</strong></div><p class="paper-stamp">FICTICIO · SIN VALIDEZ LABORAL O LEGAL</p></div><a id="download-pdf" class="inline-link" download="${original.document}">Descargar PDF original ↓</a><p class="small">Vista recreada del documento. El PDF descargable contiene los mismos datos.</p></article>
    <article class="extraction-form"><div class="section-label">EXTRACCIÓN / REVISIÓN DE PERSONAS</div><h3>Compará y corregí.</h3><p>La lectura propone un valor. Tu corrección se conserva al guardar y consultar.</p><label for="candidate">${original.label}${state.module === "payroll" ? " (CLP, sin separadores)" : " (de 0 a 5, mayor que 0)"}</label><input id="candidate" type="number" min="${state.module === "payroll" ? "1" : "0.1"}" ${state.module === "performance" ? 'max="5"' : ""} step="${state.module === "payroll" ? "1" : "0.1"}" ${state.approved ? "disabled" : ""}>
    ${state.scenario === "review" && !state.approved ? `<div class="review-warning">Confianza 76%: el valor propuesto difiere del original. Revisá la transcripción.</div>` : ""}
    <label class="review-check"><input id="reviewed" type="checkbox" ${state.reviewed ? "checked" : ""} ${state.approved ? "disabled" : ""}><span>Comparé los campos con el documento y confirmo el valor revisado.</span></label><p class="small">No se modifica el original. Una edición invalida la confirmación previa.</p></article></div>`;
}
function roleSelect() {
  return `<label class="inline-control">Ver como <select id="role"><option value="people" ${state.role === "people" ? "selected" : ""}>Personas</option><option value="lead" ${state.role === "lead" ? "selected" : ""}>Jefatura</option><option value="it" ${state.role === "it" ? "selected" : ""}>TI / Operaciones</option></select></label>`;
}
function process() {
  const stage = stages[state.step];
  return `${intro("RECORRIDO EN VIVO", "De un PDF a un dato protegido.", "Seguí el circuito del documento. Cambiá el proceso, el rol o el escenario para explorar qué sucede.")}
    <div class="toolbar">${roleSelect()}<label class="inline-control">Escenario <select id="scenario"><option value="normal" ${state.scenario === "normal" ? "selected" : ""}>Extracción normal</option><option value="review" ${state.scenario === "review" ? "selected" : ""}>Baja confianza</option><option value="error" ${state.scenario === "error" ? "selected" : ""}>Servicio IA no disponible</option></select></label></div>
    <div class="flow-strip">${stages.map((s, i) => `<button data-step="${i}" class="${state.step === i ? "current" : state.step > i ? "complete" : ""}" aria-label="Etapa ${i + 1}: ${s.name}" ${state.step === i ? 'aria-current="step"' : ""}><span>${i + 1}</span>${s.verb}</button>`).join("")}</div>
    <div class="stage-detail"><div class="stage-number">0${state.step + 1}</div><div><div class="section-label">ETAPA ACTIVA</div><h3>${stage.name}</h3><p>${stage.description}</p><span class="control-label">◇ ${stage.control}</span></div></div>
    ${recordCard()}
    ${state.step === 3 ? reviewPanel() : ""}
    ${state.step === 3 ? `<div class="validation"><div><strong>${state.approved ? "Revisión confirmada" : "Esperando validación humana"}</strong><p>${state.scenario === "review" ? "Confianza baja: contrastá el valor con el original ficticio antes de confirmar." : "La IA propone. Personas confirma el resultado antes de persistirlo."}</p></div><button id="approve" class="primary" ${state.approved || state.role !== "people" ? "disabled" : ""}>${state.approved ? "✓ Confirmado" : "Confirmar revisión"}</button></div>` : ""}
    ${state.step === 2 && state.scenario === "error" ? `<div class="error-box" role="alert"><strong>Extracción no disponible</strong><p>No se guarda un resultado incompleto. El documento queda pendiente.</p><button id="retry" class="secondary">Reintentar (simulado)</button></div>` : ""}
    <div class="active-services"><span class="section-label">SERVICIOS EN ESTA ETAPA</span><div>${stage.active.map(id => `<span class="service-chip">${nodes.find(n => n.id === id).service}</span>`).join("")}</div></div>
    <a href="#arquitectura" class="inline-link">Ver estos componentes en Azure →</a><p class="small">Roles, extracción, cifrado y permisos son representaciones visuales. Este navegador no aplica seguridad productiva.</p>`;
}
function diagram() {
  const stage = stages[state.step];
  const paths = links.map(([from, to], i) => {
    const a = nodes.find(n => n.id === from), b = nodes.find(n => n.id === to);
    const active = stage.links.includes(i);
    return `<path class="connection ${active ? "lit" : ""}" d="M${a.x + 100},${a.y + 45} L${b.x + 100},${b.y + 45}" marker-end="url(#${active ? "arrow-lit" : "arrow"})"/>`;
  }).join("");
  const cards = nodes.map(n => `<g class="node ${stage.active.includes(n.id) ? "lit" : ""} ${selectedNode === n.id ? "selected" : ""}" data-node="${n.id}" tabindex="0" role="button" aria-label="${n.service}: ${n.name}" aria-pressed="${selectedNode === n.id}" transform="translate(${n.x},${n.y})"><rect width="200" height="90" rx="12"/><text class="node-icon" x="16" y="30">${n.icon}</text><circle cx="183" cy="18" r="4"/><text x="16" y="54" class="node-title">${n.name}</text><text x="16" y="74" class="node-service">${n.service}</text></g>`).join("");
  return `<div class="architecture-scroll"><svg class="architecture" viewBox="0 0 740 705" role="group" aria-label="Diagrama de arquitectura Azure, seleccioná un componente para ver su función"><defs><marker id="arrow" markerWidth="7" markerHeight="7" refX="7" refY="3.5" orient="auto"><path d="M0 0 7 3.5 0 7" fill="#adc2c4"/></marker><marker id="arrow-lit" markerWidth="7" markerHeight="7" refX="7" refY="3.5" orient="auto"><path d="M0 0 7 3.5 0 7" fill="#078878"/></marker></defs><rect x="10" y="207" width="720" height="482" rx="18" class="network-zone"/><text x="28" y="228" class="network-label">RED PRIVADA · PRIVATE ENDPOINTS PARA DATOS, IA Y CLAVES</text>${paths}${cards}</svg></div>`;
}
function architecture() {
  const node = nodes.find(n => n.id === selectedNode);
  return `${intro("ARQUITECTURA AZURE / PROPUESTA", "El recorrido, por dentro.", "Las conexiones activas se iluminan con cada etapa. Seleccioná un componente para entender su responsabilidad.")}
    <div class="diagram-header"><span class="pill">ETAPA ${state.step + 1} / ${stages[state.step].name}</span><div class="legend"><span><i></i> Activo</span><span><i></i> En espera</span></div></div>
    ${diagram()}<div class="node-detail"><span class="detail-icon">${node.icon}</span><div><div class="section-label">${node.service}</div><h3>${node.name}</h3><p>${node.detail}</p></div></div>${responsibilities()}
    <div class="callout"><span>!</span><div><strong>Las luces representan participación, no encendido de infraestructura.</strong><p>El diagrama muestra relaciones lógicas. La API coordina llamadas, respuestas y confirmaciones; no es un esquema de paquetes ni un despliegue real.</p></div></div>
    <details><summary>Decisiones para llevar esta propuesta a producción</summary><ul class="detail-list"><li>Web expuesta por HTTPS; backend y recursos de datos integrados a una red privada con DNS y acceso público restringido.</li><li>Configurar endpoints privados soportados y conectividad de App Service; dibujar un perímetro no implementa aislamiento.</li><li>Validar compatibilidad del driver y tipos de columnas con Always Encrypted. Consultas sobre campos cifrados tienen restricciones.</li><li>La extracción ve el documento autorizado antes del cifrado por columna. Revisar región, retención y uso de datos del servicio.</li><li>Separar administradores de SQL, Key Vault, identidades y despliegue del backend. Quien controle el backend autorizado puede intentar acceder a texto claro.</li><li>Definir políticas de retención, respaldo, recuperación de claves y acceso excepcional con gobierno de Personas.</li></ul></details>`;
}
function responsibilities() {
  return `<section class="governance"><div class="section-label">DOS RESPONSABILIDADES / UNA FRONTERA DE CONFIANZA</div><h3>TI opera. Personas gobierna el contenido.</h3><div class="governance-grid"><article><span class="owner-label">TI / OPERACIÓN</span><h4>Plataforma disponible</h4><ul><li>Web, API, red y continuidad operativa</li><li>Salud de servicios y metadatos sin contenido</li><li>Administración SQL sin claves de columnas</li></ul><strong>No implica permiso para leer remuneraciones.</strong></article><article><span class="owner-label">PERSONAS / GOBIERNO</span><h4>Información protegida</h4><ul><li>Documentos, revisión y ámbitos de acceso</li><li>Gobierno de permisos sobre Key Vault</li><li>Aprobación de excepciones y su alcance</li></ul><strong>Claves fuera del control exclusivo de TI.</strong></article></div><div class="trust-boundary"><span>◇</span><p><strong>Backend autorizado = frontera de confianza.</strong> Custodia de claves y despliegue de código deben tener separación de funciones y aprobación independiente. Si TI controla código, identidad y claves a la vez, podría acceder a texto claro.</p></div><div class="key-route"><span>Personas aprueba permisos</span><b>→</b><span>Key Vault custodia claves</span><b>→</b><span>API autorizada cifra / descifra</span><b>→</b><span>SQL recibe columnas cifradas</span></div><p class="small">Propuesta de gobierno: confirmar responsables reales antes de implementar. No se excluyen todos los administradores privilegiados por el solo hecho de separar la BD.</p></section>`;
}
function exceptionCountdown() {
  return `${String(Math.max(0, Math.ceil((exception.expiresAt - Date.now()) / 1000))).padStart(2, "0")}:00`;
}
function auditTrail() {
  return `<div class="permission-table audit-table"><table><caption>Auditoría ficticia · ticket DEMO-128 · sin datos sensibles</caption><thead><tr><th>Hora UTC</th><th>Actor</th><th>Evento</th><th>Resultado</th></tr></thead><tbody>${exception.events.length ? exception.events.map(entry => `<tr><td>${new Date(entry.at).toISOString().slice(11, 19)}</td><td>${entry.actor}</td><td>${entry.event}</td><td>${entry.outcome}</td></tr>`).join("") : `<tr><td colspan="4">Sin eventos. Solicitá una excepción como TI.</td></tr>`}</tbody></table></div>`;
}
function privacy() {
  return `${intro("PRIVACIDAD Y CONTROL", "Operar no es lo mismo<br>que ver el contenido.", "Personas gobierna la información. TI mantiene la plataforma. Las excepciones no se convierten en acceso permanente.")}
    <div class="toolbar">${roleSelect()}<span class="pill">Permisos ficticios</span></div>${recordCard()}
    <div class="permission-table"><table><caption>Matriz de acceso propuesta</caption><thead><tr><th>Capacidad</th><th>Personas</th><th>Jefatura</th><th>TI</th></tr></thead><tbody><tr><th>Detalle sensible</th><td>Su ámbito</td><td>No</td><td>No</td></tr><tr><th>Validar extracción</th><td>Sí</td><td>No</td><td>No</td></tr><tr><th>Datos agregados</th><td>Su ámbito</td><td>Su equipo</td><td>No</td></tr><tr><th>Salud operativa</th><td>Estado</td><td>Estado</td><td>Sí</td></tr></tbody></table></div>
    <div class="exception-card"><div class="section-label">ACCESO EXCEPCIONAL DE TI</div><h3>Un incidente no justifica acceso ilimitado.</h3><p>Ejemplo: ticket DEMO-128, diagnóstico de un registro. Requiere propósito, aprobación de Personas, alcance mínimo y vencimiento de 30 minutos.</p>
    <div class="exception-flow"><span class="${exception.status !== "none" ? "done" : ""}">1. Solicitud</span><span class="${["approved", "revoked", "expired"].includes(exception.status) ? "done" : ""}">2. Aprobación</span><span class="${["revoked", "expired"].includes(exception.status) ? "done" : ""}">3. Revocación</span></div>
    <p class="exception-status" role="status">${exception.blocked || (exception.status === "none" ? "No hay una excepción vigente." : exception.status === "requested" ? "Solicitud registrada. El acceso sigue denegado hasta la aprobación." : exception.status === "approved" ? "Diagnóstico mínimo autorizado (simulado). El detalle sensible continúa oculto." : exception.status === "expired" ? "Vigencia vencida. Acceso revocado automáticamente y evento registrado." : "Excepción revocada. La autorización temporal ya no está vigente.")}</p>
    ${exception.status === "approved" ? `<div class="countdown"><div><span>VIGENCIA RESTANTE / RELOJ ACELERADO</span><strong id="exception-countdown">${exceptionCountdown()}</strong></div><p>30 minutos simulados en 30 segundos reales.<br>Al llegar a cero se revoca automáticamente.</p></div>` : ""}
    <div class="exception-buttons"><button id="request" class="secondary" ${state.role !== "it" || exception.status !== "none" ? "disabled" : ""}>Solicitar como TI</button><button id="grant" class="primary" ${state.role !== "people" || exception.status !== "requested" ? "disabled" : ""}>Aprobar como Personas</button><button id="revoke" class="secondary" ${!["people", "it"].includes(state.role) || exception.status !== "approved" ? "disabled" : ""}>Revocar acceso</button><button id="clear-exception" class="text-button">Reiniciar ejemplo</button></div>
    <p class="small">Cambiá a TI para solicitar y a Personas para aprobar. El reloj es demostrativo: no emite ni revoca credenciales reales. Reiniciar limpia este ejemplo y su registro.</p>${auditTrail()}</div>${responsibilities()}
    <div class="security-grid"><article><span>01 / EN REPOSO</span><h3>TDE</h3><p>Protege archivos y respaldos. No impide que un usuario con permisos SQL consulte los datos.</p></article><article><span>02 / POR COLUMNA</span><h3>Always Encrypted</h3><p>Cifra desde el cliente autorizado. El motor SQL no recibe las claves de descifrado de esas columnas.</p></article><article><span>03 / POR GOBIERNO</span><h3>Separación de funciones</h3><p>Personas controla las aprobaciones. TI no debería controlar simultáneamente claves, identidad y código que descifra.</p></article></div>
    <div class="callout"><span>◇</span><div><strong>Sin una promesa de confidencialidad absoluta.</strong><p>La seguridad requiere controles sobre administradores privilegiados, código, claves, registros y originales. Ocultar campos en una web no reemplaza la autorización del backend.</p></div></div>`;
}
function updateException() {
  const previous = exception.status;
  exception = expireException(exception, Date.now());
  if (exception.status !== "approved") { clearInterval(exceptionTimer); exceptionTimer = null; }
  if (exception.status !== previous) render();
  else if ($("exception-countdown")) $("exception-countdown").textContent = exceptionCountdown();
}
function exceptionAction(action) {
  exception = transitionException(exception, action, state.role, Date.now());
  if (exception.status === "approved" && !exceptionTimer) exceptionTimer = setInterval(updateException, 250);
  updateException();
  render();
}
function bindContent() {
  document.querySelectorAll("[data-step]").forEach(button => button.addEventListener("click", () => changeStep(Number(button.dataset.step))));
  document.querySelectorAll("[data-node]").forEach(node => {
    const select = () => { selectedNode = node.dataset.node; render(); document.querySelector(`[data-node="${selectedNode}"]`).focus(); };
    node.addEventListener("click", select);
    node.addEventListener("keydown", event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); select(); } });
  });
  if ($("role")) $("role").onchange = event => { state.role = event.target.value; render(); };
  if ($("scenario")) $("scenario").onchange = event => { stop(); state = { ...createState(), scenario: event.target.value, role: state.role, module: state.module }; render(); };
  if ($("approve")) $("approve").onclick = () => { state = approve(state); render(); };
  if ($("candidate")) {
    $("candidate").value = candidateValue(state);
    $("candidate").oninput = event => {
      state = { ...state, draft: event.target.value, approved: false, reviewed: false, savedValue: null, blocked: undefined };
      $("reviewed").checked = false;
      $("play-status").textContent = "Edición pendiente: compará el valor y marcá la revisión antes de confirmar.";
    };
  }
  if ($("reviewed")) $("reviewed").onchange = event => { state = { ...state, reviewed: event.target.checked, approved: false, blocked: undefined }; };
  if ($("download-pdf")) {
    pdfUrl = URL.createObjectURL(new Blob([originalPdf(state.module)], { type: "application/pdf" }));
    $("download-pdf").href = pdfUrl;
  }
  if ($("retry")) $("retry").onclick = () => { state.scenario = "normal"; state.blocked = undefined; render(); };
  if ($("request")) $("request").onclick = () => exceptionAction("request");
  if ($("grant")) $("grant").onclick = () => exceptionAction("grant");
  if ($("revoke")) $("revoke").onclick = () => exceptionAction("revoke");
  if ($("clear-exception")) $("clear-exception").onclick = () => { clearInterval(exceptionTimer); exceptionTimer = null; exception = createException(); render(); };
}
function render() {
  exception = expireException(exception, Date.now());
  if (exception.status !== "approved" && exceptionTimer) { clearInterval(exceptionTimer); exceptionTimer = null; }
  if (pdfUrl) { URL.revokeObjectURL(pdfUrl); pdfUrl = null; }
  const focusId = document.activeElement?.id;
  $("content").innerHTML = ({ vision, proceso: process, arquitectura: architecture, privacidad: privacy })[view]();
  document.querySelectorAll("[data-tab]").forEach(tab => { tab.classList.toggle("active", tab.dataset.tab === view); if (tab.dataset.tab === view) tab.setAttribute("aria-current", "page"); else tab.removeAttribute("aria-current"); });
  $("steps").innerHTML = stages.map((stage, index) => `<button class="step ${index === state.step ? "active" : index < state.step ? "done" : ""}" data-step="${index}" ${index === state.step ? 'aria-current="step"' : ""}><span class="step-dot">${index < state.step ? "✓" : index + 1}</span><span>${stage.name}<small>${index === state.step ? "En esta etapa" : index < state.step ? "Etapa recorrida" : "Por recorrer"}</small></span></button>`).join("");
  $("play").textContent = timer ? "Ⅱ Pausar" : state.step === 5 ? "▶ Repetir" : "▶ Reproducir";
  $("next").disabled = state.step === 5;
  $("progress-fill").style.width = `${state.step / 5 * 100}%`;
  $("play-status").textContent = state.blocked || (state.step === 3 && !state.approved ? "Pausa para validación. Confirmá en Recorrido en vivo." : state.step === 5 ? "Recorrido completo. Consultá los datos según rol." : timer ? "Avance automático cada 2,6 segundos." : "Seleccioná una etapa o reproducí el recorrido.");
  bindContent();
  if (focusId && $(focusId) && !$(focusId).disabled) $(focusId).focus({ preventScroll: true });
}
$("play").onclick = play;
$("next").onclick = next;
$("reset").onclick = () => { stop(); state = { ...createState(), module: state.module, role: state.role, scenario: state.scenario }; render(); };
$("module").onchange = event => { stop(); state = { ...createState(), module: event.target.value, role: state.role, scenario: state.scenario }; render(); };
function startTour() { location.hash = "proceso"; $("content").scrollIntoView({ behavior: reducedMotion.matches ? "instant" : "smooth", block: "start" }); if (!timer) play(); }
$("tour-button").onclick = startTour;
$("hero-start").onclick = startTour;
window.addEventListener("hashchange", switchView);
document.addEventListener("visibilitychange", () => { if (document.hidden) stop(); render(); });
window.addEventListener("pagehide", () => { stop(); clearInterval(exceptionTimer); exceptionTimer = null; if (pdfUrl) { URL.revokeObjectURL(pdfUrl); pdfUrl = null; } });
window.addEventListener("pageshow", () => { render(); if (exception.status === "approved" && !exceptionTimer) exceptionTimer = setInterval(updateException, 250); });
switchView();
