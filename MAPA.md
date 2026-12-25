# Mapa del código — Finanzas v5

Leer este archivo primero. Dice qué hace cada archivo y dónde cambiar cada cosa, para no tener que releer todo el código.

App web (PWA) sin compilación: archivos `.js` normales cargados en orden por `index.html`. Todas las funciones son globales; un archivo solo usa lo que definen los anteriores (excepto dentro de funciones, que se ejecutan después de cargarlo todo).

## Archivos de la raíz

| Archivo | Qué hace |
|---|---|
| `index.html` | Esqueleto de la página: secciones de las 4 pantallas (`main`), ventana Añadir (`#v-add`), barra inferior, indicador de actualizar (`#ptr`), diálogo, y el orden de carga de los scripts. |
| `sw.js` | Service worker: guarda la app en caché para que funcione sin internet. **Al publicar una versión nueva, cambiar `C='finanzas-vN'` y los `?v=N`.** |
| `manifest.webmanifest` | Nombre, colores e iconos de la app instalada. |
| `icon-192.png`, `icon-512.png` | Iconos. |
| `css/app.css` | Todo el estilo (diseño Marea B Eléctrica). Arriba la maqueta; al final, las secciones «Añadidos de la versión 3», «…4» y «…5» (Añadir a pantalla completa, emojis, barra de ingresos, categorías, pago empresa). Colores en `:root` (`--acc` azul, `--good` verde, `--bg` fondo…). |
| `logos/` | Logos de los bancos incluidos en la app. Para añadir uno: poner el archivo aquí, una línea en `BANK_LOGOS` (`js/logos.js`) y el nombre en `sw.js`. |
| `lib/xlsx.full.min.js` | SheetJS 0.18.5: lee el Excel (y lo escribe sin formato si ExcelJS falla). |
| `lib/exceljs.min.js` | ExcelJS 4.4.0: escribe el Excel ordenado con colores y bordes. Se carga solo cuando hace falta. |

## Scripts (`js/`), en orden de carga

