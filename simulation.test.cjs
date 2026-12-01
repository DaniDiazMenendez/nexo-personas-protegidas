const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createState, advance, approve, visibleRecord, savings, nodes, links, stages, candidateValue, originalPdf, createException, transitionException, expireException } = require("./simulation.js");

test("requires explicit approval by Personas before persistence", () => {
  let state = createState();
  for (let i = 0; i < 3; i++) state = advance(state);
  assert.equal(state.step, 3);
  assert.equal(advance(state).step, 3);
  assert.match(advance(state).blocked, /confirmar/);
  const denied = approve({ ...state, role: "it" });
  assert.equal(denied.approved, false);
  assert.match(denied.blocked, /Solo Personas/);
  state = advance(approve({ ...state, reviewed: true }));
  assert.equal(state.step, 4);
  assert.equal(advance(state).step, 5);
  assert.equal(advance(advance(state)).step, 5);
});
test("extraction failure blocks progression without losing the document step", () => {
  const state = { ...createState(), step: 2, scenario: "error" };
  assert.equal(advance(state).step, 2);
  assert.match(advance(state).blocked, /no disponible/);
  assert.equal(advance({ ...state, scenario: "normal" }).step, 3);
});
test("low confidence still requires human confirmation", () => {
  const state = { ...createState(), step: 3, scenario: "review" };
  assert.equal(advance(state).step, 3);
  assert.equal(advance(approve({ ...state, reviewed: true })).step, 4);
});
test("TI and jefatura projections exclude sensitive individual values", () => {
  for (const module of ["payroll", "performance"]) {
    const sensitive = visibleRecord("people", module);
    for (const role of ["it", "lead"]) {
      const record = visibleRecord(role, module);
      assert.notEqual(record.value, sensitive.value);
      assert.notEqual(record.person, sensitive.person);
      assert.notEqual(record.document, sensitive.document);
    }
  }
});
test("each illuminated connection only joins participating components", () => {
  const ids = new Set(nodes.map(n => n.id));
  for (const stage of stages) {
    for (const id of stage.active) assert.ok(ids.has(id));
    for (const index of stage.links) {
      assert.ok(links[index]);
      for (const id of links[index]) assert.ok(stage.active.includes(id));
    }
  }
});
test("illustrative capacity matches displayed assumptions", () => {
  assert.equal(savings(1200, 18, 5), 260);
});
test("review acknowledgement and valid edits persist into the role-filtered consultation", () => {
  for (const module of ["payroll", "performance"]) {
    let state = { ...createState(), step: 3, module, scenario: "review" };
    assert.match(approve(state).blocked, /documento original/);
    state = { ...state, reviewed: true, draft: module === "payroll" ? "1950000" : "4.5" };
    state = advance(approve(state));
    assert.equal(state.step, 4);
    assert.equal(state.savedValue, Number(state.draft));
    state = advance(state);
    const record = visibleRecord("people", module, state.savedValue);
    assert.match(record.value, module === "payroll" ? /1\.950\.000/ : /4,5/);
    assert.equal(visibleRecord("it", module, state.savedValue).value, "••••••");
    assert.equal(candidateValue({ ...createState(), module, scenario: "review" }), module === "payroll" ? "185000" : "3.2");
    for (const draft of ["", "0", "-1", "NaN", "Infinity", module === "payroll" ? "3.2" : "5.1"]) {
      const rejected = approve({ ...state, step: 3, approved: false, reviewed: true, draft });
      assert.equal(rejected.approved, false);
      assert.ok(rejected.blocked);
    }
  }
});
test("PDF originals contain the same fixture values and valid cross-reference offsets", () => {
  for (const module of ["payroll", "performance"]) {
    const pdf = originalPdf(module);
    assert.match(pdf, /^%PDF-1\.4/);
    assert.match(pdf, module === "payroll" ? /1\.850\.000 CLP/ : /4,2 \/ 5/);
    assert.doesNotMatch(pdf, /[^\x00-\x7f]/);
    const xref = Number(pdf.match(/startxref\n(\d+)/)[1]);
    assert.equal(pdf.slice(xref, xref + 4), "xref");
    const rows = pdf.slice(xref).split("\n").slice(3, 8);
    rows.forEach((row, i) => assert.equal(pdf.slice(Number(row.slice(0, 10)), Number(row.slice(0, 10)) + 7), `${i + 1} 0 obj`));
    const stream = pdf.match(/\/Length (\d+) >>\nstream\n([\s\S]*?)\nendstream/);
    assert.equal(Number(stream[1]), stream[2].length);
  }
});
test("exception requires the right roles, expires at the boundary and logs without payload", () => {
  let access = createException();
  assert.equal(transitionException(access, "request", "people", 0).status, "none");
  access = transitionException(access, "request", "it", 1000);
  assert.equal(access.status, "requested");
  assert.equal(transitionException(access, "grant", "it", 2000).status, "requested");
  access = transitionException(access, "grant", "people", 2000);
  assert.equal(access.expiresAt, 32000);
  assert.equal(expireException(access, 31999).status, "approved");
  access = expireException(access, 32000);
  assert.equal(access.status, "expired");
  assert.equal(access.events.at(-1).event, "Vencimiento automático");
  assert.equal(expireException(access, 90000).events.length, access.events.length);
  assert.match(transitionException(access, "revoke", "it", 90000).blocked, /no permiten/);
  assert.doesNotMatch(JSON.stringify(access.events), /1850000|DEMO-042|4,2/);
  let manual = transitionException(createException(), "request", "it", 0);
  manual = transitionException(manual, "grant", "people", 1000);
  manual = transitionException(manual, "revoke", "it", 2000);
  assert.equal(manual.status, "revoked");
  assert.equal(manual.expiresAt, null);
});

