import re, sys
SRC = "/mnt/project-files/gestor/gestor_negocio_3d_v15.html"
import os
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public") + "/"
src = open(SRC, encoding="utf-8").read()

def rep(s, old, new, count=None, must=True):
    n = s.count(old)
    if must and n == 0:
        sys.exit("NOT FOUND: " + old[:80])
    if count is not None and n != count:
        sys.exit(f"COUNT {n}!={count}: " + old[:80])
    return s.replace(old, new)

# ---- split HTML / script ----
start = src.index("<script>\n    const defaultData")
end = src.rindex("</script>")
html_part, core, tail = src[:start], src[start+len("<script>"):end], src[end+len("</script>"):]

# ---- Global text changes (both parts so i18n keys stay in sync) ----
def generic(s):
    s = s.replace("Vóxel &amp; Capa 3D Studio", "Mi Taller 3D").replace("Vóxel & Capa 3D Studio", "Mi Taller 3D")
    s = s.replace("($ COP por kWh)", "(por kWh)").replace("($ COP/hora)", "(por hora)").replace("($ COP/und)", "(por und)")
    s = s.replace("($ COP)", "").replace(" ($ COP", " (").replace("$ COP", "$")
    s = s.replace(", COP)", ")").replace(" (COP)", "").replace("(COP per kWh)", "(per kWh)").replace("(COP/hour)", "(per hour)").replace("(COP/unit)", "(per unit)")
    s = s.replace("Tus datos se guardan en este navegador. Descarga una copia cada semana con “Guardar Copia”.", "Tus datos se guardan en la nube con tu cuenta. Puedes descargar una copia cuando quieras con “Guardar Copia”.")
    s = s.replace("Your data is stored in this browser. Download a backup every week with “Backup data”.", "Your data is saved in the cloud with your account. Download a copy anytime with “Backup data”.")
    return s
html_part = generic(html_part)

# ---- CORE ----
# 1) remove embedded real customer backup
core = re.sub(r"const embeddedBackupData = \{.*?\};\n", "const embeddedBackupData = { orders: [] };\n", core, count=1, flags=re.S)
# 2) cloud data loading
i = core.index("    function loadStoredData() {")
j = core.index("    let appData = loadStoredData();")
core = core[:i] + """    function loadStoredData() {
        // Versión en la nube: los datos llegan desde Supabase (cloud.js) antes de cargar este archivo.
        return normalizeAppData(window.TRIDEX_INITIAL_DATA || defaultData);
    }

""" + core[j:]
# 3) every localStorage write -> cloud save
core = rep(core, 'localStorage.setItem("negocio3D_embeddedBackup_v11_loaded", "1");', "")
core = re.sub(r'localStorage\.setItem\("negocio3D_data_col", JSON\.stringify\(appData\)\);?', "TridexCloud.save(appData);", core)
core = core.replace("No se pudo guardar en localStorage:", "No se pudo guardar:")
assert "localStorage" not in core
# 4) default data generic, 1 printer
core = rep(core, """            { id: 1, name: "Anycubic + Módulo ACE Gen2 (Multicolor)", watts: 200, cost: 2400000, lifespanHours: 4000 },
            { id: 2, name: "Impresora FDM Estándar (Monocolor)", watts: 150, cost: 1300000, lifespanHours: 4000 }""",
"""            { id: 1, name: "Mi impresora FDM", watts: 150, cost: 2400000, lifespanHours: 4000 }""")
core = rep(core, 'currency: "$ ",\n', 'currency: "$ ",\n            currencyCode: "COP",\n', count=1)
# 5) multi-currency money format
core = rep(core, """        const moneyLocale = currentLanguage === "en" ? "en-US" : "es-CO";
        return (appData.settings.currency || "$ ") + Math.round(amount || 0).toLocaleString(moneyLocale) + " COP";""",
"""        const code = (appData.settings.currencyCode || "COP").toUpperCase();
        const zero = ["COP", "CLP", "PYG", "ARS", "CRC"].includes(code);
        const moneyLocale = currentLanguage === "en" ? "en-US" : (code === "COP" ? "es-CO" : "es-419");
        let txt;
        try {
            txt = new Intl.NumberFormat(moneyLocale, { style: "currency", currency: code, currencyDisplay: "narrowSymbol", minimumFractionDigits: zero ? 0 : 2, maximumFractionDigits: zero ? 0 : 2 }).format(zero ? Math.round(amount || 0) : (amount || 0));
        } catch (e) {
            txt = "$ " + Math.round(amount || 0).toLocaleString(moneyLocale);
        }
        return txt + " " + code;""")
