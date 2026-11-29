// Supabase Edge Function "billing": abre el pago de Polar o el portal del cliente.
// La llama la app con la sesión del usuario; la función valida esa sesión (Verify JWT: DESACTIVADO).
//
// Secrets (Supabase > Edge Functions > Secrets), los mismos que usa polar-webhook:
//   POLAR_ACCESS_TOKEN    -> token de Polar (Settings > Developers > New token). Lo pegas tú.
//   POLAR_SERVER          -> "sandbox" para pruebas, "production" para cobrar de verdad
//   POLAR_PRO_MONTHLY, POLAR_PRO_YEARLY, POLAR_TALLER_MONTHLY, POLAR_TALLER_YEARLY -> ids de producto
//   APP_URL               -> https://printledger-gilt.vercel.app (o tu dominio)
import { createClient } from "npm:@supabase/supabase-js@2";

// Acepta el nombre del secret en mayúsculas o minúsculas.
const env = (n: string) => (Deno.env.get(n) || Deno.env.get(n.toLowerCase()) || "").trim();

const API = Deno.env.get("POLAR_SERVER") === "production" ? "https://api.polar.sh" : "https://sandbox-api.polar.sh";
const APP_URL = (Deno.env.get("APP_URL") || "https://printledger-gilt.vercel.app").replace(/\/$/, "");
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

const PRODUCTS: Record<string, string | undefined> = {
  pro_monthly: Deno.env.get("POLAR_PRO_MONTHLY"),
  pro_yearly: Deno.env.get("POLAR_PRO_YEARLY"),
  taller_monthly: Deno.env.get("POLAR_TALLER_MONTHLY"),
  taller_yearly: Deno.env.get("POLAR_TALLER_YEARLY"),
};

async function polar(path: string, body: unknown) {
  const res = await fetch(API + path, {
    method: "POST",
    headers: { Authorization: `Bearer ${env("POLAR_ACCESS_TOKEN")}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Polar ${res.status}: ${JSON.stringify(data).slice(0, 300)}`);
  return data;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  if (!env("POLAR_ACCESS_TOKEN")) return json({ error: "not_configured" }, 503);

  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const jwt = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  const { data: { user } } = await supabase.auth.getUser(jwt);
  if (!user) return json({ error: "unauthorized" }, 401);

  const { action, plan, period, lang } = await req.json().catch(() => ({}));
  try {
    if (action === "checkout") {
      const key = `${plan}_${period === "yearly" ? "yearly" : "monthly"}`;
      const product = PRODUCTS[key];
      if (!product) return json({ error: "unknown_plan" }, 400);
      const c = await polar("/v1/checkouts/", {
        products: [product],
        external_customer_id: user.id,
        customer_email: user.email,
        success_url: `${APP_URL}/app.html?paid=1`,
        return_url: `${APP_URL}/app.html`,
        allow_trial: false,
        locale: lang === "en" ? "en" : "es",
        metadata: { user_id: user.id, plan: key },
      });
      return json({ url: c.url });
    }
    if (action === "portal") {
      const s = await polar("/v1/customer-sessions/", { external_customer_id: user.id, return_url: `${APP_URL}/app.html` });
      return json({ url: s.customer_portal_url });
    }
    return json({ error: "unknown_action" }, 400);
  } catch (e) {
    console.error(e);
    return json({ error: "polar_error", detail: String((e as Error).message || e) }, 502);
  }
});
