/* =====================================================================
   PrintLedger · Códigos QR dinámicos
   El QR impreso lleva un enlace corto fijo (/q/CODIGO). A dónde lleva y si
   está activo se decide aquí y se puede cambiar cuando quieras.
   - Datos: tabla qr_codes (supabase/qr.sql), aparte de los datos del taller.
   - Redirección: api/qr.js
   Este archivo agrega solo su propia pestaña; no modifica las demás.
   ===================================================================== */
(function () {
  "use strict";
  const CFG = window.TRIDEX_CONFIG || {};
  const BASE = String(CFG.qrBaseUrl || location.origin).replace(/\/+$/, "");
  const QR_LIB = "vendor/qrcode-generator-2.0.4.js";
  const JSPDF_LIB = "vendor/jspdf-4.2.1.umd.min.js";
  const PENDING_KEY = "tridex_qr_pending";
  const MAX_BATCH = 200;      // códigos por lote
  const MAX_DOWNLOAD = 300;   // códigos por archivo
  const PAGE = 100;           // filas visibles por tanda
  const QUIET = 4;            // margen blanco obligatorio del QR, en módulos

  const client = () => TridexCloud._state.client;
  const isEn = () => { try { return currentLanguage === "en"; } catch (e) { return false; } };
  const t = (es, en) => (isEn() ? en : es);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const $ = (id) => document.getElementById(id);
  const linkOf = (code) => `${BASE}/q/${code}`;

  let rows = [];
  let loaded = false, loadError = null, loading = false;
  let shown = PAGE;
  const filter = { text: "", state: "all", batch: "" };
  const selected = new Set();

  // ---------------- Destinos ----------------
  function normalizeUrl(raw) {
    let s = String(raw || "").trim();
    if (!s) return null;
    if (!/^[a-z][a-z0-9+.-]*:/i.test(s)) s = "https://" + s;
    let u;
    try { u = new URL(s); } catch (e) { return null; }
    if (!/^https?:$/.test(u.protocol) || !u.hostname.includes(".")) return null;
    if (u.href.startsWith(BASE + "/q/")) return null; // un QR no puede llevar a otro QR
    return u.href;
  }
  function whatsappUrl(phone, message) {
    let d = String(phone || "").replace(/\D/g, "").replace(/^00/, "");
    let cur = "";
    try { cur = appData.settings.currencyCode; } catch (e) {}
    if (cur === "COP" && /^3\d{9}$/.test(d)) d = "57" + d; // celular colombiano sin indicativo
    if (d.length < 10 || d.length > 15) return null;
    const msg = String(message || "").trim();
    return `https://wa.me/${d}${msg ? "?text=" + encodeURIComponent(msg) : ""}`;
  }
  function parseDestination(url) {
    try {
      const u = new URL(url);
      if (u.hostname === "wa.me" && /^\/\d+$/.test(u.pathname)) return { type: "wa", phone: u.pathname.slice(1), message: u.searchParams.get("text") || "" };
    } catch (e) {}
    return { type: "url", url: url || "" };
  }
  function destinationLabel(url) {
    if (!url) return t("Sin destino", "No destination");
    const d = parseDestination(url);
    return d.type === "wa" ? `WhatsApp +${d.phone}` : url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
  }

  // ---------------- Datos ----------------
  function errorText(e) {
    const m = String((e && e.message) || e);
    if (/QR_LIMIT/.test(m)) return t("Llegaste al tope de 5.000 códigos por cuenta.", "You reached the limit of 5,000 codes per account.");
    return t("No se pudo guardar. Revisa tu conexión e intenta de nuevo.", "Couldn't save. Check your connection and try again.");
  }
  const isMissingTable = (e) => e && (e.code === "42P01" || e.code === "PGRST205");

  async function load() {
    if (loading) return;
    loading = true; loadError = null;
    render();
    try {
      const all = [];
      for (let from = 0; ; from += 1000) {
        const { data, error } = await client().from("qr_codes").select("*").order("created_at", { ascending: false }).order("id").range(from, from + 999);
        if (error) throw error;
        all.push(...data);
        if (data.length < 1000) break;
      }
      rows = all; loaded = true;
      const ids = new Set(rows.map((r) => r.id));
      selected.forEach((id) => { if (!ids.has(id)) selected.delete(id); });
    } catch (e) {
      console.error("qr", e);
      loadError = e;
    }
    loading = false;
    render();
  }

  async function updateRows(ids, patch) {
    let done = 0;
    for (let i = 0; i < ids.length; i += 100) { // por tandas: los ids viajan en la dirección
      const { data, error } = await client().from("qr_codes").update(patch).in("id", ids.slice(i, i + 100)).select();
      if (error) { render(); throw error; }
      data.forEach((r) => { const k = rows.findIndex((x) => x.id === r.id); if (k >= 0) rows[k] = r; });
      done += data.length;
    }
    render();
    return done;
  }

  // ---------------- Pantalla ----------------
  function visibleRows() {
    const q = filter.text.trim().toLowerCase();
    return rows.filter((r) =>
      (filter.state === "all" || (filter.state === "on" && r.active) || (filter.state === "off" && !r.active) || (filter.state === "free" && !r.store_name)) &&
      (!filter.batch || r.batch === filter.batch) &&
      (!q || `${r.code} ${r.store_name} ${r.notes} ${r.destination || ""}`.toLowerCase().includes(q)));
  }

  function mount() {
    const menuBtn = document.createElement("button");
    menuBtn.type = "button"; menuBtn.className = "tab-btn owner-only"; menuBtn.dataset.tab = "qr";
    menuBtn.setAttribute("data-no-translate", "");
    menuBtn.innerHTML = '<span class="icon">🔳</span><span id="qrMenuText"></span>';
    menuBtn.onclick = () => switchTab("qr", menuBtn);
    const clients = document.querySelector('.sidebar-menu .tab-btn[data-tab="clientes"]');
    if (!clients) return false;
    clients.after(menuBtn);

    const sec = document.createElement("section");
    sec.id = "tab-qr"; sec.className = "tab-content owner-only"; sec.setAttribute("data-no-translate", "");
    $("tab-clientes").after(sec);
    layout();

    const origSwitch = window.switchTab;
    window.switchTab = function (tabId) {
      if (tabId === "qr" && currentRole === "employee") return;
      const r = origSwitch.apply(this, arguments);
      if (tabId === "qr") { titles(); load(); }
      return r;
    };
    const origLang = window.setLanguage;
    window.setLanguage = function () {
      const r = origLang.apply(this, arguments);
      layout(); render();
      if (sec.classList.contains("active")) titles();
      return r;
    };
    return true;
  }

  function titles() {
    $("pageTitle").textContent = t("Códigos QR", "QR codes");
    $("pageSubtitle").textContent = t("Imprímelos una vez y cambia a dónde llevan cuando quieras.", "Print them once and change where they lead anytime.");
  }

  function layout() {
    $("qrMenuText").textContent = t("Códigos QR", "QR codes");
    $("tab-qr").innerHTML = `
      <div class="kpi-grid" id="qrKpis"></div>
      <div class="card">
        <div class="card-title"><span>🔳 ${t("Tus códigos", "Your codes")}</span>
          <button type="button" class="btn btn-primary btn-sm" id="qrNew">➕ ${t("Crear lote", "Create batch")}</button></div>
        <div class="qr-filters">
          <input type="search" id="qrSearch" placeholder="${t("Buscar tienda o código…", "Search store or code…")}" aria-label="${t("Buscar", "Search")}" value="${esc(filter.text)}">
          <select id="qrState" aria-label="${t("Estado", "Status")}">
            <option value="all">${t("Todos", "All")}</option><option value="on">${t("Activos", "Active")}</option>
            <option value="off">${t("Apagados", "Off")}</option><option value="free">${t("Sin tienda", "No store")}</option>
          </select>
          <select id="qrBatch" aria-label="${t("Lote", "Batch")}"></select>
        </div>
        <div id="qrBulk"></div>
        <div id="qrList"></div>
      </div>`;
    $("qrState").value = filter.state;
    $("qrNew").onclick = openCreate;
    $("qrSearch").oninput = (e) => { filter.text = e.target.value; shown = PAGE; render(); };
    $("qrState").onchange = (e) => { filter.state = e.target.value; shown = PAGE; render(); };
    $("qrBatch").onchange = (e) => { filter.batch = e.target.value; shown = PAGE; render(); };
  }

  function render() {
    const list = $("qrList");
    if (!list) return;
    const active = rows.filter((r) => r.active).length;
    const kpi = (label, value, sub) => `<div class="kpi"><small>${label}</small><strong>${value}</strong><span>${sub}</span></div>`;
    $("qrKpis").innerHTML =
      kpi(t("Códigos", "Codes"), rows.length, t("creados en total", "created in total")) +
      kpi(t("Activos", "Active"), active, t(`${rows.length - active} apagados`, `${rows.length - active} off`)) +
      kpi(t("Sin tienda", "No store"), rows.filter((r) => !r.store_name).length, t("listos para entregar", "ready to hand out")) +
      kpi(t("Escaneos", "Scans"), rows.reduce((s, r) => s + Number(r.scan_count || 0), 0), t("mientras estaban activos", "while active"));

    const batches = [...new Set(rows.map((r) => r.batch).filter(Boolean))];
    if (filter.batch && !batches.includes(filter.batch)) filter.batch = "";
    $("qrBatch").innerHTML = `<option value="">${t("Todos los lotes", "All batches")}</option>` + batches.map((b) => `<option value="${esc(b)}">${esc(b)}</option>`).join("");
    $("qrBatch").value = filter.batch;
    $("qrNew").disabled = !loaded;
    renderBulk();

    if (!loaded) {
      list.innerHTML = loadError
        ? `<div class="qr-empty"><strong>${isMissingTable(loadError) ? t("Falta activar los códigos QR en la base de datos", "QR codes aren't set up in the database yet") : t("No pudimos cargar tus códigos", "We couldn't load your codes")}</strong>
            <p>${isMissingTable(loadError) ? t("Pega el archivo supabase/qr.sql en Supabase > SQL Editor y pulsa Run.", "Paste supabase/qr.sql into Supabase > SQL Editor and press Run.") : t("Revisa tu conexión e intenta de nuevo.", "Check your connection and try again.")}</p>
            <button type="button" class="btn btn-outline btn-sm" id="qrRetry">${t("Reintentar", "Retry")}</button></div>`
        : `<div class="qr-empty"><p>${t("Cargando…", "Loading…")}</p></div>`;
      if ($("qrRetry")) $("qrRetry").onclick = load;
      return;
    }
    if (!rows.length) {
      list.innerHTML = `<div class="qr-empty"><strong>${t("Así funciona", "How it works")}</strong>
        <ol><li>${t("Crea un lote y descárgalo para imprimir.", "Create a batch and download it to print.")}</li>
        <li>${t("En la tienda, escanea el código con tu celular y toca “Configúralo”.", "At the store, scan the code with your phone and tap “Set it up”.")}</li>
        <li>${t("Actívalo, apágalo o cambia a dónde lleva sin volver a imprimir.", "Turn it on, off or change where it leads without reprinting.")}</li></ol></div>`;
      return;
    }
    const vis = visibleRows();
    if (!vis.length) { list.innerHTML = `<div class="qr-empty"><p>${t("Ningún código coincide con el filtro.", "No codes match the filter.")}</p></div>`; return; }
    const allOn = vis.every((r) => selected.has(r.id));
    list.innerHTML = `
      <label class="qr-all"><input type="checkbox" id="qrAll" ${allOn ? "checked" : ""}> ${t(`Seleccionar los ${vis.length} de esta lista`, `Select all ${vis.length} in this list`)}</label>
      ${vis.slice(0, shown).map((r) => `
      <div class="qr-row" data-id="${r.id}">
        <input type="checkbox" data-act="pick" ${selected.has(r.id) ? "checked" : ""} aria-label="${t("Seleccionar", "Select")} ${r.code}">
        <div class="qr-main"><strong>${r.store_name ? esc(r.store_name) : `<em>${t("Sin tienda", "No store")}</em>`}</strong>
          <small><code>${r.code}</code>${r.batch ? " · " + esc(r.batch) : ""}</small></div>
        <div class="qr-dest" title="${esc(r.destination || "")}">${esc(destinationLabel(r.destination))}</div>
        <div class="qr-scans">${r.scan_count} ${t("escaneos", "scans")}${r.last_scan_at ? `<small>${t("Último:", "Last:")} ${new Date(r.last_scan_at).toLocaleDateString(isEn() ? "en" : "es", { day: "numeric", month: "short" })}</small>` : ""}</div>
        <button type="button" class="qr-switch" role="switch" data-act="toggle" aria-checked="${r.active}" aria-label="${t("Activar o apagar", "Turn on or off")} ${r.code}"><span></span>${r.active ? t("Activo", "Active") : t("Apagado", "Off")}</button>
        <button type="button" class="btn btn-outline btn-sm" data-act="edit">${t("Configurar", "Set up")}</button>
      </div>`).join("")}
      ${vis.length > shown ? `<button type="button" class="btn btn-outline btn-sm" id="qrMore" style="margin-top:1rem">${t("Mostrar más", "Show more")} (${vis.length - shown})</button>` : ""}`;
    $("qrAll").onchange = (e) => { vis.forEach((r) => e.target.checked ? selected.add(r.id) : selected.delete(r.id)); render(); };
    if ($("qrMore")) $("qrMore").onclick = () => { shown += PAGE; render(); };
    list.querySelectorAll("[data-act]").forEach((el) => {
      const r = rows.find((x) => x.id === el.closest(".qr-row").dataset.id);
      if (el.dataset.act === "pick") el.onchange = () => { el.checked ? selected.add(r.id) : selected.delete(r.id); $("qrAll").checked = vis.every((x) => selected.has(x.id)); renderBulk(); };
      if (el.dataset.act === "toggle") el.onclick = () => toggle(r, el);
      if (el.dataset.act === "edit") el.onclick = () => openEdit(r);
    });
  }

  function renderBulk() {
    const box = $("qrBulk");
    const n = selected.size;
    box.innerHTML = n ? `<div class="qr-bulk"><strong>${n} ${n === 1 ? t("seleccionado", "selected") : t("seleccionados", "selected")}</strong>
      <button type="button" class="btn btn-primary btn-sm" data-b="print">⬇️ ${t("Descargar para imprimir", "Download to print")}</button>
      <button type="button" class="btn btn-outline btn-sm" data-b="dest">${t("Cambiar destino", "Change destination")}</button>
      <button type="button" class="btn btn-outline btn-sm" data-b="on">${t("Activar", "Turn on")}</button>
      <button type="button" class="btn btn-outline btn-sm" data-b="off">${t("Apagar", "Turn off")}</button>
      <button type="button" class="btn btn-outline btn-sm" data-b="none">${t("Quitar selección", "Clear")}</button></div>` : "";
    const on = (k, fn) => { const b = box.querySelector(`[data-b="${k}"]`); if (b) b.onclick = fn; };
    const picked = () => rows.filter((r) => selected.has(r.id));
    on("print", () => openDownload(picked()));
    on("dest", () => openBulkDestination(picked()));
    on("on", () => bulkActive(picked(), true));
    on("off", () => bulkActive(picked(), false));
    on("none", () => { selected.clear(); render(); });
  }

  async function toggle(r, btn) {
    if (!r.active && !r.destination) { showToast(t("Primero elige a dónde lleva", "Choose where it leads first")); openEdit(r); return; }
    btn.disabled = true;
    try {
      await updateRows([r.id], { active: !r.active });
      showToast(r.active ? t("Código apagado", "Code turned off") : t("Código activo", "Code is active"));
    } catch (e) { console.error("qr", e); btn.disabled = false; showToast("⚠️ " + errorText(e)); }
  }

  async function bulkActive(list, on) {
    const ready = on ? list.filter((r) => r.destination) : list;
    const skipped = list.length - ready.length;
    if (!ready.length) { showToast(t("Ninguno tiene destino todavía. Usa “Cambiar destino”.", "None has a destination yet. Use “Change destination”.")); return; }
    if (!on) {
      const ok = await TridexCloud.confirmDialog({ icon: "🔳", title: t(`¿Apagar ${ready.length} códigos?`, `Turn off ${ready.length} codes?`), body: `<p>${t("Quien los escanee verá que el código no está activo. Los puedes volver a activar cuando quieras.", "Anyone scanning them will see the code isn't active. You can turn them back on anytime.")}</p>`, ok: t("Apagar", "Turn off") });
      if (!ok) return;
    }
    try {
      const n = await updateRows(ready.map((r) => r.id), { active: on });
      showToast((on ? t(`${n} activos`, `${n} active`) : t(`${n} apagados`, `${n} turned off`)) + (skipped ? t(` · ${skipped} sin destino`, ` · ${skipped} without destination`) : ""));
    } catch (e) { console.error("qr", e); showToast("⚠️ " + errorText(e)); }
  }

  // ---------------- Ventanas ----------------
  function dialog(title, body, okText) {
    const el = TridexCloud.modal("tdxQr", `<button type="button" class="tdx-x" aria-label="${t("Cerrar", "Close")}">✕</button><h3>${title}</h3>${body}
      <p class="qr-error" id="qrErr" role="alert"></p>
      <div class="tdx-acc-actions" id="qrFoot" style="justify-content:flex-end"><button type="button" class="btn btn-outline btn-sm" id="qrCancel">${t("Cancelar", "Cancel")}</button><button type="button" class="btn btn-primary btn-sm" id="qrOk">${okText}</button></div>`);
    el.querySelector(".tdx-modal-card").classList.add("tdx-narrow");
    const close = () => TridexCloud.closeModal("tdxQr");
    el.querySelector(".tdx-x").onclick = close;
    el.querySelector("#qrCancel").onclick = close;
    return {
      close,
      onOk(fn) {
        const b = el.querySelector("#qrOk");
        b.onclick = async () => {
          el.querySelector("#qrErr").textContent = "";
          b.disabled = true;
          try { await fn(); } catch (e) {
            if (!e.userMessage) console.error("qr", e);
            const box = el.querySelector("#qrErr");
            if (el.isConnected) box.textContent = e.userMessage || errorText(e); else showToast("⚠️ " + (e.userMessage || errorText(e)));
          }
          b.disabled = false;
        };
      }
    };
  }
  const invalid = (msg) => Object.assign(new Error(msg), { userMessage: msg });

  function destinationFields(url) {
    const d = parseDestination(url);
    return `
      <div class="form-group"><label for="qrType">${t("¿A dónde lleva?", "Where does it lead?")}</label>
        <select id="qrType"><option value="wa" ${d.type === "wa" ? "selected" : ""}>${t("Chat de WhatsApp", "WhatsApp chat")}</option>
        <option value="url" ${d.type === "url" && d.url ? "selected" : ""}>${t("Enlace: menú, Instagram, página…", "Link: menu, Instagram, website…")}</option></select></div>
      <div id="qrWa"><div class="form-group"><label for="qrPhone">${t("Número con indicativo del país", "Number with country code")}</label><input type="tel" id="qrPhone" placeholder="57 300 123 4567" value="${esc(d.phone || "")}"></div>
        <div class="form-group"><label for="qrMsg">${t("Mensaje ya escrito (opcional)", "Pre-filled message (optional)")}</label><input type="text" id="qrMsg" maxlength="300" placeholder="${t("Hola, vi su producto en la tienda", "Hi, I saw your product at the store")}" value="${esc(d.message || "")}"></div></div>
      <div id="qrUrlBox" class="form-group"><label for="qrUrl">${t("Enlace", "Link")}</label><input type="url" id="qrUrl" placeholder="instagram.com/tu-tienda" value="${esc(d.type === "url" ? d.url : "")}"></div>`;
  }
  function bindDestination() {
    const paint = () => { const wa = $("qrType").value === "wa"; $("qrWa").style.display = wa ? "" : "none"; $("qrUrlBox").style.display = wa ? "none" : ""; };
    $("qrType").onchange = paint; paint();
  }
  // null si está vacío; lanza un mensaje claro si está mal escrito.
  function readDestination() {
    if ($("qrType").value === "wa") {
      if (!$("qrPhone").value.trim()) return null;
      const u = whatsappUrl($("qrPhone").value, $("qrMsg").value);
      if (!u) throw invalid(t("Escribe el número completo con el indicativo del país, por ejemplo 57 300 123 4567.", "Enter the full number with country code, e.g. 57 300 123 4567."));
      return u;
    }
    if (!$("qrUrl").value.trim()) return null;
    const u = normalizeUrl($("qrUrl").value);
    if (!u || u.length > 2000) throw invalid(t("Ese enlace no es válido. Cópialo completo desde el navegador.", "That link isn't valid. Copy the full address from your browser."));
    return u;
  }

  function openCreate() {
    const today = new Date().toLocaleDateString(isEn() ? "en" : "es", { day: "numeric", month: "short", year: "numeric" });
    const dlg = dialog(t("Crear lote de códigos", "Create a batch of codes"), `
      <div class="form-grid"><div class="form-group"><label for="qrQty">${t("¿Cuántos?", "How many?")}</label><input type="number" id="qrQty" min="1" max="${MAX_BATCH}" value="20"></div>
      <div class="form-group"><label for="qrName">${t("Nombre del lote", "Batch name")}</label><input type="text" id="qrName" maxlength="80" value="${t("Lote", "Batch")} ${esc(today)}"></div></div>
      <label class="tdx-check"><input type="checkbox" id="qrSame"> <span>${t("Todos llevan al mismo lugar", "They all lead to the same place")}</span></label>
      <div id="qrSameBox" style="display:none">${destinationFields("")}
        <label class="tdx-check"><input type="checkbox" id="qrOnNow"> <span>${t("Activarlos de una vez", "Turn them on right away")}</span></label></div>
      <p class="tdx-muted-note">${t("Si no, nacen apagados y configuras cada uno al entregarlo.", "Otherwise they start off and you set up each one when you hand it over.")}</p>
      <p class="tdx-muted-note">⚠️ ${t(`El QR llevará grabado <b>${esc(BASE)}</b>. Esa dirección no se puede cambiar después de imprimir.`, `The QR will contain <b>${esc(BASE)}</b>. That address can't be changed after printing.`)}</p>`, t("Crear", "Create"));
    bindDestination();
    $("qrSame").onchange = (e) => { $("qrSameBox").style.display = e.target.checked ? "" : "none"; };
    dlg.onOk(async () => {
      const qty = Number($("qrQty").value);
      if (!Number.isInteger(qty) || qty < 1 || qty > MAX_BATCH) throw invalid(t(`Escribe una cantidad entre 1 y ${MAX_BATCH}.`, `Enter a number between 1 and ${MAX_BATCH}.`));
      const destination = $("qrSame").checked ? readDestination() : null;
      if ($("qrSame").checked && !destination) throw invalid(t("Escribe a dónde llevan los códigos.", "Enter where the codes lead."));
      const row = { batch: $("qrName").value.trim(), destination, active: !!destination && $("qrOnNow").checked };
      const { data, error } = await client().from("qr_codes").insert(Array.from({ length: qty }, () => ({ ...row }))).select();
      if (error) throw error;
      rows = data.concat(rows);
      filter.text = ""; filter.state = "all"; filter.batch = row.batch; shown = PAGE;
      $("qrSearch").value = ""; $("qrState").value = "all";
      selected.clear(); data.forEach((r) => selected.add(r.id));
      dlg.close(); render();
      showToast(t(`${data.length} códigos creados`, `${data.length} codes created`));
    });
  }

  function openEdit(r) {
    const dlg = dialog(r.store_name ? esc(r.store_name) : t("Configurar código", "Set up code"), `
      <div class="qr-head"><div class="qr-img" id="qrImg"></div><div><code>${r.code}</code><small>${esc(linkOf(r.code).replace(/^https?:\/\//, ""))}</small>
        <button type="button" class="btn btn-outline btn-sm" id="qrOne">⬇️ ${t("Descargar", "Download")}</button></div></div>
      <div class="form-group"><label for="qrStore">${t("Tienda", "Store")}</label><input type="text" id="qrStore" maxlength="120" value="${esc(r.store_name)}" placeholder="${t("Ej. Cafetería La Esquina", "e.g. Corner Café")}"></div>
      ${destinationFields(r.destination)}
      <div class="form-group"><label for="qrNotes">${t("Notas", "Notes")}</label><input type="text" id="qrNotes" maxlength="500" value="${esc(r.notes)}" placeholder="${t("Dirección, contacto, dónde quedó pegado…", "Address, contact, where it was placed…")}"></div>
      <label class="tdx-check"><input type="checkbox" id="qrActive" ${r.active || !r.destination ? "checked" : ""}> <span>${t("Activo: al escanearlo abre el destino", "Active: scanning opens the destination")}</span></label>`, t("Guardar", "Save"));
    bindDestination();
    if (!r.active) {
      const del = document.createElement("button");
      del.type = "button"; del.className = "btn btn-danger btn-sm"; del.style.marginRight = "auto"; del.textContent = t("Eliminar", "Delete");
      del.onclick = () => { dlg.close(); remove(r); };
      $("qrFoot").prepend(del);
    }
    $("qrOne").onclick = () => { dlg.close(); openDownload([r]); };
    loadScript(QR_LIB, () => window.qrcode).then(() => { if ($("qrImg")) $("qrImg").innerHTML = svg(r.code, 30, true); }).catch((e) => console.error("qr", e));
    dlg.onOk(async () => {
      const destination = readDestination();
      const active = $("qrActive").checked;
      if (active && !destination) throw invalid(t("Para activarlo, escribe a dónde lleva.", "To turn it on, enter where it leads."));
      const n = await updateRows([r.id], { store_name: $("qrStore").value.trim(), notes: $("qrNotes").value.trim(), destination, active });
      if (!n) throw invalid(t("Este código ya no existe. Recarga la página.", "This code no longer exists. Reload the page."));
      dlg.close();
      showToast(active ? t("Guardado. El código ya está activo.", "Saved. The code is now active.") : t("Guardado. El código está apagado.", "Saved. The code is off."));
    });
  }

  async function remove(r) {
    const ok = await TridexCloud.confirmDialog({
      icon: "🗑️", tone: "danger", title: t(`¿Eliminar el código ${r.code}?`, `Delete code ${r.code}?`), ok: t("Eliminar", "Delete"),
      body: `<p>${t("Si ya lo imprimiste, esa pieza no volverá a servir. Para pausarlo, basta con dejarlo apagado.", "If you already printed it, that piece will never work again. To pause it, just leave it off.")}</p>`
    });
    if (!ok) return;
    try {
      const { data, error } = await client().from("qr_codes").delete().eq("id", r.id).select("id");
      if (error) throw error;
      if (!data.length) { showToast(t("No se eliminó: el código está activo.", "Not deleted: the code is active.")); load(); return; }
      rows = rows.filter((x) => x.id !== r.id); selected.delete(r.id); render();
      showToast(t("Código eliminado", "Code deleted"));
    } catch (e) { console.error("qr", e); showToast("⚠️ " + errorText(e)); }
  }

  function openBulkDestination(list) {
    const dlg = dialog(t(`Cambiar destino de ${list.length} códigos`, `Change destination of ${list.length} codes`), destinationFields("") +
      `<p class="tdx-muted-note">${t("Reemplaza el destino que tengan ahora. No cambia si están activos o apagados.", "Replaces their current destination. It doesn't turn them on or off.")}</p>`, t("Cambiar", "Change"));
    bindDestination();
    dlg.onOk(async () => {
      const destination = readDestination();
      if (!destination) throw invalid(t("Escribe a dónde llevan los códigos.", "Enter where the codes lead."));
      const n = await updateRows(list.map((r) => r.id), { destination });
      dlg.close(); showToast(t(`Destino cambiado en ${n} códigos`, `Destination changed on ${n} codes`));
    });
  }

  function openDownload(list) {
    if (list.length > MAX_DOWNLOAD) { showToast(t(`Descarga máximo ${MAX_DOWNLOAD} a la vez`, `Download up to ${MAX_DOWNLOAD} at a time`)); return; }
    const dlg = dialog(list.length === 1 ? t("Descargar código", "Download code") : t(`Descargar ${list.length} códigos`, `Download ${list.length} codes`), `
      <div class="form-group"><label for="qrFormat">${t("¿Cómo los vas a imprimir?", "How will you print them?")}</label>
        <select id="qrFormat"><option value="pdf">${t("En papel o adhesivo (PDF, hoja carta)", "On paper or stickers (PDF, letter size)")}</option>
        <option value="svg">${t("En 3D, láser o corte (SVG, un archivo por código)", "3D, laser or cutting (SVG, one file per code)")}</option></select></div>
      <div class="form-group"><label for="qrSize">${t("Tamaño del código", "Code size")}</label>
        <select id="qrSize"><option value="25">2,5 cm</option><option value="35" selected>3,5 cm</option><option value="50">5 cm</option><option value="70">7 cm</option></select></div>
      <p class="tdx-muted-note">${t("Oscuro sobre claro, con borde claro alrededor. Imprime y escanea uno de prueba antes de hacer el resto.", "Dark on light, with a light border around it. Print and scan a test one before making the rest.")}</p>`, t("Descargar", "Download"));
    dlg.onOk(async () => {
      const size = Number($("qrSize").value), format = $("qrFormat").value;
      try {
        await loadScript(QR_LIB, () => window.qrcode);
        if (format === "pdf") await downloadPdf(list, size); else downloadSvg(list, size);
      } catch (e) {
        console.error("qr", e);
        throw invalid(t("No se pudo crear el archivo. Revisa tu conexión e intenta de nuevo.", "The file could not be created. Check your connection and try again."));
      }
      dlg.close(); showToast(t("⬇️ Archivo descargado", "⬇️ File downloaded"));
    });
  }

  // ---------------- Archivos para imprimir ----------------
  const scripts = {};
  function loadScript(src, ready) {
    if (ready()) return Promise.resolve();
    return scripts[src] || (scripts[src] = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = src; s.onload = resolve;
      s.onerror = () => { delete scripts[src]; s.remove(); reject(new Error("No se pudo cargar " + src)); };
      document.head.appendChild(s);
    }));
  }

  // Rectángulos oscuros del QR [x, y, ancho] en módulos, uniendo los vecinos de cada fila.
  function modules(code) {
    const q = window.qrcode(0, "M");
    q.addData(linkOf(code)); q.make();
    const n = q.getModuleCount(), runs = [];
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        if (!q.isDark(y, x)) continue;
        const start = x;
        while (x + 1 < n && q.isDark(y, x + 1)) x++;
        runs.push([start + QUIET, y + QUIET, x - start + 1]);
      }
    }
    return { total: n + QUIET * 2, runs };
  }
  // Sin fondo para 3D y láser (solo la figura); con fondo blanco para verlo en pantalla.
  function svg(code, mm, background) {
    const m = modules(code);
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${mm}mm" height="${mm}mm" viewBox="0 0 ${m.total} ${m.total}">${background ? `<path fill="#fff" d="M0 0h${m.total}v${m.total}H0z"/>` : ""}<path fill="#000" d="${m.runs.map(([x, y, w]) => `M${x} ${y}h${w}v1h-${w}z`).join("")}"/></svg>`;
  }

  async function downloadPdf(list, mm) {
    await loadScript(JSPDF_LIB, () => window.jspdf);
    const doc = new window.jspdf.jsPDF({ unit: "mm", format: "letter" });
    const W = 215.9, H = 279.4, margin = 10, gap = 4, label = 5;
    const cols = Math.floor((W - margin * 2 + gap) / (mm + gap));
    const perCol = Math.floor((H - margin * 2 + gap) / (mm + label + gap));
    const left = (W - cols * mm - (cols - 1) * gap) / 2;
    doc.setFillColor(0, 0, 0); doc.setTextColor(90, 90, 90); doc.setFont("courier", "normal"); doc.setFontSize(8);
    list.forEach((r, i) => {
      const k = i % (cols * perCol);
      if (i && !k) doc.addPage();
      const x0 = left + (k % cols) * (mm + gap), y0 = margin + Math.floor(k / cols) * (mm + label + gap);
      const m = modules(r.code), s = mm / m.total;
      m.runs.forEach(([x, y, w]) => doc.rect(x0 + x * s, y0 + y * s, w * s, s, "F"));
      doc.text(r.code, x0 + mm / 2, y0 + mm + 2, { align: "center" });
    });
    save(doc.output("blob"), fileName(list, "pdf"));
  }

  function downloadSvg(list, mm) {
    if (list.length === 1) { save(new Blob([svg(list[0].code, mm)], { type: "image/svg+xml" }), fileName(list, "svg")); return; }
    save(zip(list.map((r) => ({ name: `qr-${r.code}.svg`, text: svg(r.code, mm) }))), fileName(list, "zip"));
  }

  function fileName(list, ext) {
    const batch = list.every((r) => r.batch === list[0].batch) ? list[0].batch : "";
    const name = list.length === 1 ? list[0].code : (batch.normalize("NFD").replace(/[^\w -]/g, "").trim().replace(/\s+/g, "-").toLowerCase() || `${list.length}-codigos`);
    return `qr-${name}.${ext}`;
  }
  function save(blob, name) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }

  // ZIP sin compresión: suficiente para unos cientos de SVG pequeños.
  function crc32(bytes) {
    let c = ~0;
    for (const b of bytes) { c ^= b; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0); }
    return ~c >>> 0;
  }
  function zip(files) {
    const enc = new TextEncoder(), body = [], central = [];
    let offset = 0;
    const header = (sig, fields) => {
      const v = new DataView(new ArrayBuffer(4 + fields.reduce((s, f) => s + f[0], 0)));
      v.setUint32(0, sig, true);
      let p = 4;
      fields.forEach(([size, val]) => { size === 2 ? v.setUint16(p, val, true) : v.setUint32(p, val, true); p += size; });
      return new Uint8Array(v.buffer);
    };
    const DATE = 0x21; // 1 de enero de 1980: la fecha mínima válida del formato
    files.forEach((f) => {
      const name = enc.encode(f.name), data = enc.encode(f.text);
      const common = [[2, 0], [2, 0], [2, 0], [2, DATE], [4, crc32(data)], [4, data.length], [4, data.length], [2, name.length], [2, 0]];
      const local = header(0x04034b50, [[2, 20], ...common]);
      central.push(header(0x02014b50, [[2, 20], [2, 20], ...common, [2, 0], [2, 0], [2, 0], [4, 0], [4, offset]]), name);
      body.push(local, name, data);
      offset += local.length + name.length + data.length;
    });
    const size = central.reduce((s, b) => s + b.length, 0);
    return new Blob([...body, ...central, header(0x06054b50, [[2, 0], [2, 0], [2, files.length], [2, files.length], [4, size], [4, offset], [2, 0]])], { type: "application/zip" });
  }

  // ---------------- Escaneado en la tienda: "¿Es tu código? Configúralo" ----------------
  function openPending() {
    let p = null;
    try { p = JSON.parse(localStorage.getItem(PENDING_KEY)); } catch (e) {}
    if (!p) return;
    if (Date.now() - p.at > 3600000) { localStorage.removeItem(PENDING_KEY); return; }
    // Con PIN activado, esperar a que alguien entre.
    if (!currentRole) { setTimeout(openPending, 500); return; }
    localStorage.removeItem(PENDING_KEY);
    if (currentRole === "employee") return;
    switchTab("qr");
    const wait = () => {
      if (loading) { setTimeout(wait, 100); return; }
      if (!loaded) return;
      const r = rows.find((x) => x.code === p.code);
      if (r) openEdit(r); else showToast(t(`El código ${p.code} no es de esta cuenta`, `Code ${p.code} isn't in this account`));
    };
    wait();
  }

  if (mount()) openPending();
})();