# 6) settings: currency select
core = rep(core, 'setVal("cfgCurrency", s.currency);', 'setVal("cfgCurrency", s.currencyCode || "COP");')
core = rep(core, 's.currency = document.getElementById("cfgCurrency").value.trim() || "$ ";', 's.currencyCode = document.getElementById("cfgCurrency").value || "COP";')
# 7) access: cloud login = owner; PIN only if configured
core = rep(core, """        if (!appData.settings.ownerPinHash) setAccessGateMode("setup");
        else setAccessGateMode("login");""",
"""        // La cuenta en la nube ya está validada: sin PIN configurado se entra como propietario.
        if (!appData.settings.ownerPinHash || !TridexCloud.limits().employees) enterApp("owner");
        else setAccessGateMode("login");""")
core = rep(core, """    function lockApp() {
""", """    function lockApp() {
        if (!appData.settings.ownerPinHash || !TridexCloud.limits().employees) {
            if (TridexCloud.allow("employees")) showToast(currentLanguage === "en" ? "Set up the owner and employee PINs in Settings first." : "Primero crea los PIN de propietario y empleado en Configuración.");
            return;
        }
""")
# 8) plan gates
core = rep(core, """    function saveQuoteAsOrder() {
        calculateQuote();""", """    function saveQuoteAsOrder() {
        if (editingOrderId === null && !TridexCloud.allow("orders")) return;
        calculateQuote();""")
core = rep(core, """    function addManualOrder() {
        if (!requireOwner()) return;""", """    function addManualOrder() {
        if (!requireOwner()) return;
        if (!TridexCloud.allow("orders")) return;""")
core = rep(core, """    async function saveAccessCredentials() {
        if (!requireOwner()) return;""", """    async function saveAccessCredentials() {
        if (!requireOwner()) return;
        if (!TridexCloud.allow("employees")) return;""")
core = rep(core, """    function handleCompanyLogoUpload(event) {
        if (!requireOwner()) return;""", """    function handleCompanyLogoUpload(event) {
        if (!requireOwner()) return;
        if (!TridexCloud.allow("logo")) { if (event && event.target) event.target.value = ""; return; }""")
core = rep(core, """    function printQuoteDoc(q, meta) {
""", """    function printQuoteDoc(q, meta) {
        if (!TridexCloud.allow("pdf")) return;
""")
core = rep(core, """    function addPrinter() {
        if (!requireOwner()) return;""", """    function addPrinter() {
        if (!requireOwner()) return;
        if (!TridexCloud.allow("printers")) return;""")
# 9) run init even though DOMContentLoaded already fired (script loaded after login)
core = rep(core, '    window.addEventListener("DOMContentLoaded", () => {\n        setCoatingType',
           '    (function (run) { if (document.readyState === "loading") window.addEventListener("DOMContentLoaded", run); else run(); })(() => {\n        setCoatingType', count=1)

# 10) i18n gaps in the dashboard (dynamic text)
_L = 'currentLanguage === "en"'
core = rep(core, 'salesSub.textContent = `${cur.length} pedidos entregados este mes`;', 'salesSub.textContent = ' + _L + ' ? `${cur.length} orders delivered this month` : `${cur.length} pedidos entregados este mes`;')
core = rep(core, '`Margen ${Math.round((profit / sales) * 100)}% sobre ventas` : "Sin ventas entregadas este mes"', '(' + _L + ' ? `${Math.round((profit / sales) * 100)}% margin on sales` : `Margen ${Math.round((profit / sales) * 100)}% sobre ventas`) : (' + _L + ' ? "No delivered sales this month" : "Sin ventas entregadas este mes")')
core = rep(core, 'setText("dashActiveSub", `${printing} imprimiendo · ${active.filter(o => st(o) === "listo").length} listos para entregar`);', 'setText("dashActiveSub", ' + _L + ' ? `${printing} printing · ${active.filter(o => st(o) === "listo").length} ready for pickup` : `${printing} imprimiendo · ${active.filter(o => st(o) === "listo").length} listos para entregar`);')
core = rep(core, 'setText("dashPendingSub", `${formatMoney(sum(active.filter(o => st(o) === "cotizado"), "totalPrice"))} en cotizaciones sin confirmar`);', 'setText("dashPendingSub", `${formatMoney(sum(active.filter(o => st(o) === "cotizado"), "totalPrice"))} ` + (' + _L + ' ? "in unconfirmed quotes" : "en cotizaciones sin confirmar"));')

