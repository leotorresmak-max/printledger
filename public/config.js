// ============================================================
//  CONFIGURACIÓN · llena estos datos (ver GUIA.md)
//  La "anon key" de Supabase es pública por diseño: la seguridad
//  la dan las reglas (RLS) del archivo supabase/schema.sql.
// ============================================================
window.TRIDEX_CONFIG = {
  appName: "PrintLedger",

  // Supabase > Project Settings > API
  supabaseUrl: "https://vixstljxynxynjlqddfw.supabase.co",
  supabaseAnonKey: "sb_publishable_a6ZWeUO_coZW3_1emtcBzA_VJjcGJ1u",

  // Pagos: "polar" usa las funciones billing + polar-webhook de Supabase (ver GUIA.md).
  // Mientras no esté activado, los botones de pago muestran "Pago aún no configurado".
  payments: "polar",

  // (Antiguo) enlaces de Lemon Squeezy; Lemon Squeezy dejó de aceptar tiendas nuevas en nov. 2026.
  checkout: {
    pro_monthly:    "https://TU-TIENDA.lemonsqueezy.com/buy/ID-PRO-MENSUAL",
    pro_yearly:     "https://TU-TIENDA.lemonsqueezy.com/buy/ID-PRO-ANUAL",
    taller_monthly: "https://TU-TIENDA.lemonsqueezy.com/buy/ID-TALLER-MENSUAL",
    taller_yearly:  "https://TU-TIENDA.lemonsqueezy.com/buy/ID-TALLER-ANUAL"
  },

  // Precios que se muestran (USD). Deben coincidir con Lemon Squeezy.
  prices: {
    pro:    { monthly: 7,  yearly: 70 },
    taller: { monthly: 15, yearly: 150 }
  },

  // Dirección que queda grabada en los códigos QR impresos. Si la cambias, los códigos
  // nuevos usan la nueva; los ya impresos necesitan que la anterior siga funcionando.
  qrBaseUrl: "https://printledger-gilt.vercel.app",

  supportEmail: "ltorres.globalnetwork@gmail.com",
  termsUrl: "terminos.html",
  privacyUrl: "privacidad.html"
};
