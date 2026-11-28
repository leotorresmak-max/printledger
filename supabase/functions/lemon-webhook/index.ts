// Supabase Edge Function: recibe los avisos de pago de Lemon Squeezy
// y actualiza el plan del usuario. Despliegue: ver GUIA.md, paso 5.
//
// Variables (Supabase > Edge Functions > Secrets):
//   LEMON_SIGNING_SECRET   -> el "Signing secret" que pones al crear el webhook en Lemon Squeezy
//   LEMON_VARIANTS_PRO     -> ids de variante del plan Pro, separados por coma (mensual,anual)
//   LEMON_VARIANTS_TALLER  -> ids de variante del plan Taller, separados por coma
//   (SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY ya existen por defecto)
import { createClient } from "npm:@supabase/supabase-js@2";

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
);

const list = (name: string) =>
  (Deno.env.get(name) || "").split(",").map((s) => s.trim()).filter(Boolean);

async function validSignature(raw: string, signature: string | null) {
  const secret = Deno.env.get("LEMON_SIGNING_SECRET");
  if (!secret || !signature) return false;
  const key = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" }, false, ["sign"],
  );
  const mac = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(raw));
  const hex = Array.from(new Uint8Array(mac)).map((b) => b.toString(16).padStart(2, "0")).join("");
  if (hex.length !== signature.length) return false;
  let diff = 0;
  for (let i = 0; i < hex.length; i++) diff |= hex.charCodeAt(i) ^ signature.charCodeAt(i);
  return diff === 0;
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const raw = await req.text();
  if (!(await validSignature(raw, req.headers.get("X-Signature")))) {
    return new Response("Invalid signature", { status: 401 });
  }

  const body = JSON.parse(raw);
  const event: string = body?.meta?.event_name || "";
  if (!event.startsWith("subscription_")) return new Response("ignored", { status: 200 });

  const a = body?.data?.attributes || {};
  const variant = String(a.variant_id || "");
  const plan = list("LEMON_VARIANTS_TALLER").includes(variant)
    ? "taller"
    : list("LEMON_VARIANTS_PRO").includes(variant) ? "pro" : null;

  // Usuario: primero el id que mandamos en el checkout; si no, por correo.
  let userId: string | null = body?.meta?.custom_data?.user_id || null;
  if (!userId && a.user_email) {
    const { data } = await supabase.from("profiles").select("id")
      .ilike("email", a.user_email).maybeSingle();
    userId = data?.id || null;
  }
  if (!userId) return new Response("user not found", { status: 200 });

  const update: Record<string, unknown> = {
    sub_status: a.status || null,
    sub_id: String(body?.data?.id || ""),
    customer_id: String(a.customer_id || ""),
    renews_at: a.renews_at || null,
    ends_at: a.ends_at || null,
    portal_url: a.urls?.customer_portal || null,
    updated_at: new Date().toISOString(),
  };
  if (plan) update.plan = plan;
  if (event === "subscription_expired") update.plan = "free";

  const { error } = await supabase.from("profiles").update(update).eq("id", userId);
  if (error) {
    console.error(error);
    return new Response("db error", { status: 500 });
  }
  return new Response("ok", { status: 200 });
});