# 11) placeholders never become "null"; keep the original Spanish text from the HTML
core = rep(core, """            const current = el.getAttribute(attr);
            const state = el.__i18nAttrs[attr] || { original: current, last: undefined };
            if (state.last !== undefined && current !== state.last) state.original = current;
            let next = state.original;""", """            const current = el.getAttribute(attr);
            const state = el.__i18nAttrs[attr] || { original: current, last: undefined };
            if (state.last !== undefined && current !== state.last && current && current !== "null") state.original = current;
            if (attr === "placeholder" && el.dataset && el.dataset.phEs) state.original = el.dataset.phEs;
            if (!state.original || state.original === "null") state.original = (el.dataset && el.dataset.phEs) || "";
            let next = state.original;""")
core = rep(core, "    function translateElementAttributes(el) {", """    // Guarda los textos de ayuda originales (español) antes de cualquier traducción.
    document.querySelectorAll("[placeholder]").forEach(el => { const v = el.getAttribute("placeholder"); if (v && v !== "null" && !el.dataset.phEs) el.dataset.phEs = v; });

    function translateElementAttributes(el) {""")
# 12) currency change saves immediately
core = rep(core, """        s.currencyCode = document.getElementById("cfgCurrency").value || "COP";""", """        s.currencyCode = document.getElementById("cfgCurrency").value || "COP";
        // (la moneda también se guarda sola al cambiarla, ver onchange en cfgCurrency)""")
# 13) rounding that respects the currency (US$ 7.83 must not become US$ 100)
core = rep(core, "const finalPrice = Math.ceil((subtotal + taxAmount) / 100) * 100;", "const finalPrice = roundPrice(subtotal + taxAmount);")
core = rep(core, "    function formatMoney(amount) {", """    function moneyDecimals() { return ["COP", "CLP", "PYG", "ARS", "CRC"].includes((appData.settings.currencyCode || "COP").toUpperCase()) ? 0 : 2; }
    function roundMoney(v) { const f = Math.pow(10, moneyDecimals()); return Math.round((Number(v) || 0) * f) / f; }
    function roundPrice(v) {
        const code = (appData.settings.currencyCode || "COP").toUpperCase();
        const step = { COP: 100, PYG: 1000, CLP: 10, ARS: 10, CRC: 10 }[code] || 0.01;
        return roundMoney(Math.ceil((Number(v) || 0) / step - 1e-9) * step);
    }
    function formatMoney(amount) {""", count=1)
_qs = core.index("        currentQuote = {")
_qe = core.index("            calcParams: {", _qs)
core = core[:_qs] + core[_qs:_qe].replace("Math.round(", "roundMoney(").replace("gramsTotal: roundMoney(", "gramsTotal: Math.round(") + core[_qe:]
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import calc_extras
html_part, core = calc_extras.apply(html_part, core)
core = generic(core)
# rename brand in titles
core = core.replace('"3D Workshop Manager | Quotes, Orders & Inventory"', '"PrintLedger | Quotes, Orders & Inventory"').replace('"Gestor de Negocio 3D | Cotizaciones e Inventario"', '"PrintLedger | Cotizaciones e Inventario"')

# ---- HTML ----
currencies = ["COP","USD","MXN","ARS","CLP","PEN","BRL","VES","GTQ","CRC","DOP","UYU","BOB","PYG","HNL","NIO","PAB","EUR"]
html_part = rep(html_part, '<label>Símbolo / Moneda</label>\n                        <input type="text" id="cfgCurrency" value="$ ">',
    '<label>Moneda de tus precios</label>\n                        <select id="cfgCurrency" data-no-translate onchange="TridexCloud.onCurrencyChange(this)">' + "".join(f'<option value="{c}">{c}</option>' for c in currencies) + '</select>')
core = core.replace('"Símbolo / Moneda": "Symbol / currency"', '"Moneda de tus precios": "Currency for your prices"')
if '"Moneda de tus precios"' not in core:
    core = rep(core, '"Nombre de tu Empresa 3D":', '"Moneda de tus precios": "Currency for your prices", "Nombre de tu Empresa 3D":')
