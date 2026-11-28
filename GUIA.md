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

Cada cuenta nueva tiene **14 días de Pro gratis sin tarjeta**. Al terminar pasa a Gratis sin perder datos. Los límites de pedidos e impresoras se verifican **en el servidor**, así que no se pueden saltar modificando el navegador. Los precios se cambian en `config.js` y en Lemon Squeezy.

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

## Paso 3 · Lemon Squeezy (cobros en dólares en toda Latinoamérica y EE. UU.)

Lemon Squeezy actúa como *vendedor registrado*: cobra con tarjeta en casi cualquier país, calcula y paga los impuestos de cada país (IVA, sales tax de EE. UU.) y te transfiere el dinero.

1. Crea la cuenta en https://lemonsqueezy.com, crea tu tienda y completa la verificación de identidad. En **Settings → Payouts** revisa que tu país esté soportado (para Colombia normalmente se usa PayPal o banco).
2. Crea 2 productos tipo **Subscription**, cada uno con 2 variantes:
   - **Pro**: mensual US$7, anual US$70
   - **Taller**: mensual US$15, anual US$150
3. En cada producto, en *Confirmation modal / Button link*, pon: `https://app.tudominio.com/app.html?paid=1`
4. Copia el enlace de checkout de cada variante (**Share**) y pégalo en `checkout` dentro de `config.js`.
5. Anota el **ID de cada variante** (aparece en la URL o en el detalle de la variante).

## Paso 4 · Activar el plan automáticamente (webhook)

1. En Supabase: **Edge Functions → Deploy a new function → Via editor**. Nombre: `lemon-webhook`. Pega el contenido de `supabase/functions/lemon-webhook/index.ts` y despliega.
2. En los ajustes de esa función, **desactiva "Enforce JWT verification"** (Lemon Squeezy no envía token de Supabase; la seguridad la da la firma).
3. En **Edge Functions → Secrets** agrega:
   - `LEMON_SIGNING_SECRET` = una clave larga que inventes
   - `LEMON_VARIANTS_PRO` = ids de las variantes Pro separados por coma, por ejemplo `123456,123457`
   - `LEMON_VARIANTS_TALLER` = ids de las variantes Taller
4. En Lemon Squeezy: **Settings → Webhooks → +**
   - URL: `https://TU-PROYECTO.supabase.co/functions/v1/lemon-webhook`
   - Signing secret: la misma clave del punto 3
   - Eventos: todos los que empiezan por `subscription_`

## Paso 5 · Publicar en internet (Vercel, gratis para empezar)

1. Crea una cuenta en https://vercel.com.
2. La forma más fácil: sube la carpeta `saas` a un repositorio de GitHub e impórtalo en Vercel (*Add New → Project*). Vercel lee `vercel.json` y publica la carpeta `public`.
3. En **Settings → Domains** conecta tu dominio, por ejemplo `app.tudominio.com`, y actualiza esa URL en Supabase (paso 1.3) y Lemon Squeezy (paso 3.3).

## Paso 6 · Probar antes de cobrar de verdad

1. Deja Lemon Squeezy en **Test mode**.
2. Regístrate en tu app, verás la bienvenida (nombre, moneda, idioma).
3. Abre **⭐ Plan** → elige Pro → paga con la tarjeta de prueba `4242 4242 4242 4242`, cualquier fecha futura y CVC.
4. Al volver, el botón debe decir *Plan Pro*. Si no, revisa en Lemon Squeezy → Webhooks el registro de envíos.
5. Cuando todo funcione, desactiva el Test mode y vuelve a copiar los enlaces de checkout en modo real.

## Paso 7 · Pasar tus propios datos a la nube

En tu gestor v15 actual pulsa **💾 Guardar Copia**. Luego, en la app nueva con tu cuenta, pulsa **📂 Cargar Copia** y elige ese archivo. Tus pedidos, inventario y clientes quedan en tu cuenta.

> La versión web ya **no incluye** tus datos reales de clientes que venían dentro del HTML v15, para que ningún usuario los vea.

## Paso 8 · Legal y facturación

- Completa `terminos.html` y `privacidad.html` (lo que está entre [corchetes]) y que un abogado las revise.
- Como Lemon Squeezy es el vendedor registrado, ellos emiten el recibo al cliente. Tú recibes un pago de Lemon Squeezy: consulta con tu contador cómo declararlo ante la DIAN (exportación de servicios).

---

## Qué protege y qué no

- ✅ Nadie puede usar la app sin cuenta, y los datos solo se guardan en la nube: si alguien guarda la página, la copia no funciona.
- ✅ Los límites del plan y el plan mismo los controla el servidor. Un usuario no puede darse Pro a sí mismo.
- ⚠️ El código del navegador siempre se puede ver (como en cualquier app web). Lo que vendes es el servicio: la nube, las actualizaciones y el soporte.

## Costos para arrancar

Supabase, Vercel y Lemon Squeezy tienen plan gratis. Lemon Squeezy cobra una comisión por venta (alrededor de 5% + US$0,50; revisa su página de precios). El dominio cuesta unos US$10–15 al año.

## Siguientes mejoras sugeridas

1. Pagos con Mercado Pago para clientes sin tarjeta internacional.
2. En el plan Taller, cuentas separadas para cada empleado (hoy el modo empleado usa PIN en el mismo dispositivo).
3. Importar archivos STL o G-code para calcular gramos y tiempo automáticamente.
4. Correos automáticos: bienvenida, fin de la prueba y recordatorios.