| Archivo | Qué hace | Funciones clave |
|---|---|---|
| `i18n.js` | Idioma (español por defecto / francés). Diccionario `FR` con todas las traducciones. | `t('texto',{param})`, `setLang`, `LANG`, `LOCALE()`, `MESES()` |
| `util.js` | Utilidades: `$`/`$$`, números, fechas, meses, formato de dinero (**siempre 2 decimales**). | `num`, `inp` (monto para una casilla), `pct`, `r2`, `uid`, `today`, `prevMonth`, `mesLargo`, `eur`, `cop`, `money` |
| `schema.js` | Hojas de datos del Excel y sus columnas, constantes (tipos de categoría y de cuenta), datos vacíos y **migración** de versiones antiguas del Excel. | `SCHEMA`, `APP_VERSION`, `DATA_VERSION`, `CAT_TIPOS`, `migrate`, `normCats` (completa tipo, color y emoji) |
| `store.js` | Datos en el teléfono (localStorage) y cola de cambios pendientes para Drive. Accesos rápidos. | `DATA`, `PENDING`, `SET`, `commit(tabla,op,fila)`, `acc`, `accName`, `isActive`, `catOf`, `catTipo`, `esGasto`, `NY/NP/NR` |
| `calc.js` | Cálculos: saldos, patrimonio (sin pesos), estadísticas del mes, ahorro, panier repas y nota de gastos (estado y montos). | `balance`, `balAt`, `patrimonio`, `monthStats`, `ahorroDe`, `allMonths`, `panierInfo`, `reembInfo`, `reembAtrasados`, `cobrosPendientes` |
| `cats.js` | Categorías: paleta, emojis, círculo con emoji, hoja de crear/editar, reactivar, y bloqueo de colores y emojis repetidos. | `PALETA`, `EMOJIS`, `badge`, `catBadge`, `catSheet`, `newCat`, `activateCat`, `ownerOf` |
| `excel.js` | Leer el Excel → `DATA`; escribir el Excel ordenado (Resumen + una pestaña por mes + hojas de datos ocultas). | `wbToData`, `buildBytes`, `writeMonth`, `writeResumen` |
| `drive.js` | Google Drive: permiso, buscar/descargar/subir, sincronización y la etiqueta de estado. No redibuja mientras el usuario escribe (`softRender`). | `sync`, `syncSoon`, `connectDrive`, `updateSyncPill` |
| `ui.js` | Piezas comunes: iconos, avisos, hojas (diálogos), selector de mes + deslizar, campo de categoría con sugerencias, gráfica de comparación. | `ic`, `toast`, `sheet`, `mhd`, `pickMonth`, `drag`, `bigN` (cifra grande), `wireCat`, `resolveCat`, `drawLines` |
| `edit.js` | Filas de listas y hojas para editar gasto / ingreso / transferencia / ajuste de saldo. | `itemHtml`, `editMov`, `editInc`, `editTrf`, `ajusteDlg` |
| `logos.js` | Logo de cada banco: imagen del usuario, archivo de `logos/` o inicial con color. | `bankLogo`, `pickLogo`, `BANK_LOGOS` |
| `cobros.js` | Tarjetas **Panier repas** y **Nota de gastos** del Resumen: días siempre editables, estado automático (sin botones), lista de gastos no pagados y botón para registrar el pago. | `cobrosHtml`, `bindCobros`, `panierDias`, `notaDlg` |
| `pago.js` | **Pago empresa (NDF + PR)** dentro de Añadir → Ingreso: compara el total recibido con panier + nota de gastos, permite desmarcar gastos no pagados, lo guarda separado y permite deshacerlo. | `PAGO`, `pagoCalc`, `pagoHtml`, `pagoGuardar`, `pagoDlg`, `pagoAjuste` |
| `view-add.js` | Ventana **Añadir** a pantalla completa, sobre la pantalla actual: gasto, ingreso, transferencia; reparto por partes estilo Tricount o montos exactos. | `openAdd`, `closeAdd`, `renderAdd`, `spDef`, `share`, `onSave` |
| `view-list.js` | Pantalla **Movimientos**: un mes, deslizar, buscar y filtrar. | `renderList`, `fillList` |
| `view-acc.js` | Pantalla **Cuentas**: por banco y tipo, detalle, configuración de cuenta, nombre y logo del banco. | `renderAcc`, `renderAccDetail`, `accForm`, `bankEdit` |
| `view-dash.js` | Pantalla **Resumen**: pestañas Mensual y Comparativo, barra de ingresos, tasa y objetivo de ahorro. | `renderDash`, `mesHtml`, `heroHtml`, `metaHtml`, `budHtml`, `drawComp`, `tasasHtml` |
| `view-more.js` | Pantalla **Más**: categorías (monto e interruptor en cada fila), Google Drive, ajustes y Excel, idioma, número de versión. | `renderMore`, `moreCats`, `fillCats`, `moreDrive`, `moreAjustes`, `moreLang` |
| `app.js` | Arranque, barra inferior, cambio de pantalla, deslizar para actualizar, recordar la pantalla al recargar, bienvenida e importación. | `go`, `render`, `refresh`, `saveNav`, `buildNav`, `importFile` |

## Datos (hojas del Excel, ocultas)

`Movimientos` (gastos), `Ingresos`, `Transferencias`, `Ajustes`, `Saldos` (saldos del Excel antiguo, punto de partida), `Cuentas`, `Categorias`, `Reembolsos` (nota de gastos: estado, monto, cuenta y fecha por mes de los gastos), `Panier` (panier repas: días, tarifa, estado e ingreso creado, por mes trabajado), `Logos` (imagen elegida por banco, máx. 32.767 caracteres), `Config` (`panier_dia` = monto por día).