html_part = rep(html_part, '<html lang="es">', '<html lang="es" translate="no">')
html_part = rep(html_part, "<head>", '<head>\n    <meta name="google" content="notranslate">', count=1)
html_part = rep(html_part, "<title>Gestor de Negocio 3D · v15</title>", "<title>PrintLedger · Gestor de impresión 3D</title>")
# privacy note about local PIN is no longer accurate
html_part = re.sub(r'<div class="access-security-note">.*?</div>', '<div class="access-security-note">El modo empleado usa PIN en este dispositivo. Tus datos están protegidos por tu cuenta en la nube.</div>', html_part, count=1, flags=re.S)
html_part = rep(html_part, "</head>", '    <link rel="stylesheet" href="cloud.css?v=4">\n</head>', count=1)

# ---- Descargar la cotización como archivo PDF (public/quote-pdf.js) ----
core = rep(core, """    function printCurrentQuote() {
""", """    async function downloadQuoteDoc(q, meta) {
        if (!TridexCloud.allow("pdf")) return;
        const el = document.createElement("div");
        el.innerHTML = buildPrintQuote(q, meta || {});
        translateSubtree(el);
        const en = currentLanguage === "en";
        const number = ((el.querySelector(".pq-meta div") || {}).textContent || "").match(/COT-[\\d-]+/);
        showToast(en ? "Preparing the PDF…" : "Preparando el PDF…");
        try {
            await QuotePdf.download(el, [en ? "Quote" : "Cotizacion", q.client, number ? number[0] : ""]);
            showToast(en ? "⬇️ PDF downloaded" : "⬇️ PDF descargado");
        } catch (e) {
            console.error("quote-pdf", e);
            showToast(en ? "⚠️ The PDF could not be created. Check your connection and try again." : "⚠️ No se pudo crear el PDF. Revisa tu conexión e intenta de nuevo.");
        }
    }

    function downloadCurrentQuote() {
        calculateQuote();
        downloadQuoteDoc(currentQuote, { id: editingOrderId || Date.now(), date: localDateISO() });
    }

    function downloadOrderQuote(orderId) {
        const o = appData.orders.find(x => Number(x.id) === Number(orderId));
        if (o) downloadQuoteDoc(o, { id: o.id, date: o.date });
    }

    function printCurrentQuote() {
""", count=1)
core = rep(core, """<button type="button" class="btn btn-outline btn-sm" title="Imprimir o guardar la cotización en PDF" onclick="printOrderQuote(${Number(o.id)})">📄</button>""",
"""<button type="button" class="btn btn-outline btn-sm" title="Descargar la cotización en PDF" aria-label="Descargar la cotización en PDF" onclick="downloadOrderQuote(${Number(o.id)})">⬇️</button>
                    <button type="button" class="btn btn-outline btn-sm" title="Imprimir la cotización" aria-label="Imprimir la cotización" onclick="printOrderQuote(${Number(o.id)})">🖨️</button>""", count=1)
core = rep(core, '"📄 Cotización en PDF / Imprimir": "📄 Quote PDF / Print"',
    '"⬇️ Descargar cotización en PDF": "⬇️ Download quote as PDF", "🖨️ Imprimir cotización": "🖨️ Print quote", "Descargar la cotización en PDF": "Download the quote as PDF", "Imprimir la cotización": "Print the quote", "Saldo contra entrega": "Balance on delivery", "Gracias por tu confianza": "Thank you for your trust", "Esta cotización es válida por ": "This quote is valid for ", " días.": " days.", "Fecha:": "Date:", "N.º": "No.", "Impresión 3D en resina de alta definición": "High-definition resin 3D print", "Impresión 3D multicolor: ": "Multicolor 3D print: ", "Impresión 3D en ": "3D print in ", "Diseño / modelado 3D personalizado": "Custom 3D design / modeling"')
html_part = rep(html_part, """<button type="button" class="btn btn-outline" onclick="printCurrentQuote()">📄 Cotización en PDF / Imprimir</button>""",
"""<button type="button" class="btn btn-outline" onclick="downloadCurrentQuote()">⬇️ Descargar cotización en PDF</button>
                        <button type="button" class="btn btn-outline" onclick="printCurrentQuote()">🖨️ Imprimir cotización</button>""", count=1)

scripts = """<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
<script src="config.js?v=2"></script>
<script src="cloud.js?v=6"></script>
<script src="quote-pdf.js?v=1"></script>
"""
# hide app until cloud boot finishes (app-core shows it)
open(OUT + "app.html", "w", encoding="utf-8").write(html_part + scripts + tail.lstrip())
open(OUT + "app-core.js", "w", encoding="utf-8").write("/* PrintLedger · gestor (generado desde v15) */\n" + core)
print("ok", len(html_part), len(core))
