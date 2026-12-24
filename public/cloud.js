/* =====================================================================
   PrintLedger · capa de nube del gestor
   - Inicio de sesión obligatorio (Supabase Auth)
   - Datos de cada taller guardados en la nube (tabla app_data)
   - Planes Gratis / Pro / Taller con cobro en Lemon Squeezy
   El gestor (app-core.js) solo se carga después de validar la sesión.
   ===================================================================== */
(function () {
  "use strict";
  const CFG = window.TRIDEX_CONFIG || {};
  const LANG_KEY = "tridex_lang";

  // ---------------- Planes ----------------
  const PLANS = {
    free:   { ordersPerMonth: 15,       printers: 1,        pdf: false, logo: false, employees: false },
    pro:    { ordersPerMonth: Infinity, printers: 3,        pdf: true,  logo: true,  employees: false },
    taller: { ordersPerMonth: Infinity, printers: Infinity, pdf: true,  logo: true,  employees: true  }
  };
  const PLAN_NAMES = { free: ["Gratis", "Free"], pro: ["Pro", "Pro"], taller: ["Taller", "Workshop"] };

  // ---------------- Idioma ----------------
  function lang() {
    try { if (typeof currentLanguage !== "undefined" && currentLanguage) return currentLanguage; } catch (e) {}
    return localStorage.getItem(LANG_KEY) || ((navigator.language || "es").toLowerCase().startsWith("en") ? "en" : "es");
  }
  const t = (es, en) => (lang() === "en" ? en : es);
  const planName = (p) => (PLAN_NAMES[p] || PLAN_NAMES.free)[lang() === "en" ? 1 : 0];
  const escHtml = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // ---------------- Monedas ----------------
  // Valores iniciales aproximados por país (el usuario los ajusta en Configuración).
  // Tasas aproximadas por dólar, noviembre 2026.
  const USD_RATE = { USD: 1, COP: 3900, MXN: 18.5, ARS: 1500, CLP: 940, PEN: 3.4, EUR: 0.86, BRL: 5.4, VES: 918, GTQ: 7.65, UYU: 40, DOP: 63, CRC: 505, BOB: 6.96, PYG: 7100, HNL: 26.3, NIO: 36.6, PAB: 1 };
  const ZERO_DECIMALS = ["COP", "CLP", "PYG", "ARS", "CRC"];
  // Valores de ejemplo por país. mw = salario mínimo mensual 2026 en moneda local (incie.org, hacecuentas.com;
  // Venezuela: ingreso mínimo integral ≈ US$160; Rep. Dominicana: promedio de las escalas; España: SMI en 12 pagos).
  // kwh = luz residencial aproximada por kWh (GlobalPetrolPrices vía Bloomberg Línea, 2023-2026). EE. UU.: hora de referencia US$15.
  const PROFILES = {
    CO: { cur: "COP", es: "Colombia", en: "Colombia", mw: 1750905, kwh: 900 },
    MX: { cur: "MXN", es: "México", en: "Mexico", mw: 9577, kwh: 2 },
    AR: { cur: "ARS", es: "Argentina", en: "Argentina", mw: 398800, kwh: 140 },
    CL: { cur: "CLP", es: "Chile", en: "Chile", mw: 553553, kwh: 215 },
    PE: { cur: "PEN", es: "Perú", en: "Peru", mw: 1130, kwh: 0.64 },
    BR: { cur: "BRL", es: "Brasil", en: "Brazil", mw: 1621, kwh: 0.9 },
    VE: { cur: "VES", es: "Venezuela", en: "Venezuela", mw: 147000, kwh: 63 },
    GT: { cur: "GTQ", es: "Guatemala", en: "Guatemala", mw: 4010, kwh: 1.6 },
    CR: { cur: "CRC", es: "Costa Rica", en: "Costa Rica", mw: 367108, kwh: 86 },
    DO: { cur: "DOP", es: "República Dominicana", en: "Dominican Republic", mw: 24000, kwh: 7.4 },
    UY: { cur: "UYU", es: "Uruguay", en: "Uruguay", mw: 24572, kwh: 8.6 },
    BO: { cur: "BOB", es: "Bolivia", en: "Bolivia", mw: 2750, kwh: 0.7 },
    PY: { cur: "PYG", es: "Paraguay", en: "Paraguay", mw: 2899048, kwh: 400 },
    HN: { cur: "HNL", es: "Honduras", en: "Honduras", mw: 13040, kwh: 6.1 },
    NI: { cur: "NIO", es: "Nicaragua", en: "Nicaragua", mw: 11290, kwh: 6.4 },
    PA: { cur: "PAB", es: "Panamá", en: "Panama", mw: 493, kwh: 0.16 },
    EC: { cur: "USD", es: "Ecuador", en: "Ecuador", mw: 482, kwh: 0.1 },
    SV: { cur: "USD", es: "El Salvador", en: "El Salvador", mw: 409, kwh: 0.23 },
    US: { cur: "USD", es: "Estados Unidos", en: "United States", hourly: 15, kwh: 0.17 },
    ES: { cur: "EUR", es: "España", en: "Spain", mw: 1424, kwh: 0.2 }
  };
  const CUR_COUNTRY = { COP: "CO", MXN: "MX", ARS: "AR", CLP: "CL", PEN: "PE", BRL: "BR", VES: "VE", GTQ: "GT", CRC: "CR", DOP: "DO", UYU: "UY", BOB: "BO", PYG: "PY", HNL: "HN", NIO: "NI", PAB: "PA", USD: "US", EUR: "ES" };
  function guessCountry() {
    const TZ = { Bogota: "CO", Mexico_City: "MX", Monterrey: "MX", Cancun: "MX", Tijuana: "MX", Merida: "MX", Chihuahua: "MX", Hermosillo: "MX", Mazatlan: "MX",
      Buenos_Aires: "AR", Cordoba: "AR", Mendoza: "AR", Santiago: "CL", Lima: "PE", Sao_Paulo: "BR", Fortaleza: "BR", Recife: "BR", Manaus: "BR", Bahia: "BR",
      Guatemala: "GT", Montevideo: "UY", Santo_Domingo: "DO", Costa_Rica: "CR", La_Paz: "BO", Asuncion: "PY", Caracas: "VE", Tegucigalpa: "HN", Managua: "NI", Panama: "PA",
      Guayaquil: "EC", El_Salvador: "SV", Puerto_Rico: "US", New_York: "US", Chicago: "US", Denver: "US", Los_Angeles: "US", Phoenix: "US", Madrid: "ES" };
    try {
      const tz = (Intl.DateTimeFormat().resolvedOptions().timeZone || "").split("/").pop();
      if (TZ[tz]) return TZ[tz];
    } catch (e) {}
    const region = ((navigator.language || "").toUpperCase().split("-")[1]) || "";
    return PROFILES[region] ? region : "US";
  }
  function guessCurrency() { return (PROFILES[guessCountry()] || PROFILES.US).cur; }
  function profileFor(cur) {
    const g = guessCountry();
    return PROFILES[g] && PROFILES[g].cur === cur ? g : (CUR_COUNTRY[cur] || "US");
  }
  function exampleValues(cur) {
    const key = profileFor(cur), P = PROFILES[key], r = USD_RATE[cur] || 1;
    const zero = ZERO_DECIMALS.includes(cur);
    const hourMin = P.hourly ? P.hourly * r : P.mw / 190; // ~44 h a la semana
    const money = (x) => zero || x >= 100 ? niceRound(x) : (x >= 20 ? Math.round(x) : Math.round(x * 2) / 2);
    const conv = (usd) => money(usd * r);
    return {
      country: key, name: lang() === "en" ? P.en : P.es, minWage: P.mw || null, hourMin,
      labor: money(hourMin * 1.8), design: money(hourMin * 4),
      kwh: zero ? niceRound(P.kwh) : Math.round(P.kwh * 100) / 100,
      printer: conv(600), spool: conv(22)
    };
  }
  function exampleListHtml(cur) {
    const v = exampleValues(cur);
    const f = (n) => `${Number(n).toLocaleString(lang() === "en" ? "en-US" : "es-CO", { maximumFractionDigits: 2 })} ${cur}`;
    return `<ul>
      <li>${t("Luz", "Power")}: <b>${f(v.kwh)}</b> ${t("por kWh", "per kWh")}</li>
      <li>${t("Post-proceso (tu mano de obra)", "Post-processing (your labor)")}: <b>${f(v.labor)}</b> ${t("por hora", "per hour")}</li>
      <li>${t("Diseño 3D", "3D design")}: <b>${f(v.design)}</b> ${t("por hora", "per hour")}</li>
    </ul>
    <p class="tdx-muted-note">${v.minWage
      ? t(`Ejemplo para ${v.name}: salario mínimo 2026 de ${f(v.minWage)} al mes (≈ ${f(ZERO_DECIMALS.includes(cur) ? Math.round(v.hourMin) : Math.round(v.hourMin * 100) / 100)} la hora). Post-proceso = 1,8 veces esa hora; diseño 3D = 4 veces. Son puntos de partida: ajústalos a lo que cobras.`,
          `Example for ${v.name}: 2026 minimum wage of ${f(v.minWage)} per month (≈ ${f(ZERO_DECIMALS.includes(cur) ? Math.round(v.hourMin) : Math.round(v.hourMin * 100) / 100)} per hour). Post-processing = 1.8× that hour; 3D design = 4×. These are starting points: adjust them to what you charge.`)
      : t(`Ejemplo para ${v.name}: hora de referencia de ${f(v.hourMin)}. Post-proceso = 1,8 veces; diseño 3D = 4 veces. Son puntos de partida.`, `Example for ${v.name}: reference hour of ${f(v.hourMin)}. Post-processing = 1.8×; 3D design = 4×. These are starting points.`)}</p>`;
  }
  function applyExampleValues(cur) {
    const v = exampleValues(cur), s = appData.settings;
    s.kwhCost = v.kwh; s.designRate = v.design; s.laborRate = v.labor;
    if (typeof saveData === "function") saveData();
    try { renderSettings(); calculateQuote(); } catch (e) {}
  }
  function niceRound(n) {
    if (!n) return 0;
    const mag = Math.pow(10, Math.floor(Math.log10(Math.abs(n))) - 1);
    return Math.round(n / mag) * mag;
  }
  function starterData(businessName, currencyCode, language) {
    const r = USD_RATE[currencyCode] || 1;
    const ex = exampleValues(currencyCode);
    const conv = (x) => ZERO_DECIMALS.includes(currencyCode) ? niceRound(x * r) : Math.round(x * r * 100) / 100;
    const v = { kwh: ex.kwh, design: ex.design, labor: ex.labor, printer: ex.printer, spool: ex.spool, ring: conv(0.1), pencil: conv(0.25), sheet: conv(0.03) };
    return {
      settings: {
        businessName: businessName || "Mi Taller 3D", currency: "$ ", currencyCode, language,
        kwhCost: v.kwh, designRate: v.design, laborRate: v.labor, lowSpoolThreshold: 150,
        companyLogoDataUrl: "", ownerPinHash: "", employeePinHash: ""
      },
      printers: [{ id: 1, name: language === "en" ? "My FDM printer" : "Mi impresora FDM", type: "fdm", watts: 150, cost: v.printer, lifespanHours: 4000 }],
      filaments: [
        { id: 1, brand: "Genérico", type: "PLA", colorName: language === "en" ? "Black" : "Negro", colorHex: "#1e293b", initialWeight: 1000, remainingWeight: 1000, cost: v.spool },
        { id: 2, brand: "Genérico", type: "PLA", colorName: language === "en" ? "White" : "Blanco", colorHex: "#f8fafc", initialWeight: 1000, remainingWeight: 1000, cost: v.spool }
      ],
      otherMaterials: [
        { id: 1, name: language === "en" ? "Keychain ring" : "Argolla para llavero", unit: "unidad", stock: 50, unitCost: v.ring, colorName: "Plateado", colorHex: "#cbd5e1", category: "Argollas y herrajes", minStock: 10 }
      ],
      orders: [], expenses: [], clients: []
    };
  }

  // ---------------- Estado ----------------
  const state = { client: null, user: null, account: null, pending: null, timer: null, saving: false, lastError: null, version: null, conflict: false };

  function effectivePlan() { return (state.account && state.account.effective_plan) || "free"; }
  function limits() { return PLANS[effectivePlan()] || PLANS.free; }
  function monthStart() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`; }
  function ordersThisMonth() {
    try { return (appData.orders || []).filter((o) => String(o.date || "") >= monthStart()).length; } catch (e) { return 0; }
  }

  // ---------------- Pantalla de carga ----------------
  function showBootScreen(html) {
    let el = document.getElementById("tridexBoot");
    if (!el) {
      el = document.createElement("div");
      el.id = "tridexBoot";
      el.setAttribute("data-no-translate", "");
      document.body.appendChild(el);
    }
    el.innerHTML = `<div class="tdx-boot-card">${html}</div>`;
    el.style.display = "flex";
  }
  function hideBootScreen() { const el = document.getElementById("tridexBoot"); if (el) el.style.display = "none"; }

  // ---------------- Guardado en la nube ----------------
  function setSync(status) {
    const el = document.getElementById("tdxSync");
    if (!el) return;
    const map = {
      saving: ["⏳", t("Guardando…", "Saving…"), "saving"],
      saved: ["☁️", t("Guardado", "Saved"), "saved"],
      error: ["⚠️", t("Sin guardar · reintentando", "Not saved · retrying"), "error"],
      conflict: ["🔄", t("Cambios en otro dispositivo", "Changed on another device"), "error"]
    };
    const [icon, label, cls] = map[status] || map.saved;
    el.className = "tdx-sync " + cls;
    el.textContent = `${icon} ${label}`;
  }

  function save(data) {
    state.pending = JSON.parse(JSON.stringify(data));
    setSync("saving");
    clearTimeout(state.timer);
    state.timer = setTimeout(flush, 900);
  }

  async function flush() {
    if (!state.pending || state.saving) return;
    const payload = state.pending;
    state.pending = null;
    state.saving = true;
    if (state.conflict) { state.saving = false; return; }
    let error = null;
    if (state.version) {
      // Solo guarda si nadie más cambió los datos desde la última carga (otro celular o computador).
      const res = await state.client.from("app_data").update({ data: payload })
        .eq("user_id", state.user.id).eq("updated_at", state.version).select("updated_at");
      error = res.error;
      if (!error) {
        if (!res.data || !res.data.length) { state.saving = false; state.pending = payload; showConflict(); return; }
        state.version = res.data[0].updated_at;
      }
    } else {
      const res = await state.client.from("app_data").upsert({ user_id: state.user.id, data: payload }).select("updated_at");
      error = res.error;
      if (!error && res.data && res.data[0]) state.version = res.data[0].updated_at;
    }
    state.saving = false;
    if (error) {
      state.lastError = error;
      const msg = String(error.message || "");
      if (msg.includes("PLAN_LIMIT")) {
        setSync("error");
        openUpgrade(msg.includes("PRINTERS") ? "printers" : "orders");
        return; // no se reintenta: el usuario debe mejorar su plan
      }
      if (msg.includes("DATA_TOO_LARGE")) {
        alertToast(t("Tus datos superan 5 MB. Usa un logo más liviano.", "Your data exceeds 5 MB. Use a smaller logo."));
      }
      if (!state.pending) state.pending = payload;
      setSync("error");
      clearTimeout(state.timer);
      state.timer = setTimeout(flush, 5000);
      return;
    }
    if (state.pending) { flush(); return; }
    setSync("saved");
  }

  window.addEventListener("beforeunload", (e) => {
    if (state.pending || state.saving) { e.preventDefault(); e.returnValue = ""; }
  });
  window.addEventListener("online", () => { if (state.pending) flush(); });

  function alertToast(msg) {
    if (typeof showToast === "function") showToast(msg); else alert(msg);
  }

  function showConflict() {
    state.conflict = true;
    setSync("conflict");
    clearTimeout(state.timer);
    modal("tdxConflict", `
      <h3>🔄 ${t("Tus datos cambiaron en otro dispositivo", "Your data changed on another device")}</h3>
      <p class="tdx-note" style="font-size:.92rem">${t("Abriste PrintLedger en otro celular o computador y allí se guardaron cambios más nuevos. Para no borrarlos, recarga y vuelve a hacer el último cambio.", "PrintLedger was used on another phone or computer and newer changes were saved there. To avoid overwriting them, reload and redo your last change.")}</p>
      <div class="tdx-acc-actions">
        <button type="button" class="btn btn-primary btn-sm" onclick="location.reload()">🔄 ${t("Recargar con lo último", "Reload latest")}</button>
        <button type="button" class="btn btn-outline btn-sm" id="tdxForce">${t("Guardar lo mío encima", "Overwrite with mine")}</button>
      </div>`);
    const f = document.getElementById("tdxForce");
    if (f) f.onclick = async () => {
      if (!confirm(t("Se reemplazarán los cambios hechos en el otro dispositivo. ¿Continuar?", "Changes made on the other device will be replaced. Continue?"))) return;
      state.conflict = false; state.version = null; closeModal("tdxConflict");
      if (!state.pending) { try { state.pending = JSON.parse(JSON.stringify(appData)); } catch (e) {} }
      flush();
    };
  }

  async function checkRemoteVersion() {
    if (!state.client || !state.version || state.pending || state.saving || state.conflict) return;
    const { data } = await state.client.from("app_data").select("updated_at").eq("user_id", state.user.id).maybeSingle();
    if (data && data.updated_at && new Date(data.updated_at) > new Date(state.version)) showConflict();
  }

  // ---------------- Límites del plan (en el navegador) ----------------
  // El servidor vuelve a verificar pedidos e impresoras (ver schema.sql).
  function allow(feature) {
    const L = limits();
    let ok = true;
    if (feature === "orders") ok = ordersThisMonth() < L.ordersPerMonth;
    else if (feature === "printers") { try { ok = (appData.printers || []).length < L.printers; } catch (e) {} }
    else ok = !!L[feature];
    if (!ok) openUpgrade(feature);
    return ok;
  }

  const FEATURE_MSG = {
    orders: () => t(`El plan Gratis incluye ${PLANS.free.ordersPerMonth} pedidos o cotizaciones guardadas al mes. Pásate a Pro para tenerlos ilimitados.`, `The Free plan includes ${PLANS.free.ordersPerMonth} saved orders or quotes per month. Upgrade to Pro for unlimited.`),
    printers: () => effectivePlan() === "pro"
      ? t("El plan Pro incluye hasta 3 impresoras. El plan Taller no tiene límite.", "The Pro plan includes up to 3 printers. The Workshop plan has no limit.")
      : t("El plan Gratis incluye 1 impresora. Pro incluye 3 y Taller no tiene límite.", "The Free plan includes 1 printer. Pro includes 3 and Workshop is unlimited."),
    pdf: () => t("Las cotizaciones en PDF con tu marca son parte del plan Pro.", "Branded PDF quotes are part of the Pro plan."),
    logo: () => t("Agregar el logo de tu empresa es parte del plan Pro.", "Adding your company logo is part of the Pro plan."),
    employees: () => t("El modo empleado con PIN y permisos es parte del plan Taller.", "Employee mode with PINs and permissions is part of the Workshop plan.")
  };

  // ---------------- Interfaz de cuenta y planes ----------------
  const POLAR = CFG.payments === "polar";
  async function billing(action, extra) {
    const { data, error } = await state.client.functions.invoke("billing", { body: Object.assign({ action, lang: lang() }, extra || {}) });
    if (error || !data || !data.url) {
      let detail = "";
      try { detail = error && error.context ? JSON.stringify(await error.context.json()) : ""; } catch (e) {}
      console.error("billing", error, detail);
      throw new Error(detail.includes("not_configured") ? t("Los pagos todavía no están activados.", "Payments aren't enabled yet.") : t("No pudimos abrir el pago. Intenta de nuevo en un momento.", "We couldn't open checkout. Please try again shortly."));
    }
    return data.url;
  }
  async function startCheckout(key, btn) {
    const [plan, period] = key.split("_");
    if (btn) { btn.disabled = true; btn.textContent = t("Abriendo pago seguro…", "Opening secure checkout…"); }
    try { location.href = await billing("checkout", { plan, period }); }
    catch (e) { alertToast("⚠️ " + e.message); if (btn) { btn.disabled = false; btn.textContent = t("Intentar de nuevo", "Try again"); } }
  }
  async function openPortal(btn) {
    if (btn) { btn.disabled = true; }
    try { location.href = await billing("portal"); }
    catch (e) { alertToast("⚠️ " + e.message); if (btn) btn.disabled = false; }
  }
  function checkoutUrl(key) {
    if (POLAR) return "#polar:" + key;
    const base = (CFG.checkout || {})[key];
    if (!base || base.includes("TU-TIENDA")) return null;
    const u = new URL(base);
    u.searchParams.set("checkout[custom][user_id]", state.user.id);
    if (state.user.email) u.searchParams.set("checkout[email]", state.user.email);
    u.searchParams.set("checkout[custom][lang]", lang());
    return u.toString();
  }

  function trialDaysLeft() {
    const a = state.account || {};
    if (!a.trial_ends_at || ["active", "on_trial", "past_due"].includes(a.sub_status)) return 0;
    const ms = new Date(a.trial_ends_at) - new Date();
    return ms > 0 ? Math.ceil(ms / 86400000) : 0;
  }

  function planBadgeText() {
    const days = trialDaysLeft();
    if (days > 0 && state.account.plan === "free") return t(`Prueba Pro · ${days} días`, `Pro trial · ${days} days`);
    return `${t("Plan", "Plan")} ${planName(effectivePlan())}`;
  }

  function injectAccountUI() {
    const controls = document.querySelector(".topbar-controls");
    if (controls && !document.getElementById("tdxPlanBtn")) {
      const sync = document.createElement("span");
      sync.id = "tdxSync"; sync.className = "tdx-sync saved"; sync.setAttribute("data-no-translate", "");
      const btn = document.createElement("button");
      btn.type = "button"; btn.id = "tdxPlanBtn"; btn.className = "btn btn-sm tdx-plan-btn"; btn.setAttribute("data-no-translate", "");
      btn.onclick = () => openAccount();
      controls.prepend(btn);
      controls.prepend(sync);
    }
    refreshAccountUI();
    setSync("saved");
  }

  function refreshAccountUI() {
    const btn = document.getElementById("tdxPlanBtn");
    if (btn) btn.textContent = `⭐ ${planBadgeText()}`;
    document.body.classList.toggle("tdx-plan-free", effectivePlan() === "free");
    document.body.classList.toggle("tdx-no-employees", !limits().employees);
  }

  function modal(id, inner) {
    closeModal(id);
    const wrap = document.createElement("div");
    wrap.id = id; wrap.className = "tdx-modal"; wrap.setAttribute("data-no-translate", "");
    wrap.innerHTML = `<div class="tdx-modal-card">${inner}</div>`;
    wrap.addEventListener("click", (e) => { if (e.target === wrap) closeModal(id); });
    document.body.appendChild(wrap);
    return wrap;
  }
  function closeModal(id) { const el = document.getElementById(id); if (el) el.remove(); }

  function plansHtml(period, highlight) {
    const P = CFG.prices || { pro: { monthly: 7, yearly: 70 }, taller: { monthly: 15, yearly: 150 } };
    const cur = effectivePlan();
    const per = period === "yearly" ? t("/año", "/yr") : t("/mes", "/mo");
    const card = (key, price, features, ckKey) => {
      const isCur = cur === key && (key === "free" || (state.account && state.account.sub_status));
      const url = ckKey ? checkoutUrl(ckKey) : null;
      let action;
      if (key === "free") action = `<span class="tdx-plan-cta muted">${cur === "free" ? t("Tu plan actual", "Your current plan") : t("Incluido", "Included")}</span>`;
      else if (isCur) action = `<span class="tdx-plan-cta muted">${t("Tu plan actual", "Your current plan")}</span>`;
      else if (url && POLAR) action = `<button type="button" class="btn btn-primary tdx-plan-cta" onclick="TridexCloud.startCheckout('${ckKey}', this)">${t("Elegir", "Choose")} ${planName(key)}</button>`;
      else if (url) action = `<a class="btn btn-primary tdx-plan-cta" href="${escHtml(url)}" target="_blank" rel="noopener">${t("Elegir", "Choose")} ${planName(key)}</a>`;
      else action = `<span class="tdx-plan-cta muted">${t("Pago aún no configurado", "Checkout not set up yet")}</span>`;
      return `<div class="tdx-plan ${highlight === key ? "hl" : ""}">
        <div class="tdx-plan-name">${planName(key)}</div>
        <div class="tdx-plan-price">${price === 0 ? t("Gratis", "Free") : `US$${price}<small>${per}</small>`}</div>
        <ul>${features.map((f) => `<li>${f}</li>`).join("")}</ul>${action}</div>`;
    };
    return `<div class="tdx-plans">
      ${card("free", 0, [t("Calculadora FDM y resina", "FDM & resin calculator"), t("15 pedidos o cotizaciones al mes", "15 orders or quotes / month"), t("1 impresora", "1 printer"), t("Inventario de filamento, resina e insumos", "Filament, resin & supplies inventory"), t("Cotización por WhatsApp", "WhatsApp quotes")])}
      ${card("pro", P.pro[period], [t("Todo lo de Gratis", "Everything in Free"), t("Pedidos y cotizaciones ilimitados", "Unlimited orders & quotes"), t("PDF de cotización con tu logo", "PDF quotes with your logo"), t("Hasta 3 impresoras", "Up to 3 printers"), t("Finanzas y reportes de ganancia", "Finance & profit reports")], period === "yearly" ? "pro_yearly" : "pro_monthly")}
      ${card("taller", P.taller[period], [t("Todo lo de Pro", "Everything in Pro"), t("Impresoras ilimitadas", "Unlimited printers"), t("Modo empleado con PIN y permisos", "Employee mode with PINs & permissions"), t("Soporte prioritario", "Priority support")], period === "yearly" ? "taller_yearly" : "taller_monthly")}
    </div>`;
  }

  function openUpgrade(feature) {
    const msg = (FEATURE_MSG[feature] || FEATURE_MSG.orders)();
    openAccount(msg, feature === "employees" || (feature === "printers" && effectivePlan() === "pro") ? "taller" : "pro");
  }

  function openAccount(message, highlight) {
    const a = state.account || {};
    let period = "monthly";
    const statusLabel = {
      active: t("Activa", "Active"), on_trial: t("En prueba", "Trial"), past_due: t("Pago pendiente", "Payment due"),
      cancelled: t("Cancelada (activa hasta el fin del periodo)", "Cancelled (active until period end)"), expired: t("Vencida", "Expired"),
      paused: t("Pausada", "Paused"), unpaid: t("Sin pagar", "Unpaid")
    }[a.sub_status] || t("Sin suscripción", "No subscription");
    const days = trialDaysLeft();
    const render = () => {
      const el = modal("tdxAccount", `
        <button class="tdx-x" aria-label="Cerrar" onclick="document.getElementById('tdxAccount').remove()">✕</button>
        ${message ? `<div class="tdx-upsell">🔒 ${escHtml(message)}</div>` : ""}
        <h3>${t("Mi cuenta y plan", "My account & plan")}</h3>
        <div class="tdx-acc-grid">
          <div><span>${t("Correo", "Email")}</span><strong>${escHtml(state.user.email || "")}</strong></div>
          <div><span>${t("Plan actual", "Current plan")}</span><strong>${planName(effectivePlan())}</strong></div>
          <div><span>${t("Suscripción", "Subscription")}</span><strong>${statusLabel}</strong></div>
          ${days > 0 ? `<div><span>${t("Prueba gratis", "Free trial")}</span><strong>${days} ${t("días restantes", "days left")}</strong></div>` : ""}
          ${effectivePlan() === "free" ? `<div><span>${t("Pedidos este mes", "Orders this month")}</span><strong>${ordersThisMonth()} / ${PLANS.free.ordersPerMonth}</strong></div>` : ""}
        </div>
        <div class="tdx-period">
          <button type="button" class="${period === "monthly" ? "on" : ""}" data-p="monthly">${t("Mensual", "Monthly")}</button>
          <button type="button" class="${period === "yearly" ? "on" : ""}" data-p="yearly">${t("Anual · 2 meses gratis", "Yearly · 2 months free")}</button>
        </div>
        ${plansHtml(period, highlight)}
        <p class="tdx-note">${t("Precios en dólares. Se paga con tarjeta desde cualquier país de Latinoamérica y Estados Unidos. Los impuestos se calculan en el pago.", "Prices in USD. Pay by card from anywhere in Latin America and the United States. Taxes are calculated at checkout.")}</p>
        <h4 class="tdx-sub">${t("Tus datos", "Your data")}</h4>
        <div class="tdx-acc-actions">
          <button type="button" class="btn btn-outline btn-sm" onclick="document.getElementById('tdxAccount').remove();TridexCloud.startTour(0)">🧭 ${t("Ver recorrido", "Take the tour")}</button>
          <button type="button" class="btn btn-outline btn-sm" onclick="exportBackupJSON()">💾 ${t("Descargar copia completa", "Download full backup")}</button>
          <button type="button" class="btn btn-outline btn-sm" onclick="exportOrdersCSV()">📊 ${t("Exportar pedidos (Excel)", "Export orders (Excel)")}</button>
          <label class="btn btn-outline btn-sm" style="margin:0;cursor:pointer">📂 ${t("Cargar copia", "Restore backup")}<input type="file" accept=".json" style="display:none" onchange="importBackupJSON(event)"></label>
        </div>
        <h4 class="tdx-sub">${t("Cuenta", "Account")}</h4>
        <div class="tdx-acc-actions">
          <button type="button" class="btn btn-outline btn-sm" id="tdxPass">🔑 ${t("Cambiar contraseña", "Change password")}</button>
          ${CFG.supportEmail ? `<a class="btn btn-outline btn-sm" href="mailto:${escHtml(CFG.supportEmail)}?subject=${encodeURIComponent(t("Eliminar mi cuenta de PrintLedger", "Delete my PrintLedger account"))}">🗑️ ${t("Pedir eliminar mi cuenta", "Request account deletion")}</a>` : ""}
        </div>
        <div class="tdx-acc-actions">
          ${POLAR && a.sub_status ? `<button type="button" class="btn btn-outline btn-sm" onclick="TridexCloud.openPortal(this)">💳 ${t("Gestionar o cancelar suscripción", "Manage or cancel subscription")}</button>` : ""}
          ${!POLAR && a.portal_url ? `<a class="btn btn-outline btn-sm" href="${escHtml(a.portal_url)}" target="_blank" rel="noopener">💳 ${t("Gestionar o cancelar suscripción", "Manage or cancel subscription")}</a>` : ""}
          <button type="button" class="btn btn-outline btn-sm" id="tdxRefresh">🔄 ${t("Ya pagué, actualizar", "I paid, refresh")}</button>
          <button type="button" class="btn btn-outline btn-sm" id="tdxLogout">🚪 ${t("Cerrar sesión", "Sign out")}</button>
        </div>
        <p class="tdx-legal"><a href="${escHtml(CFG.termsUrl || "#")}" target="_blank">${t("Términos", "Terms")}</a> · <a href="${escHtml(CFG.privacyUrl || "#")}" target="_blank">${t("Privacidad", "Privacy")}</a>${CFG.supportEmail ? ` · ${escHtml(CFG.supportEmail)}` : ""}</p>`);
      el.querySelectorAll(".tdx-period button").forEach((b) => b.onclick = () => { period = b.dataset.p; render(); });
      el.querySelector("#tdxLogout").onclick = logout;
      el.querySelector("#tdxPass").onclick = async () => {
        const pw = prompt(t("Nueva contraseña (mínimo 8 caracteres):", "New password (at least 8 characters):"));
        if (!pw) return;
        if (pw.length < 8) return alertToast(t("La contraseña debe tener al menos 8 caracteres.", "Password must be at least 8 characters."));
        const { error } = await state.client.auth.updateUser({ password: pw });
        alertToast(error ? error.message : t("Contraseña actualizada.", "Password updated."));
      };
      el.querySelector("#tdxRefresh").onclick = async () => { await loadAccount(); refreshAccountUI(); openAccount(null, highlight); alertToast(t("Plan actualizado: ", "Plan updated: ") + planName(effectivePlan())); };
    };
    render();
  }

  async function logout() {
    if (state.pending || state.saving) { clearTimeout(state.timer); await flush(); }
    await state.client.auth.signOut();
    location.href = "login.html";
  }

  async function loadAccount() {
    const { data, error } = await state.client.rpc("my_account");
    if (error) throw error;
    state.account = data || { effective_plan: "free", plan: "free" };
    return state.account;
  }

  // ---------------- Diálogo de confirmación reutilizable ----------------
  function confirmDialog({ icon = "ℹ️", title, body, ok, cancel, tone = "warn", alt }) {
    return new Promise((resolve) => {
      const el = modal("tdxConfirm", `
        <div class="tdx-dialog ${tone}">
          <div class="tdx-dialog-icon">${icon}</div>
          <h3>${title}</h3>
          <div class="tdx-dialog-body">${body}</div>
          <div class="tdx-acc-actions" style="justify-content:flex-end">
            <button type="button" class="btn btn-outline btn-sm" id="tdxNo">${cancel || t("Cancelar", "Cancel")}</button>
            ${alt ? `<button type="button" class="btn btn-outline btn-sm" id="tdxAlt">${alt}</button>` : ""}
            <button type="button" class="btn ${tone === "danger" ? "btn-danger" : "btn-primary"} btn-sm" id="tdxYes">${ok || t("Continuar", "Continue")}</button>
          </div>
        </div>`);
      el.querySelector(".tdx-modal-card").classList.add("tdx-narrow");
      const done = (v) => { closeModal("tdxConfirm"); resolve(v); };
      el.querySelector("#tdxYes").onclick = () => done(true);
      el.querySelector("#tdxNo").onclick = () => done(false);
      if (alt) el.querySelector("#tdxAlt").onclick = () => done("alt");
      el.addEventListener("click", (e) => { if (e.target === el) done(false); });
      setTimeout(() => el.querySelector("#tdxYes").focus(), 30);
    });
  }

  // ---------------- Cambio de moneda con advertencia ----------------
  async function onCurrencyChange(sel) {
    const s = appData.settings;
    const from = (s.currencyCode || "COP").toUpperCase();
    const to = sel.value;
    if (from === to) return;
    const money = (v) => `${Number(v || 0).toLocaleString(lang() === "en" ? "en-US" : "es-CO")} ${from}`;
    const nPrinters = (appData.printers || []).length, nMat = (appData.filaments || []).length, nSup = (appData.otherMaterials || []).length;
    state.applyEx = true;
    const yes = await confirmDialog({
      icon: "💱",
      title: t(`¿Cambiar la moneda de ${from} a ${to}?`, `Change currency from ${from} to ${to}?`),
      body: `<p>${t("Los <b>números que ya guardaste no se convierten</b>. Solo cambia el símbolo que se muestra.", "<b>Saved numbers are not converted</b>. Only the displayed currency changes.")}</p>
        <p>${t("Por ejemplo, hoy tienes:", "For example, you currently have:")}</p>
        <ul>
          <li>${t("Costo de luz", "Power cost")}: <b>${money(s.kwhCost)}</b> ${t("por kWh", "per kWh")}</li>
          <li>${t("Tarifa de diseño", "Design rate")}: <b>${money(s.designRate)}</b> ${t("por hora", "per hour")}</li>
          <li>${t("Tarifa de post-proceso", "Post-processing rate")}: <b>${money(s.laborRate)}</b> ${t("por hora", "per hour")}</li>
        </ul>
        <p>${t(`Después de cambiar, revisa también el costo de tus <b>${nPrinters} impresora(s)</b>, <b>${nMat} material(es)</b> y <b>${nSup} insumo(s)</b>. Los pedidos anteriores conservan sus valores.`, `After switching, also review the cost of your <b>${nPrinters} printer(s)</b>, <b>${nMat} material(s)</b> and <b>${nSup} supply item(s)</b>. Past orders keep their values.`)}</p>
        <label class="tdx-check"><input type="checkbox" checked onchange="TridexCloud._state.applyEx=this.checked"> <span>${t(`Usar los valores de ejemplo para ${to}:`, `Use the example values for ${to}:`)}</span></label>
        ${exampleListHtml(to)}`,
      ok: t(`Sí, cambiar a ${to}`, `Yes, switch to ${to}`),
      cancel: t(`No, dejar ${from}`, `No, keep ${from}`)
    });
    const useEx = state.applyEx !== false; state.applyEx = true;
    if (!yes) { sel.value = from; return; }
    s.currencyCode = to;
    scaleCalcDefaults();
    if (useEx) applyExampleValues(to);
    if (typeof saveData === "function") saveData();
    alertToast(t(`Moneda cambiada a ${to}. Ajusta tus tarifas y costos.`, `Currency changed to ${to}. Adjust your rates and costs.`));
    const kwh = document.getElementById("cfgKwhCost");
    if (kwh) { kwh.scrollIntoView({ behavior: "smooth", block: "center" }); kwh.classList.add("tdx-attn"); setTimeout(() => { kwh.focus(); kwh.select && kwh.select(); }, 400); setTimeout(() => kwh.classList.remove("tdx-attn"), 4000); }
  }

  // ---------------- Barra de precio flotante en el cotizador ----------------
  function setupPriceBar() {
    const box = document.querySelector(".quote-result-box");
    const total = document.getElementById("resTotalPrice");
    if (!box || !total || document.getElementById("tdxPriceBar")) return;
    const bar = document.createElement("div");
    bar.id = "tdxPriceBar"; bar.className = "no-print"; bar.setAttribute("data-no-translate", "");
    bar.innerHTML = `<div><small id="tdxPbLabel"></small><strong id="tdxPbTotal"></strong></div>
      <button type="button" class="btn btn-sm" id="tdxPbSee"></button>
      <button type="button" class="btn btn-sm btn-primary" id="tdxPbSave"></button>`;
    document.body.appendChild(bar);
    bar.querySelector("#tdxPbSee").onclick = () => box.scrollIntoView({ behavior: "smooth", block: "center" });
    bar.querySelector("#tdxPbSave").onclick = () => { if (typeof saveQuoteAsOrder === "function") saveQuoteAsOrder(); };
    let boxVisible = true;
    const sync = () => {
      const tab = document.getElementById("tab-calculadora");
      const onCalc = tab && tab.classList.contains("active");
      document.getElementById("tdxPbLabel").textContent = t("Precio sugerido", "Suggested price");
      document.getElementById("tdxPbTotal").textContent = total.textContent;
      document.getElementById("tdxPbSee").textContent = t("Ver detalle", "Details");
      document.getElementById("tdxPbSave").textContent = "✅ " + t("Guardar pedido", "Save order");
      bar.classList.toggle("show", !!onCalc && !boxVisible);
    };
    new IntersectionObserver((entries) => { boxVisible = entries[0].isIntersecting; sync(); }).observe(box);
    new MutationObserver(sync).observe(total, { childList: true, characterData: true, subtree: true });
    document.querySelectorAll(".tab-btn").forEach((b) => b.addEventListener("click", () => setTimeout(sync, 50)));
    sync();
  }

  // ---------------- Primer ingreso ----------------
  function onboarding() {
    return new Promise((resolve) => {
      const currencies = ["USD", "COP", "MXN", "ARS", "CLP", "PEN", "BRL", "VES", "GTQ", "CRC", "DOP", "UYU", "BOB", "PYG", "HNL", "NIO", "PAB", "EUR"];
      const guess = guessCurrency();
      showBootScreen(`
        <div class="tdx-logo">🧊</div>
        <h2>${t("Bienvenido a", "Welcome to")} ${escHtml(CFG.appName || "PrintLedger")}</h2>
        <p>${t("Tres datos y tu taller queda listo. Tienes 14 días del plan Pro gratis.", "Three quick details and your workshop is ready. You get 14 days of Pro for free.")}</p>
        <label>${t("Nombre de tu taller o empresa", "Your workshop or company name")}</label>
        <input id="obName" placeholder="${t("Ej: Impresiones 3D Andes", "e.g. Andes 3D Prints")}">
        <label>${t("Moneda para tus precios", "Currency for your prices")}</label>
        <select id="obCur">${currencies.map((c) => `<option ${c === guess ? "selected" : ""}>${c}</option>`).join("")}</select>
        <label>${t("Idioma", "Language")}</label>
        <select id="obLang"><option value="es" ${lang() === "es" ? "selected" : ""}>Español</option><option value="en" ${lang() === "en" ? "selected" : ""}>English</option></select>
        <button class="btn btn-primary" id="obGo" style="width:100%;margin-top:16px;">${t("Crear mi taller", "Create my workshop")}</button>
        <div class="tdx-note" id="obNote"></div>`);
      const paintNote = () => { document.getElementById("obNote").innerHTML = `<b>${t("Valores de ejemplo con los que empiezas:", "Example values you'll start with:")}</b>${exampleListHtml(document.getElementById("obCur").value)}<p>${t("Los cambias cuando quieras en Configuración.", "Change them anytime in Settings.")}</p>`; };
      document.getElementById("obCur").onchange = paintNote; paintNote();
      document.getElementById("obLang").onchange = (e) => { localStorage.setItem(LANG_KEY, e.target.value); onboarding().then(resolve); };
      document.getElementById("obGo").onclick = () => {
        const l = document.getElementById("obLang").value;
        localStorage.setItem(LANG_KEY, l);
        resolve(starterData(document.getElementById("obName").value.trim(), document.getElementById("obCur").value, l));
      };
    });
  }

  // ---------------- Arranque ----------------
  function loadScript(src) {
    return new Promise((res, rej) => { const s = document.createElement("script"); s.src = src; s.onload = res; s.onerror = rej; document.body.appendChild(s); });
  }

  // Viene de escanear un QR sin activar: se recuerda por si primero hay que iniciar sesión (ver qr-codes.js).
  function rememberScannedQr() {
    const code = new URLSearchParams(location.search).get("qr");
    if (!code) return;
    history.replaceState(null, "", location.pathname);
    if (/^[a-z0-9]{4,16}$/i.test(code)) localStorage.setItem("tridex_qr_pending", JSON.stringify({ code: code.toLowerCase(), at: Date.now() }));
  }

  async function boot() {
    rememberScannedQr();
    showBootScreen(`<div class="tdx-spinner"></div><p>${t("Cargando tu taller…", "Loading your workshop…")}</p>`);
    if (!CFG.supabaseUrl || CFG.supabaseUrl.includes("TU-PROYECTO") || !window.supabase) {
      showBootScreen(`<h2>⚙️ ${t("Falta configurar", "Setup needed")}</h2><p>${t("Completa config.js con los datos de Supabase (ver GUIA.md).", "Fill in config.js with your Supabase details (see GUIA.md).")}</p>`);
      return;
    }
    state.client = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey);
    const { data: { session } } = await state.client.auth.getSession();
    if (!session) { location.replace("login.html"); return; }
    state.user = session.user;
    state.client.auth.onAuthStateChange((event) => { if (event === "SIGNED_OUT") location.replace("login.html"); });

    try {
      await loadAccount();
      const { data: row, error } = await state.client.from("app_data").select("data, updated_at").eq("user_id", state.user.id).maybeSingle();
      if (error) throw error;
      let data = row && row.data && Object.keys(row.data).length ? row.data : null;
      if (row && row.updated_at) state.version = row.updated_at;
      if (!data) {
        data = await onboarding();
        showBootScreen(`<div class="tdx-spinner"></div><p>${t("Preparando tu taller…", "Setting up your workshop…")}</p>`);
        const { data: ins, error: insErr } = await state.client.from("app_data").upsert({ user_id: state.user.id, data }).select("updated_at");
        if (insErr) throw insErr;
        if (ins && ins[0]) state.version = ins[0].updated_at;
      }
      if (!data.settings) data.settings = {};
      if (!data.settings.currencyCode) data.settings.currencyCode = "COP";
      window.TRIDEX_INITIAL_DATA = data;
    } catch (err) {
      console.error(err);
      showBootScreen(`<h2>⚠️ ${t("No pudimos cargar tus datos", "We couldn't load your data")}</h2><p>${escHtml(err.message || err)}</p><button class="btn btn-primary" onclick="location.reload()">${t("Reintentar", "Retry")}</button>`);
      return;
    }

    await loadScript("app-core.js?v=4");
    injectAccountUI();
    try { installHelpers(); } catch (e) { console.error(e); }
    hideBootScreen();
    loadScript("qr-codes.js?v=1").catch((e) => console.error("qr-codes", e));
    if (!(appData.settings && appData.settings.tourDone) && !new URLSearchParams(location.search).get("paid")) setTimeout(() => startTour(0), 500);

    // Volviendo del pago: revisar el plan unas veces mientras llega el aviso de Lemon Squeezy.
    if (new URLSearchParams(location.search).get("paid")) {
      history.replaceState(null, "", location.pathname);
      for (let i = 0; i < 6; i++) {
        await new Promise((r) => setTimeout(r, 2500));
        await loadAccount().catch(() => {});
        if (effectivePlan() !== "free" && state.account.sub_status) break;
      }
      refreshAccountUI();
      alertToast(t("¡Gracias! Tu plan: ", "Thank you! Your plan: ") + planName(effectivePlan()));
    }
    document.addEventListener("visibilitychange", () => { if (!document.hidden) { loadAccount().then(refreshAccountUI).catch(() => {}); checkRemoteVersion().catch(() => {}); } });
    window.addEventListener("focus", () => checkRemoteVersion().catch(() => {}));
    setupPriceBar();
  }

  // ---------------- Ayudas interactivas (diálogos, recorrido, "?") ----------------
  const NO_UNDO = () => `<p class="tdx-muted-note">⚠️ ${t("Esta acción no se puede deshacer.", "This can't be undone.")}</p>`;

  function wrapGlobal(name, makeWrapper) {
    const orig = window[name];
    if (typeof orig !== "function" || orig.__tdx) return;
    const w = makeWrapper(orig);
    w.__tdx = true;
    window[name] = w;
  }

  async function confirmDelete(what, extra) {
    return confirmDialog({
      icon: "🗑️", tone: "danger",
      title: t(`¿Eliminar ${what}?`, `Delete ${what}?`),
      body: (extra || "") + NO_UNDO(),
      ok: t("Sí, eliminar", "Yes, delete"), cancel: t("No, conservar", "No, keep it")
    });
  }


  // Valores de ejemplo del cotizador vienen en pesos colombianos: convertirlos a la moneda de la cuenta.
  const COP_CALC_DEFAULTS = { calcResinPrintCostL: 120000, calcResinIpaCostL: 25000, calcResinPlateSupplies: 2500, calcNfcUnitCost: 2000, calcNfcClientExtra: 10000, calcResinCostKg: 70000, calcResinSupplies: 500, calcResinClientExtra: 4500, calcStickerSheetCost: 1500, calcExtraCosts: 1200, prtCost: 2200000, prtMaint: 150, manCost: 0 };
  function convertFromCop(v, code) {
    if (code === "COP") return v;
    const x = (v / USD_RATE.COP) * (USD_RATE[code] || 1);
    return ZERO_DECIMALS.includes(code) ? niceRound(x) : Math.round(x * 100) / 100;
  }
  function scaleCalcDefaults() {
    const code = ((appData.settings && appData.settings.currencyCode) || "COP").toUpperCase();
    Object.keys(COP_CALC_DEFAULTS).forEach((id) => {
      const el = document.getElementById(id); if (!el || !COP_CALC_DEFAULTS[id]) return;
      const auto = el.dataset.tdxAuto != null ? el.dataset.tdxAuto : String(COP_CALC_DEFAULTS[id]);
      if (String(el.value) !== auto) return; // el usuario ya escribió su propio valor
      const nv = String(convertFromCop(COP_CALC_DEFAULTS[id], code));
      el.value = nv; el.defaultValue = nv; el.dataset.tdxAuto = nv;
    });
    try { if (typeof calculateQuote === "function") calculateQuote(); } catch (e) {}
  }

  function showExampleValues() {
    const cur = ((appData.settings && appData.settings.currencyCode) || "COP").toUpperCase();
    confirmDialog({
      icon: "💡", tone: "warn",
      title: t(`Valores de ejemplo en ${cur}`, `Example values in ${cur}`),
      body: `<p>${t("Si no sabes cuánto cobrar, puedes partir de estos valores:", "If you're not sure what to charge, start from these values:")}</p>${exampleListHtml(cur)}
        <p>${t("Hoy tienes", "You currently have")}: ${t("luz", "power")} <b>${appData.settings.kwhCost}</b> · ${t("post-proceso", "post-processing")} <b>${appData.settings.laborRate}</b> · ${t("diseño", "design")} <b>${appData.settings.designRate}</b>.</p>`,
      ok: t("Usar estos valores", "Use these values"), cancel: t("Dejar los míos", "Keep mine")
    }).then((y) => { if (y) { applyExampleValues(cur); alertToast(t("Valores de ejemplo aplicados. Guárdalos o ajústalos.", "Example values applied. Adjust them if needed.")); } });
  }

  function installHelpers() {
    scaleCalcDefaults();
    const curSel = document.getElementById("cfgCurrency");
    if (curSel && !document.getElementById("tdxExBtn")) {
      const b = document.createElement("button");
      b.type = "button"; b.id = "tdxExBtn"; b.className = "btn btn-outline btn-sm"; b.style.marginTop = "6px";
      b.setAttribute("data-no-translate", "");
      b.textContent = "💡 " + t("Valores de ejemplo para mi país", "Example values for my country");
      b.onclick = showExampleValues;
      curSel.insertAdjacentElement("afterend", b);
    }
    try {
      const cm = document.getElementById("calcCommission");
      if (cm && Number(appData.settings.commissionPct) > 0 && !Number(cm.value)) { cm.value = appData.settings.commissionPct; calculateQuote(); }
    } catch (e) {}
    const esc = escHtml;
    const isOwner = () => typeof currentRole === "undefined" || currentRole !== "employee";

    // 1 y 7 · Guardar pedido: avisar si falta nombre/cliente y avisar cerca del límite del plan Gratis.
    wrapGlobal("saveQuoteAsOrder", (orig) => async function () {
      const isNew = typeof editingOrderId === "undefined" || editingOrderId === null;
      if (isNew) {
        const pEl = document.getElementById("calcProjectName"), cEl = document.getElementById("calcClientName");
        const missing = [];
        if (pEl && !pEl.value.trim()) missing.push({ el: pEl, label: t("el nombre de la pieza", "the part name"), def: t("Pieza Impresa 3D", "Pieza Impresa 3D") });
        if (cEl && !cEl.value.trim()) missing.push({ el: cEl, label: t("el cliente", "the customer"), def: "Cliente General" });
        if (missing.length) {
          const yes = await confirmDialog({
            icon: "📝",
            title: t("Falta información del pedido", "Order details are missing"),
            body: `<p>${t("No escribiste", "You didn't enter")} <b>${missing.map((m) => m.label).join(t(" ni ", " or "))}</b>.</p>
              <p>${t("Si lo guardas así, aparecerá como", "If you save it like this, it will show as")} <b>“${missing.map((m) => m.def).join(" · ")}”</b> ${t("y será difícil encontrarlo después en Pedidos y Clientes.", "and will be hard to find later in Orders and Customers.")}</p>`,
            ok: t("Completar datos", "Fill in details"), cancel: t("Guardar así", "Save anyway")
          });
          if (yes) {
            const f = missing[0].el;
            f.scrollIntoView({ behavior: "smooth", block: "center" });
            f.classList.add("tdx-attn"); f.focus();
            setTimeout(() => f.classList.remove("tdx-attn"), 2500);
            return;
          }
        }
      }
      const before = ordersThisMonth();
      const r = orig.apply(this, arguments);
      const after = ordersThisMonth();
      const max = limits().ordersPerMonth;
      if (isNew && after > before && Number.isFinite(max)) {
        const left = max - after;
        if (left <= 3) {
          setTimeout(() => confirmDialog({
            icon: left <= 0 ? "⛔" : "⏳",
            title: left <= 0
              ? t(`Usaste tus ${max} pedidos de este mes`, `You've used your ${max} orders this month`)
              : t(`Te quedan ${left} de ${max} pedidos este mes`, `${left} of ${max} orders left this month`),
            body: `<p>${t(`El plan Gratis permite guardar ${max} pedidos o cotizaciones por mes.`, `The Free plan lets you save ${max} orders or quotes per month.`)} ${left <= 0
              ? t("Podrás guardar más el próximo mes, o pasarte a Pro para tenerlos ilimitados. La calculadora sigue funcionando.", "You can save more next month, or upgrade to Pro for unlimited. The calculator keeps working.")
              : t("Cuando llegues al límite podrás seguir cotizando, pero no guardar nuevos pedidos hasta el próximo mes.", "When you reach the limit you can still quote, but not save new orders until next month.")}</p>`,
            ok: t("Ver planes", "See plans"), cancel: t("Entendido", "Got it"), tone: "warn"
          }).then((y) => { if (y) openUpgrade("orders"); }), 400);
        }
      }
      return r;
    });

    // 2 · Confirmar antes de borrar.
    wrapGlobal("deleteOrder", (orig) => async function (id) {
      if (!isOwner()) return orig.apply(this, arguments);
      const o = (appData.orders || []).find((x) => Number(x.id) === Number(id));
      const what = o ? `${t("el pedido", "the order")} “${esc(o.project)}” ${t("de", "for")} ${esc(o.client)}` : t("este pedido", "this order");
      const extra = o ? `<p>${t("Fecha", "Date")}: ${esc(o.date || "")} · ${t("Total", "Total")}: <b>${esc(typeof formatMoney === "function" ? formatMoney(Number(o.totalPrice) || 0) : o.totalPrice)}</b></p><p>${t("Desaparece de Pedidos, del Resumen y de las Finanzas. Si ya descontaste material del inventario, ese material no vuelve.", "It disappears from Orders, Summary and Finances. Material already deducted from inventory is not returned.")}</p>` : "";
      if (await confirmDelete(what, extra)) return orig.apply(this, arguments);
    });
    wrapGlobal("deleteFilament", (orig) => async function (id) {
      if (!isOwner() || (appData.filaments || []).length <= 1) return orig.apply(this, arguments);
      const f = (appData.filaments || []).find((x) => Number(x.id) === Number(id));
      const name = f ? [f.brand, f.colorName, f.type].filter(Boolean).join(" · ") : "";
      if (await confirmDelete(`${t("el material", "the material")} “${esc(name)}”`, `<p>${t("Se quita del inventario y ya no aparecerá en la calculadora. Los pedidos guardados no cambian.", "It's removed from inventory and won't appear in the calculator. Saved orders don't change.")}</p>`)) return orig.apply(this, arguments);
    });
    wrapGlobal("deletePrinter", (orig) => async function (id) {
      if (!isOwner() || (appData.printers || []).length <= 1) return orig.apply(this, arguments);
      const p = (appData.printers || []).find((x) => Number(x.id) === Number(id));
      if (await confirmDelete(`${t("la impresora", "the printer")} “${esc(p ? p.name : "")}”`, `<p>${t("Ya no podrás elegirla en la calculadora. Los pedidos guardados no cambian.", "You won't be able to pick it in the calculator. Saved orders don't change.")}</p>`)) return orig.apply(this, arguments);
    });
    wrapGlobal("deleteExpense", (orig) => async function (id) {
      if (!isOwner()) return orig.apply(this, arguments);
      const e = (appData.expenses || []).find((x) => Number(x.id) === Number(id));
      const extra = e ? `<p>${esc(e.date || "")} · ${esc(e.category || "")} · <b>${esc(typeof formatMoney === "function" ? formatMoney(Number(e.amount) || 0) : e.amount)}</b></p><p>${t("Tus finanzas se recalculan sin este gasto. Si sumó material al inventario, ese material no se resta.", "Finances are recalculated without it. Material it added to inventory is not removed.")}</p>` : "";
      if (await confirmDelete(`${t("el gasto", "the expense")} “${esc(e ? e.description || "" : "")}”`, extra)) return orig.apply(this, arguments);
    });
    wrapGlobal("deleteOtherMaterial", (orig) => async function (id) {
      if (!isOwner()) return orig.apply(this, arguments);
      const m = (appData.otherMaterials || []).find((x) => Number(x.id) === Number(id));
      if (await confirmDelete(`${t("el insumo", "the supply")} “${esc(m ? m.name : "")}”`, `<p>${t("Se quita del inventario y de la lista de insumos de la calculadora.", "It's removed from inventory and from the calculator's supply list.")}</p>`)) return orig.apply(this, arguments);
    });
    wrapGlobal("deleteClientAt", (orig) => async function (i) {
      if (!isOwner()) return orig.apply(this, arguments);
      const c = (typeof lastClientDir !== "undefined" ? lastClientDir : [])[i];
      if (!c || !c.record) return orig.apply(this, arguments);
      const ok = await confirmDelete(`${t("la ficha de", "the record of")} ${esc(c.name)}`, `<p>${t("Se borran su teléfono, correo, ciudad y notas. <b>Sus pedidos no se borran</b>.", "Phone, email, city and notes are deleted. <b>Their orders are kept</b>.")}</p>`);
      if (!ok) return;
      const nc = window.confirm; window.confirm = () => true;
      try { return orig.apply(this, arguments); } finally { window.confirm = nc; }
    });

    // 3 · Mostrar qué se va a descontar del inventario.
    wrapGlobal("deductOrderFilament", (orig) => async function (orderId) {
      const ord = (appData.orders || []).find((o) => Number(o.id) === Number(orderId));
      if (!ord) return orig.apply(this, arguments);
      const qty = Math.max(1, Number(ord.quantity) || 1);
      const p = ord.calcParams || {};
      const rows = [];
      const fil = (id) => (appData.filaments || []).find((f) => String(f.id) === String(id));
      const sup = (id) => (appData.otherMaterials || []).find((m) => String(m.id) === String(id));
      const unit = (f) => (typeof materialUnit === "function" ? materialUnit(f) : "g");
      const add = (name, used, have, u) => rows.push({ name, used, have, u });
      if (Array.isArray(ord.filamentsUsed) && ord.filamentsUsed.length) {
        ord.filamentsUsed.forEach((x) => { const f = fil(x.filamentId); if (f && x.gramsTotal > 0) add([f.brand, f.colorName].filter(Boolean).join(" · "), x.gramsTotal, Number(f.remainingWeight) || 0, unit(f)); });
      } else { const f = fil(ord.filamentId); if (f) add(f.brand, Number(ord.gramsTotal) || 0, Number(f.remainingWeight) || 0, unit(f)); }
      (p.extraCostItems || []).forEach((it) => { if (it.materialId == null) return; const m = sup(it.materialId); const used = (Number(it.qty) || 0) * qty; if (m && used > 0) add(m.name, used, Number(m.stock) || 0, m.unit || "und"); });
      if (p.hasResin && p.coatMaterialId) { const f = fil(p.coatMaterialId); const used = Math.round((Number(p.resinGrams) || 0) * qty); if (f && used > 0) add(t("Resina de acabado ", "Coating resin ") + (f.brand || ""), used, Number(f.remainingWeight) || 0, "g"); }
      if (!rows.length) return orig.apply(this, arguments);
      const fmt = (n) => Number(n).toLocaleString(lang() === "en" ? "en-US" : "es-CO", { maximumFractionDigits: 1 });
      const short = rows.some((r) => r.used > r.have);
      const yes = await confirmDialog({
        icon: "📦", tone: ord.stockDeducted || short ? "danger" : "warn",
        title: t(`¿Descontar del inventario el pedido “${esc(ord.project)}”?`, `Deduct order “${esc(ord.project)}” from inventory?`),
        body: `${ord.stockDeducted ? `<p class="tdx-danger-note">⚠️ ${t("<b>Este pedido ya se descontó antes.</b> Si continúas, se restará otra vez.", "<b>This order was already deducted.</b> Continuing will subtract it again.")}</p>` : ""}
          <p>${t("Se restará lo siguiente:", "The following will be subtracted:")}</p>
          <table class="tdx-mini-table"><tr><th>${t("Material / insumo", "Material / supply")}</th><th>${t("Se usa", "Used")}</th><th>${t("Quedará", "Left")}</th></tr>
          ${rows.map((r) => `<tr class="${r.used > r.have ? "neg" : ""}"><td>${esc(r.name)}</td><td>−${fmt(r.used)} ${esc(r.u)}</td><td>${fmt(Math.max(0, r.have - r.used))} ${esc(r.u)}</td></tr>`).join("")}</table>
          ${short ? `<p class="tdx-danger-note">${t("En rojo: no tienes suficiente en el inventario. Quedará en 0; revisa si compraste más y regístralo.", "In red: not enough in inventory. It will be set to 0; register any new purchases.")}</p>` : ""}`,
        ok: t("Sí, descontar", "Yes, deduct"), cancel: t("Cancelar", "Cancel")
      });
      if (!yes) return;
      const was = ord.stockDeducted; ord.stockDeducted = false;
      try { return orig.apply(this, arguments); } finally { if (was && !ord.stockDeducted) ord.stockDeducted = was; }
    });

    // 4 · Cargar copia: avisar que reemplaza todo y ofrecer descargar la actual.
    wrapGlobal("importBackupJSON", (orig) => async function (event) {
      if (!isOwner()) return orig.apply(this, arguments);
      const input = event && event.target;
      const file = input && input.files ? input.files[0] : null;
      if (!file) return orig.apply(this, arguments);
      const n = (k) => (appData[k] || []).length;
      const choice = await confirmDialog({
        icon: "📂", tone: "danger",
        title: t("Cargar esta copia reemplaza tus datos actuales", "Loading this backup replaces your current data"),
        body: `<p>${t("Archivo", "File")}: <b>${esc(file.name)}</b></p>
          <p>${t("Hoy tienes en tu cuenta:", "Your account currently has:")}</p>
          <ul><li><b>${n("orders")}</b> ${t("pedidos", "orders")}</li><li><b>${n("filaments")}</b> ${t("materiales", "materials")} · <b>${n("otherMaterials")}</b> ${t("insumos", "supplies")}</li><li><b>${n("clients")}</b> ${t("fichas de clientes", "customer records")} · <b>${n("expenses")}</b> ${t("gastos", "expenses")}</li></ul>
          <p>${t("Todo eso se <b>borra y se cambia</b> por lo que trae el archivo. Te recomendamos descargar primero una copia de lo que tienes ahora.", "All of it is <b>erased and replaced</b> by the file's contents. We recommend downloading a backup of what you have now first.")}</p>`,
        ok: t("Reemplazar", "Replace"), cancel: t("Cancelar", "Cancel"),
        alt: t("💾 Descargar copia y continuar", "💾 Download backup and continue")
      });
      if (choice === "alt") { try { exportBackupJSON(); } catch (e) {} }
      if (choice === true || choice === "alt") return orig.apply(this, arguments);
      if (input) input.value = "";
    });

    installHelpIcons();
    if (window.MutationObserver) {
      let tm = null;
      new MutationObserver(() => { clearTimeout(tm); tm = setTimeout(installHelpIcons, 300); }).observe(document.body, { childList: true, subtree: true });
    }
  }

  // 6 · Íconos "?" junto a los campos que confunden.
  const HELP = {
    calcFdmPerPlate: ["Piezas por cama", "Parts per bed",
      "Cuántas piezas imprimes juntas en una misma impresión. Si sacas 10 llaveros en 3 horas, pon 10 aquí y 3 horas en el tiempo: la luz, el desgaste y la preparación se reparten entre las 10.",
      "How many parts you print together in one job. If 10 keychains take 3 hours, enter 10 here and 3 hours as the time: power, wear and setup are split across the 10."],
    calcSetupMin: ["Preparación por impresión", "Setup per print",
      "Minutos de tu trabajo en cada impresión aunque saques varias piezas: laminar el archivo, limpiar y nivelar la cama, retirar la pieza o lavar la placa de resina. Se cobra con tu tarifa de post-proceso.",
      "Your work minutes per print job no matter how many parts: slicing, cleaning and leveling the bed, removing the part or washing the resin plate. Charged at your post-processing rate."],
    calcDryHours: ["Secado de filamento", "Filament drying",
      "Horas que el filamento pasa en el secador antes de imprimir (común en TPU, PETG, nylon o filamento húmedo). Se cobra la luz del secador según la potencia que pusiste en Configuración.",
      "Hours the filament spends in the dryer before printing (common for TPU, PETG, nylon or damp filament). The dryer's power use is charged based on the wattage in Settings."],
    calcShipping: ["Envío y empaque", "Shipping and packing",
      "Lo que te cuesta enviar y empacar este pedido completo (caja, burbuja, mensajería). Se suma una sola vez al precio, sin ganancia encima.",
      "What it costs to ship and pack this whole order (box, bubble wrap, courier). Added once to the price, with no markup."],
    calcCommission: ["Comisión de venta o pago", "Sales or payment fee",
      "Porcentaje que te cobra la plataforma donde vendes o cobras: Mercado Libre, Wompi, PayPal, datáfono, etc. El precio se sube lo necesario para que la comisión no se coma tu ganancia.",
      "Percentage charged by the platform where you sell or get paid: marketplaces, PayPal, card readers, etc. The price is raised just enough so the fee doesn't eat your profit."],
    calcRush: ["Recargo por urgencia", "Rush surcharge",
      "Un porcentaje extra cuando el cliente necesita el pedido antes de lo normal y te toca mover otros trabajos o imprimir de noche.",
      "An extra percentage when the customer needs the order sooner than usual and you have to reshuffle other jobs or print overnight."],
    prtMaint: ["Mantenimiento por hora", "Maintenance per hour",
      "Repuestos que se gastan con el uso, divididos por las horas que duran. FDM: boquillas, lámina PEI, correas, ventiladores. Resina: FEP y pantalla LCD. Ejemplo: una pantalla de 300.000 que dura 2.000 h = 150 por hora.",
      "Parts that wear out with use, divided by the hours they last. FDM: nozzles, PEI sheet, belts, fans. Resin: FEP and LCD screen. Example: a 300 screen lasting 2,000 h = 0.15 per hour."],
    cfgMinOrder: ["Precio mínimo por pedido", "Minimum order price",
      "Ningún pedido sale por menos de este valor, aunque la pieza sea muy pequeña. Así cubres tu tiempo de atender, preparar y entregar. Pon 0 para no usarlo.",
      "No order is priced below this amount, however small the part. It covers your time to handle, prepare and deliver. Enter 0 to turn it off."],
    cfgCommission: ["Comisión habitual", "Usual fee",
      "La comisión que pagas casi siempre. Se pone sola en cada cotización nueva y la puedes cambiar en la calculadora pedido por pedido.",
      "The fee you usually pay. It's filled in on every new quote and you can change it per order in the calculator."],
    cfgDepositPct: ["Abono para iniciar", "Deposit to start",
      "Porcentaje que pides por adelantado. Aparece con su valor en la cotización, en el PDF y en el mensaje de WhatsApp. Pon 0 si no pides abono.",
      "Percentage you ask up front. It shows with its amount on the quote, the PDF and the WhatsApp message. Enter 0 if you don't ask for a deposit."],
    cfgVolMinQty: ["Descuento por cantidad", "Quantity discount",
      "Desde cuántas unidades se aplica solo el descuento por cantidad. Ejemplo: desde 10 unidades, 10% de descuento. Pon 0 para no usarlo.",
      "From how many units the quantity discount applies automatically. Example: from 10 units, 10% off. Enter 0 to turn it off."],
    cfgDryerWatts: ["Potencia del secador", "Dryer power",
      "Watts de tu secador de filamento (la mayoría gasta entre 40 y 60 W). Se usa cuando pones horas de secado en la calculadora.",
      "Watts of your filament dryer (most use 40–60 W). Used when you enter drying hours in the calculator."],
    calcFailRate: ["% de fallos / merma", "Failure / waste %",
      "Suma un porcentaje al costo del material y la máquina para cubrir impresiones que fallan, pruebas y desperdicio. Si 1 de cada 10 piezas falla, usa 10%. Para empezar, 5–10% en filamento y 10–15% en resina.",
      "Adds a percentage to material and machine cost to cover failed prints, tests and waste. If 1 in 10 parts fails, use 10%. Start with 5–10% for filament and 10–15% for resin."],
    calcWeightPurge: ["Purga / torre de limpieza", "Purge / wipe tower",
      "Gramos que se botan al cambiar de color (torre de purga, \"poop\" de AMS/MMU). El laminador los muestra aparte del peso de la pieza. Se cobran y se descuentan del Color 1. Si imprimes en un solo color, déjalo en 0.",
      "Grams wasted when switching colors (wipe tower, AMS/MMU purge). Your slicer shows it separately from the part weight. It's charged and deducted from Color 1. For single-color prints, leave 0."],
    calcResinPrintMl: ["ml por pieza", "ml per part",
      "Mililitros de resina de UNA pieza incluyendo soportes y base (raft). Lo muestra el laminador (Chitubox, Lychee). Si el laminador da gramos, ml ≈ g ÷ 1,1.",
      "Resin ml for ONE part including supports and raft. Your slicer (Chitubox, Lychee) shows it. If it shows grams, ml ≈ g ÷ 1.1."],
    calcResinPerPlate: ["Piezas por placa", "Parts per plate",
      "Cuántas piezas salen en una misma impresión. El IPA, los consumibles, el curado y la luz por placa se reparten entre ellas: más piezas por placa = cada una sale más barata.",
      "How many parts come out of one print. IPA, consumables, curing and power per plate are split among them: more parts per plate = cheaper per part."],
    calcResinIpaMl: ["Alcohol IPA por placa", "IPA per plate",
      "Alcohol que se gasta o se ensucia lavando una placa. Si cambias 1 litro de IPA cada 10 placas, pon 100 ml.",
      "Alcohol used or dirtied washing one plate. If you replace 1 liter every 10 plates, enter 100 ml."],
    calcResinPlateSupplies: ["Consumibles por placa", "Consumables per plate",
      "Guantes, toallas de papel, filtros y el desgaste del FEP y la pantalla, repartidos por placa. Ejemplo: un FEP de 40.000 que dura 40 placas = 1.000 por placa.",
      "Gloves, paper towels, filters and FEP/screen wear, split per plate. Example: a 40 FEP lasting 40 plates = 1 per plate."],
    calcResinCureMin: ["Curado UV por placa", "UV curing per plate",
      "Minutos que la estación de lavado/curado trabaja por placa. Se usa para calcular la luz que consume.",
      "Minutes the wash/cure station runs per plate. Used to compute its power use."],
    calcPostMinutes: ["Post-proceso", "Post-processing",
      "Tu tiempo de trabajo manual por unidad: quitar soportes, lijar, pintar, empacar. Se cobra con la tarifa por hora de Configuración.",
      "Your manual work time per unit: removing supports, sanding, painting, packing. Charged at the hourly rate in Settings."],
    calcDesignHours: ["Diseño / modelado", "Design / modeling",
      "Horas que dedicas a modelar o ajustar el archivo. Se cobra una sola vez por pedido, no por unidad.",
      "Hours spent modeling or fixing the file. Charged once per order, not per unit."],
    calcProfitMargin: ["Margen de ganancia", "Markup",
      "Porcentaje que se suma sobre el costo total. 100% = vendes al doble de lo que te cuesta. Ojo: no es lo mismo que el margen sobre el precio de venta (100% sobre costo = 50% del precio).",
      "Percentage added on top of total cost. 100% = you sell at twice your cost. Note: it's not the same as margin on price (100% markup = 50% of price)."],
    calcDiscount: ["Descuento", "Discount", "Se resta del precio con ganancia, antes del IVA. Úsalo para clientes frecuentes o pedidos grandes y mira que el precio no quede por debajo del costo.", "Subtracted from the price with profit, before tax. Use it for repeat customers or large orders, and check the price doesn't drop below cost."],
    calcTax: ["IVA / impuesto", "VAT / tax", "Se suma al final, sobre el precio con descuento. Si no cobras IVA (por ejemplo, no eres responsable de IVA), déjalo en 0.", "Added at the end, on the discounted price. If you don't charge tax, leave 0."],
    calcExtraManual: ["Costo manual adicional", "Additional manual cost", "Cualquier gasto extra por unidad que no esté en el inventario: tornillos sueltos, envío, pintura comprada para este pedido.", "Any extra per-unit cost not in inventory: loose screws, shipping, paint bought for this order."],
    calcResinClientExtra: ["Plus estético / riesgo", "Aesthetic / risk premium", "Un valor extra por unidad por el acabado brillante o por el riesgo de dañar la pieza al aplicar la resina.", "An extra per-unit amount for the glossy finish or the risk of damaging the part while coating."],
    prtLifespan: ["Vida útil", "Lifespan", "Horas que esperas que la impresora trabaje antes de reemplazarla o repararla a fondo. El costo de la máquina se divide entre estas horas para cobrar el desgaste. FDM: 3.000–6.000 h. Resina: pantalla LCD 1.000–2.000 h.", "Hours you expect the printer to run before replacing or overhauling it. Machine cost is divided by these hours to charge for wear. FDM: 3,000–6,000 h. Resin: LCD screen 1,000–2,000 h."],
    prtWatts: ["Consumo promedio", "Average power", "Watts que gasta en promedio mientras imprime (no el máximo de la fuente). Con la cama caliente una FDM suele estar entre 100 y 250 W; una de resina entre 30 y 70 W. Un medidor de enchufe te da el dato real.", "Average watts while printing (not the PSU maximum). With a heated bed an FDM usually draws 100–250 W; a resin printer 30–70 W. A plug-in meter gives the real number."],
    prtCost: ["Costo de la máquina", "Machine cost", "Lo que pagaste por la impresora más sus repuestos importantes. Se recupera poco a poco en cada pedido según las horas de impresión.", "What you paid for the printer plus major spare parts. It's recovered little by little in each order based on print hours."],
    cfgKwhCost: ["Costo de la luz", "Power cost", "Valor de 1 kWh en tu recibo de energía (total a pagar ÷ kWh consumidos).", "Price of 1 kWh on your power bill (total ÷ kWh used)."],
    cfgLowSpoolGrams: ["Alerta de bobina baja", "Low spool alert", "Cuando a un material le queden estos gramos o menos, el inventario te avisa para que compres a tiempo.", "When a material has this many grams or fewer left, inventory warns you to restock."],
    cfgDesignRate: ["Tarifa de diseño", "Design rate", "Lo que cobras por cada hora de modelado 3D.", "What you charge per hour of 3D modeling."],
    cfgLaborRate: ["Tarifa de post-proceso", "Post-processing rate", "Lo que vale una hora de tu trabajo manual (lijar, pintar, quitar soportes).", "What one hour of your manual work is worth (sanding, painting, removing supports)."]
  };

  function installHelpIcons() {
    Object.keys(HELP).forEach((id) => {
      const input = document.getElementById(id);
      if (!input) return;
      const box = input.parentElement;
      const label = box && box.querySelector("label");
      if (!label || label.querySelector(".tdx-help")) return;
      const b = document.createElement("button");
      b.type = "button"; b.className = "tdx-help"; b.textContent = "?";
      b.setAttribute("data-no-translate", ""); b.setAttribute("aria-label", t("Ayuda", "Help"));
      b.onclick = (e) => { e.preventDefault(); e.stopPropagation(); showHelp(id); };
      label.appendChild(b);
    });
  }
  function showHelp(id) {
    const h = HELP[id]; if (!h) return;
    const el = modal("tdxHelp", `<div class="tdx-dialog"><div class="tdx-dialog-icon">💡</div><h3>${t(h[0], h[1])}</h3><div class="tdx-dialog-body"><p>${t(h[2], h[3])}</p></div>
      <div class="tdx-acc-actions" style="justify-content:flex-end"><button type="button" class="btn btn-primary btn-sm" id="tdxHelpOk">${t("Entendido", "Got it")}</button></div></div>`);
    el.querySelector(".tdx-modal-card").classList.add("tdx-narrow");
    el.querySelector("#tdxHelpOk").onclick = () => closeModal("tdxHelp");
  }

  // 5 · Recorrido de bienvenida en 4 pasos.
  const TOUR = [
    { tab: "calculadora", icon: "🧮", es: ["Cotizador", "Elige FDM o resina, la impresora, el material y los gramos o ml que te da el laminador. El precio se calcula solo y abajo puedes <b>guardarlo como pedido</b> o sacar el PDF."], en: ["Quote calculator", "Pick FDM or resin, the printer, the material and the grams or ml from your slicer. The price is calculated instantly and you can <b>save it as an order</b> or export a PDF."] },
    { tab: "inventario", icon: "📦", es: ["Inventario", "Registra tus bobinas, resinas e insumos (argollas, pintura, empaques). Al descontar un pedido se restan solos y te avisa cuando algo se está acabando."], en: ["Inventory", "Register your spools, resins and supplies (rings, paint, packaging). Deducting an order subtracts them automatically and warns you when something runs low."] },
    { tab: "pedidos", icon: "📋", es: ["Pedidos", "Aquí quedan tus cotizaciones y pedidos. Cambia el estado (en impresión, listo, entregado), edítalos o descuenta el material."], en: ["Orders", "Your quotes and orders live here. Change the status (printing, ready, delivered), edit them or deduct material."] },
    { tab: "resumen", icon: "📊", es: ["Resumen", "Ventas, costos y ganancia del mes de un vistazo. En Configuración pon tu costo de luz y tus tarifas para que todo sea exacto."], en: ["Summary", "Sales, costs and profit for the month at a glance. In Settings, enter your power cost and rates so everything is accurate."] }
  ];
  function startTour(i = 0) {
    const s = TOUR[i]; if (!s) return;
    try { if (typeof switchTab === "function") switchTab(s.tab); } catch (e) {}
    const [title, body] = lang() === "en" ? s.en : s.es;
    const last = i === TOUR.length - 1;
    const el = modal("tdxTour", `<div class="tdx-dialog tdx-tour">
      <div class="tdx-tour-steps">${TOUR.map((_, k) => `<span class="${k === i ? "on" : ""}"></span>`).join("")}</div>
      <div class="tdx-dialog-icon">${s.icon}</div><h3>${i + 1}/${TOUR.length} · ${title}</h3>
      <div class="tdx-dialog-body"><p>${body}</p></div>
      <div class="tdx-acc-actions" style="justify-content:space-between">
        <button type="button" class="btn btn-outline btn-sm" id="tdxTourSkip">${last ? t("Cerrar", "Close") : t("Saltar", "Skip")}</button>
        <span>${i > 0 ? `<button type="button" class="btn btn-outline btn-sm" id="tdxTourBack">← ${t("Atrás", "Back")}</button> ` : ""}<button type="button" class="btn btn-primary btn-sm" id="tdxTourNext">${last ? t("¡Empezar a cotizar!", "Start quoting!") : t("Siguiente", "Next") + " →"}</button></span>
      </div></div>`);
    el.classList.add("tdx-tour-wrap");
    if (!appData.settings.tourDone) { appData.settings.tourDone = true; save(appData); }
    el.querySelector(".tdx-modal-card").classList.add("tdx-narrow");
    const finish = (goCalc) => {
      closeModal("tdxTour");
      if (goCalc) try { switchTab("calculadora"); } catch (e) {}
    };
    el.querySelector("#tdxTourSkip").onclick = () => finish(false);
    el.querySelector("#tdxTourNext").onclick = () => last ? finish(true) : startTour(i + 1);
    const back = el.querySelector("#tdxTourBack"); if (back) back.onclick = () => startTour(i - 1);
  }

  window.TridexCloud = { startCheckout, openPortal, save, allow, modal, closeModal, confirmDialog, startTour, showHelp, showExampleValues, exampleValues, onCurrencyChange, openAccount, openUpgrade, logout, limits, effectivePlan, refreshAccountUI, _state: state };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