- Cuentas: `Codigo` es el identificador interno fijo (lo que guardan los movimientos); `Nombre` es el único nombre que se ve y se puede cambiar. `Tipo` = `Corriente` o `Ahorro` (`Externa` = cuentas antiguas sin saldo). Las cuentas en `COP` no cuentan en el patrimonio ni en los totales en euros.
- Categorías: `Tipo` = `Gasto` / `Ahorro` / `Reembolsable`; solo `Gasto` suma en los gastos. `Color` y `Emoji` son únicos entre las activas. `Grupo` es un resto de la v4: no se muestra, solo sirve para deducir el tipo si falta.
- Gastos: `Yo`, `Pareja`, `Reembolsable` (ING'EUROP), `Otros` = reparto del `Valor`. `Reemb` = vacío (sigue el estado de la nota de su mes), `No pagado` (la empresa pagó la nota sin ese gasto) o `Pagado con AAAA-MM` (llegó después, con la nota de ese mes).
- Filas con `Origen = Histórico` ya están dentro del saldo de partida y no lo vuelven a mover.

## Reglas de negocio

- Saldo del mes = ingresos − gastos (mi parte). Ahorro = transferencias Corriente → Ahorro (menos las de vuelta) + variación de saldos de ahorro en los meses del Excel antiguo.
- Tasa de ahorro = ahorro ÷ ingresos. En un año o un periodo: suma del ahorro ÷ suma de los ingresos (no el promedio de los meses).
- Barra grande del Resumen: entera = ingresos del mes; lo coloreado = gastado; el resto = lo que queda (antes de ahorrar).
- Objetivo de ahorro = suma de los montos de las categorías activas de tipo Ahorro; se compara con todo el ahorro del mes.
- Total de un banco = suma de sus cuentas activas en euros, completas; «mi parte» aplica el porcentaje de cada una. El patrimonio solo cuenta mi parte.
- La empresa paga hacia el 20 del mes siguiente dos cosas distintas:
  - **Panier repas** = días × `panier_dia`. Es un **ingreso**: se crea en `Ingresos` al registrar el pago. Un ingreso llamado «PR (M-1)» o «Panier…» también cuenta como panier cobrado.
  - **Nota de gastos** = lo adelantado (`Reembolsable`) el mes anterior. Es un **reembolso**: sube el saldo de la cuenta (`flowMap`), no los ingresos.
  - **Pago empresa (NDF + PR)** (Añadir → Ingreso): un total recibido, que se guarda como ingreso (panier) + reembolso (nota). **La cuenta sube siempre exactamente lo recibido.** Si no coincide con lo esperado (la empresa suele redondear al euro), la diferencia va a `Ajustes` (tipo `Pago empresa`) y no cuenta como ingreso.
  - El **estado es automático**: «No pagado» por defecto, «Pagado» al registrar el pago. No hay botones para cambiarlo.
  - Los gastos que la empresa no pagó se desmarcan en el pago: quedan «No pagado» en el Resumen y se proponen (sin marcar) en los pagos siguientes.
  - Las partes de un pago comparten código: `Ingresos.ID` = `Panier.IngresoID` = `Reembolsos.IngresoID` = `IP…`; el ajuste es `AP` + mes trabajado. Un pago se deshace entero (`pagoDlg`); no se edita por partes. Si se cambian los días de un panier ya pagado, el cambio pasa al ajuste y la cuenta no se mueve.
- Meses del Excel antiguo: el pago ya está en el saldo de partida. La nota de gastos muestra «Mes de tu Excel» porque el Excel no decía si se pagó; si se registra igualmente un «Pago empresa» en ese mes, la cuenta sube (solo tiene sentido si ese dinero no estaba en el Excel).
- Desactivar una categoría la quita del total, conserva su monto y libera su color y su emoji. Al reactivarla, si otra los tomó, se piden otros.
- Categoría escrita que no existe → se piden tipo, presupuesto (opcional), color y emoji, y se crea. Categoría inactiva escrita → se reactiva.

## Cómo hacer cambios típicos

- **Texto nuevo**: escribirlo en español con `t('…')` y añadir la traducción en `FR` (`i18n.js`).
- **Archivo nuevo en `js/`**: añadirlo en `index.html` (orden de carga) y en la lista de `sw.js`.
- **Columna nueva en una hoja**: añadirla en `SCHEMA` (`schema.js`); si los datos antiguos necesitan valor, subir `DATA_VERSION` y añadir un paso en `migrate`.
- **Publicar versión nueva**: subir `APP_VERSION` (`schema.js`), `C` y `?v=` en `sw.js`, y `?v=` en `index.html`.