test("web navigation, confirmation, role masking and exception workflow", () => {
  const vm = require("node:vm");
  const fs = require("node:fs");
  const elements = new Map();
  const dynamicIds = new Map();
  function element(id) {
    if (!elements.has(id)) elements.set(id, {
      id, disabled: false, style: {}, textContent: "",
      focus() {}, scrollIntoView() {},
      set innerHTML(html) {
        this.html = html;
        for (const previous of dynamicIds.get(id) || []) elements.delete(previous);
        const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
        dynamicIds.set(id, ids);
        for (const child of ids) element(child);
      },
      get innerHTML() { return this.html; }
    });
    return elements.get(id);
  }
  for (const id of ["content", "steps", "play", "next", "reset", "module", "progress-fill", "play-status", "tour-button", "hero-start"]) element(id);
  const context = vm.createContext({
    Nexo: require("./simulation.js"),
    document: { getElementById: id => elements.get(id), querySelectorAll: () => [], addEventListener() {}, activeElement: null },
    location: { hash: "#vision" },
    window: { matchMedia: () => ({ matches: true }), addEventListener() {} },
    setInterval: () => 1, clearInterval() {},
    URL: { createObjectURL: () => "blob:demo", revokeObjectURL() {} }, Blob
  });
  vm.runInContext(fs.readFileSync(require("node:path").join(__dirname, "app.js"), "utf8"), context);
  assert.match(element("content").innerHTML, /260/);
  const run = code => vm.runInContext(code, context);
  run('location.hash = "#proceso"; switchView(); next(); next(); next(); next();');
  assert.equal(run("state.step"), 3);
  assert.match(element("content").innerHTML, /Esperando validación humana/);
  assert.match(element("content").innerHTML, /Descargar PDF original/);
  element("candidate").oninput({ target: { value: "1950000" } });
  element("reviewed").onchange({ target: { checked: true } });
  element("approve").onclick();
  run("changeStep(4)");
  assert.equal(run("state.step"), 4);
  assert.match(element("content").innerHTML, /1\.950\.000/);
  element("role").onchange({ target: { value: "it" } });
  assert.doesNotMatch(element("content").innerHTML, /1\.(850|950)\.000|DEMO-042|remuneracion_demo_042/);
  run('location.hash = "#arquitectura"; switchView();');
  assert.match(element("content").innerHTML, /Azure Key Vault/);
  assert.match(element("content").innerHTML, /Always Encrypted/);
  run('location.hash = "#privacidad"; switchView();');
  element("request").onclick();
  assert.equal(run("exception.status"), "requested");
  element("role").onchange({ target: { value: "people" } });
  element("grant").onclick();
  assert.equal(run("exception.status"), "approved");
  assert.match(element("content").innerHTML, /30 segundos reales/);
  assert.match(element("content").innerHTML, /Aprobación · diagnóstico mínimo/);
  element("revoke").onclick();
  assert.equal(run("exception.status"), "revoked");
  element("clear-exception").onclick();
  element("role").onchange({ target: { value: "it" } });
  element("request").onclick();
  element("role").onchange({ target: { value: "people" } });
  element("grant").onclick();
  run("exception.expiresAt = Date.now() - 1; updateException();");
  assert.equal(run("exception.status"), "expired");
  assert.match(element("content").innerHTML, /Vigencia vencida/);
  assert.match(element("content").innerHTML, /Vencimiento automático/);
  assert.equal(elements.has("exception-countdown"), false);
  element("reset").onclick();
  assert.equal(run("state.step"), 0);
  assert.equal(run("state.approved"), false);
});
