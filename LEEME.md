# Egrez v8

**Uso estrictamente gratuito. Prohibida su venta.** Creado por ArezDev y Chispas. Ver `LICENCIA.md`.

Cargadores de vehículos eléctricos, electricidad, reparación de celulares, electrónica, física, laboratorio con protoboard y proformas.
Funciona sin internet, sin servidor y sin login.

## Abrirlo
Doble clic en `index.html`. `Egrez.html` es lo mismo en un solo archivo.

## Archivos
| Archivo | Qué tiene |
|---|---|
| `js/calculos.js` | Tablas de cables, fórmulas y precios referenciales |
| `js/herramientas.js` | Las 13 herramientas de electrónica |
| `js/electricidad.js` | Las 13 herramientas de electricidad |
| `js/circuito.js` | Motor de la protoboard, ejemplos y retos |
| `js/lab-datos.js` | Componentes, teoría y preguntas del quiz |
| `js/laboratorio.js` | Pantalla del laboratorio |
| `js/diagnostico.js` y `js/reparacion.js` | Reglas y pantalla de reparación de celulares |
| `js/digital.js` y `js/logica.js` | Tabla de verdad, Karnaugh, compuertas y bases |
| `js/plano.js` y `js/tablero.js` | Cálculo, dibujo y pantalla del plano del tablero |
| `js/proforma.js` | Cuentas, número y vencimiento de la proforma |
| `js/fisica.js` y `js/formulas.js` | Fórmulas, unidades y pantalla de física |
| `js/app.js` | Pantalla, guardado, cotización e impresión |
| `img/` | Ícono en SVG y PNG |
| `css/estilo.css` | Colores y diseño, también el impreso |
| `pruebas/` | Pruebas de los cálculos y de la protoboard |
| `armar.mjs` | Vuelve a crear `Egrez.html` |

## Después de cambiar algo (necesita Node)
```powershell
node --test
node armar.mjs
```

## Tus datos
Se guardan en el navegador donde lo abres. Otro navegador, otra PC o mover la carpeta
puede empezar vacío: usa Proformas → Bajar respaldo y Cargar respaldo.
La llave interna sigue siendo `electrotaller.v1`: no la cambies o la app abrirá vacía.

## El nombre de tu negocio
La app siempre se llama Egrez. En Proformas → Mi negocio pones tu nombre, logo y teléfono: eso es lo que ve tu cliente.

## Criterios del cargador
- Corriente de diseño: 125 % de la nominal.
- El cable aguanta al menos lo que marca el breaker (tabla de 75 °C; límites de 15/20/30 A para 14/12/10 AWG de cobre).
- Caída de tensión con el cable a 75 °C. Se cambia en «Ajustes finos».
- Tubo lleno como máximo al 40 %.
- Los precios son referenciales: cámbialos por los de tu proveedor.

Es un cálculo de apoyo. Un electricista calificado debe verificar la instalación en sitio
(mediciones, agrupamiento de cables, altitud y normas locales).

## Protoboard: qué simula y qué no
Resuelve voltajes y corrientes en continua, ya estabilizados. LED, diodo, buzzer y transistor tienen su curva, y las
pilas su resistencia interna. El relé es de 5 V y 70 Ω. El transistor tiene ganancia 200 y las patas en orden C-B-E
(BC337 y BC327): el 2N2222 las trae al revés, revisa la hoja de datos.
El Arduino hace lo que eliges por pin y te da el código, pero no ejecuta programas tuyos. No simula PWM, servos,
módulos ni la carga del capacitor en el tiempo.
Las columnas de arriba y de abajo no están unidas; el riel rojo es + y el azul es −.

## Reparación de celulares
Los límites son orientaciones de banco y cambian por modelo. Compara siempre con una placa sana igual.

## Proformas
Cada una recibe su número al guardarla. Los precios y el tipo de cambio quedan congelados. Si cambias una proforma
firmada, la firma se quita. La firma en pantalla es constancia entre las partes, no firma digital certificada.

## Agregar una fórmula de física
En `js/fisica.js`, copia una línea de `FORMULAS`. Si es un producto (E = P · t) basta con los exponentes en `e`:
el despeje de cada letra sale solo. Corre `node --test`: revisa que las unidades cuadren.

## Cambios
- **v8**: la app ahora se llama Egrez (antes LabCel Electronics), con ícono y eslogan propios. Los datos del negocio van aparte.
- **v7**: Física, con watts y joules, fórmulas que se despejan solas y cambio de unidades.
- **v6**: marca de agua, créditos y licencia de uso gratuito.
- **v5**: reparación de celulares, transistor, relé y Arduino en la protoboard, electrónica digital, plano del tablero, proformas con número, cobros, firma y clientes.
- **v4**: colores nuevos, celeste y verde LabCel. El tono se cambia arriba en `css/estilo.css` (`--cielo1`, `--cielo2`, `--papel`).
- **v3**: Laboratorio (protoboard, componentes, teoría y quiz), a partir de «Pequeños Genios».
- **v2**: sección Electricidad, pasar materiales al presupuesto, listas que se recuerdan, nombre y colores de LabCel. Lo guardado en la v1 se conserva.
- **v1**: cargador VE, electrónica, presupuesto y proyectos.
