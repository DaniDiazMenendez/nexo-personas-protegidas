(function (root) {
  "use strict";
  const nodes = [
    { id: "web", name: "Web propia", service: "Azure App Service", icon: "▣", x: 26, y: 68, detail: "Interfaz para cargar y consultar. Nunca contiene claves ni llama directamente a la IA o a SQL." },
    { id: "identity", name: "Identidad", service: "Microsoft Entra ID", icon: "◇", x: 270, y: 68, detail: "Identifica al usuario. El backend comprueba rol, ámbito y propósito; un selector visual no autentica." },
    { id: "api", name: "API de procesos", service: "App Service · Managed Identity", icon: "⌘", x: 270, y: 240, detail: "Autoriza cada petición y orquesta el proceso. La identidad administrada tiene permisos mínimos. Este backend es parte de la frontera de confianza." },
    { id: "blob", name: "Documentos privados", service: "Azure Blob Storage", icon: "▤", x: 26, y: 412, detail: "Originales en contenedores privados con retención definida y acceso autorizado. Sin enlaces públicos." },
    { id: "ai", name: "Lectura con IA", service: "Document Intelligence", icon: "✦", x: 514, y: 240, detail: "Recibe exclusivamente el documento autorizado para extraer campos. Necesita ver su contenido: no puede leer columnas cifradas sin descifrado autorizado." },
    { id: "sql", name: "BD de Personas", service: "Azure SQL · Always Encrypted", icon: "▱", x: 514, y: 412, detail: "Base dedicada. TDE protege el almacenamiento; Always Encrypted protege columnas seleccionadas frente al motor SQL. El cliente autorizado cifra/descifra con las claves permitidas." },
    { id: "keys", name: "Custodia de claves", service: "Azure Key Vault", icon: "⚿", x: 270, y: 584, detail: "Personas gobierna la custodia y los permisos de claves. Evitar que quien administra SQL también controle claves, código o identidades de descifrado." },
    { id: "audit", name: "Trazabilidad", service: "Azure Monitor · App Insights", icon: "≋", x: 514, y: 584, detail: "Registra identidad, propósito, evento y resultado. No registrar salarios, evaluaciones, originales ni prompts sensibles." }
  ];
  const links = [
    ["web", "identity"], ["web", "api"], ["identity", "api"], ["api", "blob"],
    ["api", "ai"], ["api", "sql"], ["api", "keys"], ["api", "audit"]
  ];
  const stages = [
    { name: "Ingreso seguro", verb: "Recibir", description: "Una persona autorizada carga un documento en la web. El original se guarda en un contenedor privado, no en una carpeta compartida.", active: ["web", "identity", "api", "blob", "audit"], links: [0, 1, 2, 3, 7], control: "Identidad validada · carga privada · trazabilidad" },
    { name: "Autorización por ámbito", verb: "Autorizar", description: "La API valida rol, área y propósito antes de permitir el procesamiento. Tener acceso a la web no significa tener acceso a todos los datos.", active: ["identity", "api", "audit"], links: [2, 7], control: "Autorización en backend · mínimo privilegio" },
    { name: "Lectura asistida por IA", verb: "Extraer", description: "Document Intelligence extrae los campos del documento autorizado. Los resultados son candidatos, no decisiones automáticas.", active: ["api", "blob", "ai", "audit"], links: [3, 4, 7], control: "Documento mínimo necesario · extracción revisable" },
    { name: "Validación humana", verb: "Validar", description: "Personas compara el original con la extracción y confirma los campos. Una señal de baja confianza exige revisión antes de guardar.", active: ["web", "identity", "api", "audit"], links: [0, 1, 2, 7], control: "Confirmación de Personas · sin aprobación automática" },
    { name: "Persistencia protegida", verb: "Proteger", description: "El backend autorizado cifra los campos sensibles antes de persistirlos en la BD dedicada. Personas gobierna los permisos de claves.", active: ["api", "sql", "keys", "audit"], links: [5, 6, 7], control: "Columnas cifradas · claves separadas · red privada" },
    { name: "Consulta según rol", verb: "Consultar", description: "La web solicita a la API solo la información que el rol y el ámbito permiten. TI observa la operación; no recibe contenidos sensibles.", active: ["web", "identity", "api", "sql", "keys", "audit"], links: [0, 1, 2, 5, 6, 7], control: "Datos minimizados · descifrado autorizado · auditoría" }
  ];
  function createState() { return { step: 0, approved: false, reviewed: false, draft: null, savedValue: null, scenario: "normal", role: "people", module: "payroll" }; }
  function originalValue(module) { return module === "payroll" ? 1850000 : 4.2; }
  function candidateValue(state) {
    if (state.draft !== null) return state.draft;
    return String(state.scenario === "review" ? (state.module === "payroll" ? 185000 : 3.2) : originalValue(state.module));
  }
  function formatValue(value, module) {
    return module === "payroll" ? `$ ${Number(value).toLocaleString("es-CL")} CLP` : `${Number(value).toLocaleString("es-CL")} / 5`;
  }
  function advance(state) {
    if (state.step === 2 && state.scenario === "error") return { ...state, blocked: "Servicio de extracción no disponible. Reintentá para continuar." };
    if (state.step === 3 && !state.approved) return { ...state, blocked: "Personas debe revisar y confirmar antes de guardar." };
    return { ...state, step: Math.min(state.step + 1, stages.length - 1), savedValue: state.step === 3 ? Number(candidateValue(state)) : state.savedValue, blocked: undefined };
  }
  function approve(state) {
    if (state.step !== 3 || state.role !== "people") return { ...state, approved: false, blocked: "Solo Personas puede validar en esta simulación." };
    const value = Number(candidateValue(state));
    if (!Number.isFinite(value) || value <= 0 || (state.module === "payroll" ? !Number.isInteger(value) : value > 5)) return { ...state, approved: false, blocked: state.module === "payroll" ? "Ingresá una remuneración positiva en pesos enteros." : "Ingresá una evaluación mayor que 0 y hasta 5." };
    if (!state.reviewed) return { ...state, approved: false, blocked: "Marcá que comparaste los campos con el documento original." };
    return { ...state, approved: true, blocked: undefined };
  }
  function visibleRecord(role, module, value = originalValue(module)) {
    const record = module === "payroll"
      ? { person: "Colaborador DEMO-042", period: "Noviembre 2026", value: formatValue(value, module), label: "Remuneración bruta", document: "remuneracion_demo_042.pdf" }
      : { person: "Colaborador DEMO-042", period: "Ciclo 2026", value: formatValue(value, module), label: "Evaluación global", document: "evaluacion_demo_042.pdf" };
    if (role === "people") return { ...record, access: "Detalle autorizado · Personas" };
    if (role === "lead") return { person: "Equipo ficticio · 24 personas", period: record.period, value: "No disponible", label: "Datos individuales restringidos", document: "Vista agregada de su ámbito", access: "Jefatura · sin remuneraciones ni evaluación individual" };
    return { person: "Contenido restringido", period: "Operación disponible", value: "••••••", label: "Campos sensibles no expuestos", document: "Metadatos operativos", access: "TI · acceso al detalle denegado" };
  }
  function createException() { return { status: "none", expiresAt: null, events: [], blocked: undefined }; }
  function expireException(access, now) {
    if (access.status !== "approved" || now < access.expiresAt) return access;
    return { ...access, status: "expired", expiresAt: null, blocked: undefined, events: [...access.events, { at: now, actor: "Sistema", event: "Vencimiento automático", outcome: "Acceso revocado" }] };
  }
  function transitionException(access, action, role, now) {
    access = expireException(access, now);
    const allowed = (action === "request" && role === "it" && access.status === "none")
      || (action === "grant" && role === "people" && access.status === "requested")
      || (action === "revoke" && ["people", "it"].includes(role) && access.status === "approved");
    const actor = { people: "Personas", it: "TI", lead: "Jefatura" }[role] || "Rol desconocido";
    if (!allowed) return { ...access, blocked: "El rol o el estado no permiten esta acción.", events: [...access.events, { at: now, actor, event: "Acción no autorizada", outcome: "Denegada" }] };
    const status = { request: "requested", grant: "approved", revoke: "revoked" }[action];
    const event = { request: "Solicitud DEMO-128", grant: "Aprobación · diagnóstico mínimo", revoke: "Revocación manual" }[action];
    return { ...access, status, expiresAt: action === "grant" ? now + 30000 : null, blocked: undefined, events: [...access.events, { at: now, actor, event, outcome: status === "requested" ? "Pendiente" : status === "approved" ? "30 min simulados" : "Acceso revocado" }] };
  }
  function originalPdf(module) {
    const record = visibleRecord("people", module);
    const ascii = text => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\x20-\x7e]/g, "").replace(/([\\()])/g, "\\$1");
    const lines = ["NEXO - DOCUMENTO FICTICIO", "Vista original para revision humana", record.document, record.person, record.period, `${record.label}: ${record.value}`, "Sin datos reales. Sin validez laboral o legal."];
    const stream = `BT /F1 16 Tf 50 780 Td ${lines.map((line, i) => `${i ? "0 -35 Td " : ""}(${ascii(line)}) Tj`).join("\n")} ET`;
    const objects = [
      "<< /Type /Catalog /Pages 2 0 R >>",
      "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
      "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
      "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
      `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`
    ];
    let pdf = "%PDF-1.4\n";
    const offsets = [0];
    objects.forEach((object, i) => { offsets.push(pdf.length); pdf += `${i + 1} 0 obj\n${object}\nendobj\n`; });
    const xref = pdf.length;
    pdf += `xref\n0 6\n0000000000 65535 f \n${offsets.slice(1).map(offset => `${String(offset).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
    return pdf;
  }
  function savings(volume, manual, assisted) { return volume * (manual - assisted) / 60; }
  const api = { nodes, links, stages, createState, advance, approve, visibleRecord, savings, originalValue, candidateValue, formatValue, createException, expireException, transitionException, originalPdf };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Nexo = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
