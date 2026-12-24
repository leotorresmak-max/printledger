/* =====================================================================
   PrintLedger · descarga de la cotización como archivo PDF
   Dibuja en PDF (texto real, no una foto) el mismo documento que arma
   buildPrintQuote() en app-core.js, ya traducido. jsPDF se carga solo la
   primera vez que alguien descarga.
   ===================================================================== */
(function () {
  "use strict";
  const JSPDF_SRC = "vendor/jspdf-4.2.1.umd.min.js";
  let loading = null;

  function loadJsPdf() {
    if (window.jspdf) return Promise.resolve();
    if (!loading) {
      loading = new Promise((resolve, reject) => {
        const s = document.createElement("script");
        s.src = JSPDF_SRC;
        s.onload = resolve;
        s.onerror = () => { loading = null; s.remove(); reject(new Error("No se pudo cargar jsPDF")); };
        document.head.appendChild(s);
      });
    }
    return loading;
  }

  // Las fuentes estándar del PDF solo tienen letras latinas (Windows-1252): se quitan
  // emojis y símbolos como ₡ o ₲ (el código de la moneda ya va al final del precio).
  const CP1252_EXTRA = "€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ";
  const inFont = (ch) => { const c = ch.codePointAt(0); return ch === "\n" || (c >= 32 && c < 127) || (c > 160 && c < 256) || CP1252_EXTRA.includes(ch); };
  function clean(s) {
    return Array.from(String(s || "").normalize("NFC").replace(/[\u00a0\u2000-\u200a\u202f\t]/g, " "))
      .map((ch) => inFont(ch) ? ch : Array.from(ch.normalize("NFD")).filter(inFont).join(""))
      .join("").replace(/ {2,}/g, " ").trim();
  }
  const text = (el) => clean(el ? el.textContent : "");
  function multiline(el) {
    if (!el) return "";
    const copy = el.cloneNode(true);
    copy.querySelectorAll("br").forEach((br) => br.replaceWith("\n"));
    return clean(copy.textContent);
  }

  // Cualquier formato de logo (PNG, JPG, WebP, SVG) pasa a PNG de tamaño moderado.
  function readLogo(src) {
    return new Promise((resolve) => {
      if (!src) return resolve(null);
      const img = new Image();
      img.onload = () => {
        try {
          const w = img.naturalWidth || 300, h = img.naturalHeight || 300;
          const k = Math.min(1, 500 / Math.max(w, h));
          const c = document.createElement("canvas");
          c.width = Math.max(1, Math.round(w * k));
          c.height = Math.max(1, Math.round(h * k));
          c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
          resolve({ data: c.toDataURL("image/png"), ratio: c.width / c.height });
        } catch (e) { resolve(null); }
      };
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  async function build(root) {
    const $ = (sel) => root.querySelector(sel);
    const $$ = (sel) => Array.from(root.querySelectorAll(sel));
    const logoEl = $(".pq-brand img");
    const [logo] = await Promise.all([readLogo(logoEl && logoEl.getAttribute("src")), loadJsPdf()]);

    const doc = new window.jspdf.jsPDF({ unit: "mm", format: "letter", compress: true });
    const W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight();
    const M = 16, R = W - M, BOTTOM = H - M;
    const LINE = 0.3528 * 1.35; // alto de línea en mm por punto de letra
    let y = M;

    const style = (size, color, bold) => { doc.setFont("helvetica", bold ? "bold" : "normal"); doc.setFontSize(size); doc.setTextColor(color); };
    const wrap = (s, width) => doc.splitTextToSize(s, width);
    const room = (h) => { if (y + h > BOTTOM) { doc.addPage(); y = M; } };
    // Escribe líneas una por una, saltando de página si hace falta.
    const paragraph = (s, x, width, size, color, bold) => {
      if (!s) return;
      style(size, color, bold);
      wrap(s, width).forEach((l) => { room(size * LINE); style(size, color, bold); doc.text(l, x, y, { baseline: "top" }); y += size * LINE; });
    };

    // ---- Encabezado ----
    const top = y;
    const metaW = 62;
    let bx = M;
    if (logo) {
      const w = logo.ratio >= 1 ? 20 : 20 * logo.ratio, h = logo.ratio >= 1 ? 20 / logo.ratio : 20;
      doc.addImage(logo.data, "PNG", M + (20 - w) / 2, top + (20 - h) / 2, w, h);
      bx = M + 25;
    }
    const brandW = R - metaW - 4 - bx;
    paragraph(text($(".pq-brand h1")), bx, brandW, 16, "#1b1b1b", true);
    y += 1;
    paragraph(text($(".pq-brand p")), bx, brandW, 8.5, "#555555");
    let my = top;
    style(15, "#8a6d3b", true);
    doc.text(text($(".pq-meta h2")), R, my, { align: "right", baseline: "top" });
    my += 8;
    $$(".pq-meta > div").forEach((d) => {
      style(9, "#333333");
      doc.text(text(d), R, my, { align: "right", baseline: "top" });
      my += 4.8;
    });
    y = Math.max(y, my, logo ? top + 20 : 0) + 3;
    doc.setDrawColor("#b89a68"); doc.setLineWidth(0.8); doc.line(M, y, R, y);
    y += 6;

    // ---- Cliente ----
    const box = $(".pq-client");
    if (box) {
      const name = text(box.querySelector("strong")), label = text(box.querySelector("small"));
      const rest = clean(Array.from(box.childNodes).filter((n) => n.nodeType === 3).map((n) => n.textContent).join(" "));
      style(12, "#1b1b1b", true); const nameLines = wrap(name, R - M - 8);
      style(9, "#333333"); const restLines = rest ? wrap(rest, R - M - 8) : [];
      const h = 3.5 + 4.5 + nameLines.length * 12 * LINE + restLines.length * 9 * LINE + 2.5;
      room(h);
      doc.setFillColor("#f7f3ec"); doc.roundedRect(M, y, R - M, h, 2, 2, "F");
      const end = y + h;
      y += 3.5;
      style(7.5, "#8a6d3b", true); doc.text(label, M + 4, y, { baseline: "top" }); y += 4.5;
      style(12, "#1b1b1b", true); nameLines.forEach((l) => { doc.text(l, M + 4, y, { baseline: "top" }); y += 12 * LINE; });
      style(9, "#333333"); restLines.forEach((l) => { doc.text(l, M + 4, y, { baseline: "top" }); y += 9 * LINE; });
      y = end + 6;
    }

    // ---- Tabla (una fila por modelo) ----
    const heads = $$("thead th").map((h) => text(h).toUpperCase());
    const rows = $$("tbody tr").map((tr) => {
      const cells = Array.from(tr.querySelectorAll("td"));
      const d = cells[0];
      return {
        title: text(d && d.querySelector("strong")),
        items: d ? Array.from(d.querySelectorAll("li")).map(text) : [],
        values: cells.slice(1).map(text)
      };
    });
    // Las columnas de números toman el ancho que necesitan; la descripción usa el resto.
    const widths = heads.slice(1).map((h, i) => {
      style(9.5, "#1b1b1b"); const a = Math.max(0, ...rows.map((r) => doc.getTextWidth(r.values[i] || "")));
      style(8, "#ffffff", true); return Math.max(a, doc.getTextWidth(h)) + 6;
    });
    const rights = []; widths.reduceRight((x, w, i) => { rights[i] = x; return x - w; }, R);
    const descW = R - M - widths.reduce((a, b) => a + b, 0);
    const tableHead = () => {
      doc.setFillColor("#2a2f30"); doc.rect(M, y, R - M, 8, "F");
      style(8, "#ffffff", true);
      doc.text(heads[0] || "", M + 3, y + 4, { baseline: "middle" });
      widths.forEach((_, i) => doc.text(heads[i + 1], rights[i] - 3, y + 4, { align: "right", baseline: "middle" }));
      y += 11;
    };
    room(30);
    tableHead();
    rows.forEach((r) => {
      // Una fila que cabe en una página no se parte: pasa completa a la siguiente.
      style(10.5, "#1b1b1b", true);
      let need = wrap(r.title, descW - 6).length * 10.5 * LINE + 4;
      style(9, "#555555");
      r.items.forEach((li) => { need += wrap("• " + li, descW - 8).length * 9 * LINE; });
      if (y + Math.min(need, BOTTOM - M - 11) > BOTTOM) { doc.addPage(); y = M; tableHead(); }
      style(9.5, "#1b1b1b");
      r.values.forEach((v, i) => doc.text(v, rights[i] - 3, y, { align: "right", baseline: "top" }));
      paragraph(r.title, M + 3, descW - 6, 10.5, "#1b1b1b", true);
      y += 1;
      r.items.forEach((li) => paragraph("• " + li, M + 5, descW - 8, 9, "#555555"));
      y += 2;
      doc.setDrawColor("#e5e0d6"); doc.setLineWidth(0.3); doc.line(M, y, R, y);
      y += 3;
    });
    y += 1;

    // ---- Totales ----
    const TW = 84, tx = R - TW;
    $$(".pq-totals > div").forEach((d) => {
      if (d.classList.contains("pq-note")) { paragraph(text(d), tx, TW, 8.5, "#666666"); y += 1; return; }
      const grand = d.classList.contains("pq-grand"), size = grand ? 13 : 9.5;
      const [a, b] = Array.from(d.querySelectorAll("span")).map(text);
      room(size * LINE + 4);
      if (grand) { doc.setDrawColor("#1b1b1b"); doc.setLineWidth(0.5); doc.line(tx, y, R, y); y += 2.5; }
      style(size, "#1b1b1b", grand);
      doc.text(a || "", tx, y, { baseline: "top" });
      doc.text(b || "", R, y, { align: "right", baseline: "top" });
      y += size * LINE + 1.5;
    });
    y += 7;

    // ---- Condiciones y despedida ----
    room(16);
    doc.setDrawColor("#e5e0d6"); doc.setLineWidth(0.3); doc.line(M, y, R, y);
    y += 4;
    paragraph(text($(".pq-terms strong")), M, R - M, 10, "#1b1b1b", true);
    y += 1;
    $$(".pq-terms p").forEach((p) => { paragraph(multiline(p), M, R - M, 9, "#444444"); y += 1.5; });
    y += 5;
    room(6);
    style(8.5, "#8a6d3b");
    doc.text(text($(".pq-foot")), W / 2, y, { align: "center", baseline: "top" });
    return doc;
  }

  function fileName(parts) {
    return parts.map((p) => String(p || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9-]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 40)).filter(Boolean).join("_") + ".pdf";
  }

  async function download(root, nameParts) {
    const doc = await build(root);
    const name = fileName(nameParts);
    doc.setProperties({ title: name.replace(/\.pdf$/, ""), creator: "PrintLedger" });
    await doc.save(name, { returnPromise: true });
    return name;
  }

  window.QuotePdf = { download };
})();
