// Enlace que va impreso en los códigos QR: /q/CODIGO (ver "rewrites" en vercel.json).
// Pregunta a Supabase a dónde lleva hoy ese código y redirige. Nunca se guarda en
// caché, para que activar, desactivar o cambiar el destino se note de inmediato.
// La clave es la misma "publishable key" pública de public/config.js.
const SUPABASE_URL = process.env.SUPABASE_URL || "https://vixstljxynxynjlqddfw.supabase.co";
const SUPABASE_KEY = process.env.SUPABASE_ANON_KEY || "sb_publishable_a6ZWeUO_coZW3_1emtcBzA_VJjcGJ1u";

const TEXTS = {
  inactive: {
    status: 200,
    es: ["Este código todavía no está activo", "Vuelve a intentarlo más tarde."],
    en: ["This code isn't active yet", "Please try again later."]
  },
  unknown: {
    status: 404,
    es: ["No encontramos este código", "Revisa que el enlace esté completo o escanéalo de nuevo."],
    en: ["We couldn't find this code", "Check that the link is complete or scan it again."]
  },
  error: {
    status: 503,
    es: ["No pudimos abrir el enlace", "Es un problema temporal. Intenta de nuevo en unos minutos."],
    en: ["We couldn't open the link", "This is a temporary problem. Try again in a few minutes."]
  }
};

function page(kind, lang, code) {
  const [title, body] = TEXTS[kind][lang];
  const setup = kind === "inactive"
    ? `<a href="/app.html?qr=${code}">${lang === "en" ? "Is this your code? Set it up" : "¿Es tu código? Configúralo"}</a>`
    : "";
  return `<!DOCTYPE html>
<html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex"><title>${title}</title>
<style>
body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#141a1b;color:#f1eee7;font-family:system-ui,-apple-system,"Segoe UI",sans-serif}
main{max-width:360px;padding:32px 24px;text-align:center}
h1{font-size:1.4rem;line-height:1.3;margin:0 0 10px}
p{color:#b9b5aa;line-height:1.5;margin:0 0 32px}
a{color:#d0b98f;font-size:.9rem}
</style></head><body><main><h1>${title}</h1><p>${body}</p>${setup}</main></body></html>`;
}

module.exports = async function handler(req, res) {
  const lang = /^en\b/i.test(req.headers["accept-language"] || "") ? "en" : "es";
  const code = String((req.query && req.query.code) || "").toLowerCase();
  const send = (kind) => {
    res.statusCode = TEXTS[kind].status;
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.end(req.method === "HEAD" ? undefined : page(kind, lang, code));
  };
  res.setHeader("Cache-Control", "no-store");
  if (!/^[a-z0-9]{4,16}$/.test(code)) return send("unknown");

  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/resolve_qr`, {
      method: "POST",
      headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ p_code: code, p_count: req.method === "GET" }),
      signal: AbortSignal.timeout(8000)
    });
    if (!r.ok) throw new Error(`resolve_qr ${r.status}`);
    const data = await r.json();
    if (data.status !== "ok") return send(data.status === "inactive" ? "inactive" : "unknown");
    const url = new URL(data.url);
    if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error("destino no permitido");
    res.statusCode = 302;
    res.setHeader("Location", url.href);
    res.end();
  } catch (e) {
    console.error("qr", code, e);
    send("error");
  }
};
