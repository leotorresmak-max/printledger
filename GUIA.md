# PrintLedger · Guía para publicar el gestor como app con suscripción

Esta carpeta convierte tu gestor v15 en una **app web con cuentas, datos en la nube y planes pagos**. El cliente nunca recibe el archivo: entra con su correo y contraseña mientras su plan esté activo.

## Qué hay en la carpeta

| Archivo | Para qué sirve |
|---|---|
| `public/index.html` | Página de ventas: funciones, precios y preguntas frecuentes (ES/EN) |
| `public/login.html` | Registro, inicio de sesión y recuperar contraseña |
| `public/app.html` + `app-core.js` | Tu gestor v15 (calculadora FDM/resina, inventario, pedidos, clientes, finanzas) |
| `public/cloud.js` + `cloud.css` | Conecta el gestor con la nube: login obligatorio, guardado automático, planes y pagos |
| `public/config.js` | **El único archivo que debes llenar** con tus datos |
| `public/terminos.html`, `privacidad.html` | Plantillas legales para completar |
| `supabase/schema.sql` | Base de datos, seguridad y límites de cada plan |
| `supabase/functions/lemon-webhook/index.ts` | Recibe los pagos y activa el plan del cliente |
| `vercel.json` | Configuración del hosting |

## Planes incluidos

| | Gratis | Pro (US$7/mes o US$70/año) | Taller (US$15/mes o US$150/año) |
|---|---|---|---|
| Calculadora FDM y resina, inventario, clientes | ✓ | ✓ | ✓ |
| Pedidos o cotizaciones guardadas | 15 al mes | Ilimitados | Ilimitados |
| Impresoras | 1 | 3 | Ilimitadas |
| PDF con tu logo | | ✓ | ✓ |
| Modo empleado con PIN | | | ✓ |

Cada cuenta nueva tiene **14 días de Pro gratis sin tarjeta**. Al terminar pasa a Gratis sin perder datos. Los límites de pedidos e impresoras se verifican **en el servidor**, así que no se pueden saltar modificando el navegador. Los precios se cambian en `config.js` y en Polar.

---

## Paso 1 · Supabase (cuentas y base de datos) — gratis para empezar

1. Crea una cuenta en https://supabase.com y un **New project** (región: *East US* sirve bien para Latinoamérica y EE. UU.).
2. Ve a **SQL Editor → New query**, pega todo `supabase/schema.sql` y pulsa **Run**.
3. Ve a **Authentication → URL Configuration**:
   - *Site URL*: `https://app.tudominio.com/app.html` (o la URL de Vercel del paso 4).
   - *Redirect URLs*: agrega `https://app.tudominio.com/**`.
4. **Authentication → Providers → Email**: deja activado "Confirm email".
5. (Recomendado) **Authentication → Emails → SMTP**: conecta un correo propio (por ejemplo Resend o Brevo). El correo de prueba de Supabase solo envía pocos mensajes por hora.
6. Copia de **Project Settings → API** el *Project URL* y la *anon public key*.

## Paso 2 · Llenar `public/config.js`

Pega ahí `supabaseUrl` y `supabaseAnonKey`. La anon key es pública por diseño: la seguridad la dan las reglas del `schema.sql` (cada usuario solo ve sus datos). **Nunca** pongas la *service_role key* en este archivo.

## Paso 3 · Polar (cobros en dólares, impuestos incluidos)

> Lemon Squeezy dejó de aceptar tiendas nuevas el 16 de noviembre de 2026 y deja de cobrar el 31 de marzo de 2027. Polar acepta vendedores en Colombia y, como Lemon Squeezy, es el *vendedor registrado*: cobra, declara y paga los impuestos de cada país.

1. Crea la cuenta en **https://sandbox.polar.sh** (pruebas) y luego en **https://polar.sh** (real). Crea tu organización "PrintLedger".
2. Crea 4 productos tipo **suscripción**, sin periodo de prueba (la app ya da 14 días):
   - Pro mensual US$7 · Pro anual US$70 · Taller mensual US$15 · Taller anual US$150
3. Copia el **ID de cada producto** (aparece en la URL o en el menú ⋯ → Copy ID).
4. **Settings → Developers → New token** con permisos `checkouts:write`, `customer_sessions:write`. Ese token solo lo pegas tú en Supabase.
5. **Settings → Webhooks → Add endpoint**:
   - URL: `https://TU-PROYECTO.supabase.co/functions/v1/polar-webhook`
   - Formato: Raw · Eventos: todos los `subscription.*`
   - Copia el **Secret** (`whsec_...`).
6. Para recibir el dinero: **Finance → Payouts** y conecta la cuenta (Stripe Connect Express, Colombia está soportado).

## Paso 4 · Funciones y claves en Supabase

