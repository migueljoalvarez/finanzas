# Mapa del código — Finanzas v3

Leer este archivo primero. Dice qué hace cada archivo y dónde cambiar cada cosa, para no tener que releer todo el código.

App web (PWA) sin compilación: archivos `.js` normales cargados en orden por `index.html`. Todas las funciones son globales; un archivo solo usa lo que definen los anteriores (excepto dentro de funciones, que se ejecutan después de cargarlo todo).

## Archivos de la raíz

| Archivo | Qué hace |
|---|---|
| `index.html` | Esqueleto de la página: secciones de las 5 pantallas, barra inferior, diálogo, y el orden de carga de los scripts. |
| `sw.js` | Service worker: guarda la app en caché para que funcione sin internet. **Al publicar una versión nueva, cambiar `C='finanzas-vN'` y los `?v=N`.** |
| `manifest.webmanifest` | Nombre, colores e iconos de la app instalada. |
| `icon-192.png`, `icon-512.png` | Iconos. |
| `css/app.css` | Todo el estilo (diseño Marea B Eléctrica). Arriba la maqueta; al final, la sección «Añadidos de la versión 3». Colores en `:root` (`--acc` azul, `--good` verde, `--bg` fondo…). |
| `lib/xlsx.full.min.js` | SheetJS 0.18.5: lee el Excel (y lo escribe sin formato si ExcelJS falla). |
| `lib/exceljs.min.js` | ExcelJS 4.4.0: escribe el Excel ordenado con colores y bordes. Se carga solo cuando hace falta. |

## Scripts (`js/`), en orden de carga

| Archivo | Qué hace | Funciones clave |
|---|---|---|
| `i18n.js` | Idioma (español por defecto / francés). Diccionario `FR` con todas las traducciones. | `t('texto',{param})`, `setLang`, `LANG`, `LOCALE()`, `MESES()` |
| `util.js` | Utilidades: `$`/`$$`, números, fechas, meses, formato de dinero. | `num`, `r2`, `uid`, `today`, `prevMonth`, `mesLargo`, `eur`, `cop`, `money` |
| `schema.js` | Hojas de datos del Excel y sus columnas, constantes (grupos, tipos de cuenta), datos vacíos y **migración** de versiones antiguas del Excel. | `SCHEMA`, `APP_VERSION`, `DATA_VERSION`, `GROUPS`, `NOGASTO`, `migrate` |
| `store.js` | Datos en el teléfono (localStorage) y cola de cambios pendientes para Drive. Accesos rápidos. | `DATA`, `PENDING`, `SET`, `commit(tabla,op,fila)`, `acc`, `accName`, `isActive`, `catGroup`, `NY/NP/NR` |
| `calc.js` | Cálculos: saldos, patrimonio (sin pesos), estadísticas del mes, ahorro, notas de gastos. | `balance`, `balAt`, `patrimonio`, `monthStats`, `ahorroDe`, `allMonths`, `reembInfo` |
| `excel.js` | Leer el Excel → `DATA`; escribir el Excel ordenado (Resumen + una pestaña por mes + hojas de datos ocultas). | `wbToData`, `buildBytes`, `writeMonth`, `writeResumen` |
| `drive.js` | Google Drive: permiso, buscar/descargar/subir, sincronización y la etiqueta de estado. | `sync`, `syncSoon`, `connectDrive`, `updateSyncPill` |
| `ui.js` | Piezas comunes: iconos, avisos, hojas (diálogos), selector de mes + deslizar, campo de categoría con sugerencias y creación, gráfica de comparación. | `ic`, `toast`, `sheet`, `mhd`, `pickMonth`, `drag`, `wireCat`, `resolveCat`, `newCat`, `drawLines` |
| `edit.js` | Filas de listas y hojas para editar gasto / ingreso / transferencia / ajuste de saldo. | `itemHtml`, `editMov`, `editInc`, `editTrf`, `ajusteDlg` |
| `view-add.js` | Pantalla **Añadir** (principal): gasto, ingreso, transferencia; reparto por partes estilo Tricount o montos exactos. | `renderAdd`, `spDef`, `share`, `onSave` |
| `view-list.js` | Pantalla **Movimientos**: un mes, deslizar, buscar y filtrar. | `renderList`, `fillList` |
| `view-acc.js` | Pantalla **Cuentas**: por banco y tipo, detalle, configuración de cuenta, renombrar banco. | `renderAcc`, `renderAccDetail`, `accForm`, `bankEdit` |
| `view-dash.js` | Pantalla **Resumen**: mes elegido arriba, comparación abajo, nota de gastos (pagado / no pagado). | `renderDash`, `drawComp`, `reembToggle` |
| `view-more.js` | Pantalla **Más**: categorías y presupuesto, Google Drive, ajustes y Excel, idioma, número de versión. | `renderMore`, `moreCats`, `editCat`, `moreDrive`, `moreAjustes`, `moreLang` |
| `app.js` | Arranque, barra inferior, cambio de pantalla, bienvenida e importación. | `go`, `render`, `buildNav`, `importFile` |

## Datos (hojas del Excel, ocultas)

`Movimientos` (gastos), `Ingresos`, `Transferencias`, `Ajustes`, `Saldos` (saldos del Excel antiguo, punto de partida), `Cuentas`, `Categorias`, `Reembolsos` (meses cuya nota de gastos ya se cobró), `Config`.

- Cuentas: `Codigo` es el identificador interno fijo (lo que guardan los movimientos); `Nombre` es el único nombre que se ve y se puede cambiar. `Tipo` = `Corriente` o `Ahorro` (`Externa` = cuentas antiguas sin saldo). Las cuentas en `COP` no cuentan en el patrimonio ni en los totales en euros.
- Gastos: `Yo`, `Pareja`, `Reembolsable` (ING'EUROP), `Otros` = reparto del `Valor`.
- Filas con `Origen = Histórico` ya están dentro del saldo de partida y no lo vuelven a mover.

## Reglas de negocio

- Saldo del mes = ingresos − gastos (mi parte). Ahorro = transferencias Corriente → Ahorro (menos las de vuelta) + variación de saldos de ahorro en los meses del Excel antiguo.
- Nota de gastos: lo adelantado a ING'EUROP en un mes se cobra el mes siguiente. Al marcarla «Pagado» se crea un ingreso «Nota de gastos» (cuenta y monto reales) y una fila en `Reembolsos`.
- Categoría escrita que no existe → se pide el grupo y se crea. Categoría inactiva escrita → se reactiva.

## Cómo hacer cambios típicos

- **Texto nuevo**: escribirlo en español con `t('…')` y añadir la traducción en `FR` (`i18n.js`).
- **Columna nueva en una hoja**: añadirla en `SCHEMA` (`schema.js`); si los datos antiguos necesitan valor, subir `DATA_VERSION` y añadir un paso en `migrate`.
- **Publicar versión nueva**: subir `APP_VERSION` (`schema.js`), `C` y `?v=` en `sw.js`, y `?v=` en `index.html`.
