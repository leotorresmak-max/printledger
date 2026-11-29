// Supabase Edge Function "polar-webhook": recibe los avisos de Polar y actualiza el plan del usuario.
// Enforce JWT verification: DESACTIVADO (Polar no manda sesión de Supabase; la seguridad la da la firma).
//
// Secrets: POLAR_WEBHOOK_SECRET (el "Secret" del webhook en Polar, empieza por whsec_) y los ids de producto
// POLAR_PRO_MONTHLY, POLAR_PRO_YEARLY, POLAR_TALLER_MONTHLY, POLAR_TALLER_YEARLY.
import { createClient } from "npm:@supabase/supabase-js@2";

// Acepta el nombre del secret en mayúsculas o minúsculas.
const env = (n: string) => (Deno.env.get(n) || Deno.env.get(n.toLowerCase()) || "").trim();

const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const ids = (...names: string[]) => names.map((n) => Deno.env.get(n)).filter(Boolean) as string[];
const PRO = ids("POLAR_PRO_MONTHLY", "POLAR_PRO_YEARLY");
const TALLER = ids("POLAR_TALLER_MONTHLY", "POLAR_TALLER_YEARLY");

function b64(bytes: ArrayBuffer) { return btoa(String.fromCharCode(...new Uint8Array(bytes))); }
function unb64(s: string) { return Uint8Array.from(atob(s), (c) => c.charCodeAt(0)); }

// Standard Webhooks: firma = base64(HMAC-SHA256("id.timestamp.body")). Polar usa como clave el texto
// del secreto (secretos antiguos) o el secreto en base64 (secretos nuevos): se prueban ambas.
async function verify(raw: string, h: Headers) {
  const secret = env("POLAR_WEBHOOK_SECRET") || "";
  const id = h.get("webhook-id"), ts = h.get("webhook-timestamp"), sig = h.get("webhook-signature");
  if (!secret || !id || !ts || !sig) return false;
  if (Math.abs(Date.now() / 1000 - Number(ts)) > 300) return false;
  const keys: Uint8Array[] = [new TextEncoder().encode(secret)];
  try { keys.push(unb64(secret.replace(/^whsec_/, ""))); } catch (_) { /* no es base64 */ }
  const given = sig.split(" ").map((s) => s.split(",")[1]).filter(Boolean);
  for (const k of keys) {
    const key = await crypto.subtle.importKey("raw", k, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    const mac = b64(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${id}.${ts}.${raw}`)));
    if (given.includes(mac)) return true;
  }
  return false;
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const raw = await req.text();
  if (!(await verify(raw, req.headers))) return new Response("Invalid signature", { status: 403 });

  const body = JSON.parse(raw);
  const type: string = body?.type || "";
  if (!type.startsWith("subscription.")) return new Response("ignored", { status: 202 });

  const s = body.data || {};
  const userId: string | null = s.customer?.external_id || s.metadata?.user_id || null;
  if (!userId) return new Response("no user", { status: 200 });

  const productId = String(s.product_id || "");
  const plan = TALLER.includes(productId) ? "taller" : PRO.includes(productId) ? "pro" : null;

  // Estados de Polar -> estados que entiende effective_plan() en schema.sql
  let status: string | null = s.status || null;
  let endsAt: string | null = s.ends_at || null;
  if (status === "trialing") status = "on_trial";
  if (status === "active" && s.cancel_at_period_end) { status = "cancelled"; endsAt = s.ends_at || s.current_period_end; }
  if (status === "canceled") { status = "cancelled"; endsAt = s.ends_at || s.ended_at || new Date().toISOString(); }
  if (status === "unpaid" || status === "incomplete_expired") status = "expired";
  if (status === "incomplete") return new Response("incomplete", { status: 200 });

  const update: Record<string, unknown> = {
    sub_status: status,
    sub_id: String(s.id || ""),
    customer_id: String(s.customer_id || ""),
    renews_at: s.cancel_at_period_end ? null : (s.current_period_end || null),
    ends_at: endsAt,
    portal_url: null,
    updated_at: new Date().toISOString(),
  };
  if (plan) update.plan = plan;
  if (type === "subscription.revoked") { update.plan = "free"; update.sub_status = "expired"; }

  const { error } = await supabase.from("profiles").update(update).eq("id", userId);
  if (error) { console.error(error); return new Response("db error", { status: 500 }); }
  return new Response("ok", { status: 200 });
});