1. Despliega dos funciones (Edge Functions → Deploy a new function → Via editor):
   - `billing` con `supabase/functions/billing/index.ts` (**Verify JWT: desactivado**; la función valida la sesión)
   - `polar-webhook` con `supabase/functions/polar-webhook/index.ts` (**Enforce JWT verification: desactivado**)
2. **Edge Functions → Secrets**:
   - `POLAR_ACCESS_TOKEN` = el token del paso 3.4
   - `POLAR_WEBHOOK_SECRET` = el secret del paso 3.5
   - `POLAR_SERVER` = `sandbox` (pruebas) o `production` (real)
   - `POLAR_PRO_MONTHLY`, `POLAR_PRO_YEARLY`, `POLAR_TALLER_MONTHLY`, `POLAR_TALLER_YEARLY` = ids de producto
   - `APP_URL` = `https://printledger-gilt.vercel.app` (o tu dominio)
3. En `public/config.js` pon `payments: "polar"`.

## Paso 5 · Publicar en internet (Vercel, gratis para empezar)

1. Crea una cuenta en https://vercel.com.
2. La forma más fácil: sube la carpeta `saas` a un repositorio de GitHub e impórtalo en Vercel (*Add New → Project*). Vercel lee `vercel.json` y publica la carpeta `public`.
3. En **Settings → Domains** conecta tu dominio, por ejemplo `app.tudominio.com`, y actualiza esa URL en Supabase (paso 1.3) y APP_URL (paso 4.2).

## Paso 6 · Probar antes de cobrar de verdad

1. Usa `POLAR_SERVER = sandbox` con los productos, token y webhook de sandbox.polar.sh.
2. Regístrate en tu app, verás la bienvenida (nombre, moneda, idioma).
3. Abre **⭐ Plan** → elige Pro → paga con la tarjeta de prueba `4242 4242 4242 4242`, cualquier fecha futura y CVC.
4. Al volver, el botón debe decir *Plan Pro*. Si no, revisa en Polar → Webhooks el registro de envíos.
5. Cuando todo funcione, cambia a `POLAR_SERVER = production` con el token, webhook e ids de producto de polar.sh.

## Códigos QR dinámicos

El QR impreso lleva un enlace corto fijo (`/q/CODIGO`). Desde la pestaña **Códigos QR** decides a dónde lleva y si está activo, sin volver a imprimir.

1. **Activarlo (una sola vez):** en Supabase → **SQL Editor → New query**, pega todo `supabase/qr.sql` y pulsa **Run**. No toca tus datos actuales.
2. **Antes de imprimir en cantidad, define la dirección.** Es lo único que no se puede cambiar en un código impreso. Está en `qrBaseUrl`, en `public/config.js`. Si conectas un dominio propio en Vercel, ponla ahí primero. No borres ni renombres la dirección anterior mientras haya códigos impresos con ella.
3. **La base de datos debe estar encendida.** El plan gratis de Supabase se pausa con poca actividad durante 7 días, y mientras esté pausado ningún QR abre. El plan Pro de Supabase no se pausa.

## Paso 7 · Pasar tus propios datos a la nube

En tu gestor v15 actual pulsa **💾 Guardar Copia**. Luego, en la app nueva con tu cuenta, pulsa **📂 Cargar Copia** y elige ese archivo. Tus pedidos, inventario y clientes quedan en tu cuenta.

> La versión web ya **no incluye** tus datos reales de clientes que venían dentro del HTML v15, para que ningún usuario los vea.

## Paso 8 · Legal y facturación

- Completa `terminos.html` y `privacidad.html` (lo que está entre [corchetes]) y que un abogado las revise.
- Como Polar es el vendedor registrado, ellos emiten el recibo al cliente. Tú recibes un pago de Polar: consulta con tu contador cómo declararlo ante la DIAN (exportación de servicios).

---

## Qué protege y qué no

- ✅ Nadie puede usar la app sin cuenta, y los datos solo se guardan en la nube: si alguien guarda la página, la copia no funciona.
- ✅ Los límites del plan y el plan mismo los controla el servidor. Un usuario no puede darse Pro a sí mismo.
- ⚠️ El código del navegador siempre se puede ver (como en cualquier app web). Lo que vendes es el servicio: la nube, las actualizaciones y el soporte.

## Costos para arrancar

Supabase, Vercel y Polar tienen plan gratis. Polar cobra 5% + US$0,50 por venta, más 1,5% con tarjetas de fuera de EE. UU.. El dominio cuesta unos US$10–15 al año.

## Siguientes mejoras sugeridas

1. Pagos con Mercado Pago para clientes sin tarjeta internacional.
2. En el plan Taller, cuentas separadas para cada empleado (hoy el modo empleado usa PIN en el mismo dispositivo).
3. Importar archivos STL o G-code para calcular gramos y tiempo automáticamente.
4. Correos automáticos: bienvenida, fin de la prueba y recordatorios.
