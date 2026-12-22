# Finanzas — app personal de gastos (versión 4)

App web (PWA) que funciona en el celular y en el computador. Guarda todo en un archivo
**Finanzas_App.xlsx** dentro de la carpeta **Finanzas App** de tu Google Drive.

> ⚠️ Este repositorio contiene solo el código. **Nunca subas tu Excel de datos a GitHub.**

## 1. Publicar la app en GitHub Pages (5 min)

1. En GitHub (cuenta `appstudio-ag`) crea un repositorio nuevo, por ejemplo `finanzas`.
2. Sube (o reemplaza) **todo el contenido del zip**, con sus carpetas: `index.html`, `sw.js`, `manifest.webmanifest`, `icon-192.png`, `icon-512.png`, `README.md`, `MAPA.md`, y las carpetas `css/`, `js/`, `lib/` y `logos/`.
   Desde la v3 el código está repartido en varios archivos: `MAPA.md` explica qué hace cada uno.
3. Settings → Pages → *Deploy from a branch* → `main` / `(root)` → Save.
4. Al minuto la app queda en: `https://appstudio-ag.github.io/finanzas/`

## 2. Crear el permiso de Google Drive (10 min, una sola vez)

Si ya tienes un proyecto de Google Cloud (por ejemplo el de la app 507), puedes reutilizarlo.

1. Entra a <https://console.cloud.google.com/> → crea un proyecto (ej. *Finanzas*).
2. **APIs y servicios → Biblioteca** → busca *Google Drive API* → **Habilitar**.
3. **Pantalla de consentimiento OAuth** (Google Auth Platform):
   - Tipo de usuario: *Externo*. Nombre: *Finanzas*. Tu correo Gmail como soporte y contacto.
   - **Público / Usuarios de prueba**: añade tu propio Gmail. Deja la app en modo *Prueba*.
4. **Credenciales → Crear credenciales → ID de cliente de OAuth**:
   - Tipo: *Aplicación web*.
   - **Orígenes de JavaScript autorizados**: `https://appstudio-ag.github.io`
   - (no hace falta URI de redirección).
5. Copia el **ID de cliente** (termina en `.apps.googleusercontent.com`).

La app pide solo el permiso `drive.file`: puede ver y editar **únicamente los archivos que ella crea**,
no el resto de tu Drive.

## 3. Primer arranque (hazlo en el computador)

1. Abre `https://appstudio-ag.github.io/finanzas/`.
2. **Importar mi Finanzas_App.xlsx** → elige el archivo con tu historial.
3. **Más → Google Drive** → pega el Client ID → **Conectar Google Drive** → acepta.
   La app crea `Finanzas App/Finanzas_App.xlsx` en tu Drive con todo el historial.

## 4. En el celular

1. Abre la misma URL en Chrome (Android) o Safari (iPhone).
2. Pantalla de bienvenida → **Empezar vacío** → **Más → Google Drive** → pega el Client ID → **Conectar**.
   La app encuentra el Excel que creó desde el computador y descarga los datos.
3. Instálala: Chrome → menú ⋮ → *Añadir a pantalla de inicio*; Safari → Compartir → *Añadir a inicio*.

## Cómo funciona la sincronización

- Cada gasto se guarda primero en el dispositivo (funciona sin internet) y luego se sube al Excel.
- Antes de escribir, la app descarga la versión más reciente del Excel y le aplica tus cambios,
  así el celular y el computador no se pisan.
- El permiso de Google dura ~1 hora; si expiró, la etiqueta de arriba dice *Toca para sincronizar*.

## El Excel

- Pestañas visibles: **Resumen** (meses en columnas) y **una pestaña por mes** con todos los gastos (pagado con, fecha, valor,
  categoría, detalles, reparto) y, a la derecha, el resultado del mes, los ingresos, las transferencias, el gasto por categoría
  frente al presupuesto y el saldo de cada cuenta al último día del mes.
- Las hojas de datos de la app (`Movimientos`, `Ingresos`, `Transferencias`, `Ajustes`, `Saldos`, `Cuentas`, `Categorias`,
  `Reembolsos`, `Panier`, `Logos`, `Config`) siguen dentro del archivo pero **ocultas**: son las que la app lee.
- El Excel es **de consulta**: la app lo vuelve a generar entero en cada sincronización. Lo que escribas a mano en las pestañas
  de los meses o en el Resumen se pierde. Las hojas extra que añadas con otro nombre se conservan (solo los valores).
- `Saldos` guarda los saldos que venían de tu Excel antiguo: son el punto de partida de cada cuenta. Desde ahí la app
  calcula el saldo sola (ingresos suman, gastos restan, transferencias mueven, ajustes corrigen céntimos o intereses).
- Las filas con `Origen = Histórico` ya están dentro de ese saldo de partida y no lo vuelven a mover.
- La primera vez que la app abre un Excel de una versión anterior, lo convierte solo (nombre único por cuenta, banco, tipos Corriente/Ahorro,
  cuentas en pesos fuera del patrimonio) y lo vuelve a subir ordenado.
