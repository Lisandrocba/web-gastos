# 0016. Lucide como librería de íconos

- Estado: aceptada
- Fecha: 2026-12-30

## Contexto

millo-ui 1.5.1 tenía 9 íconos propios (`Icon` dibujado como `<img>`, con color fijo y una versión
clara y una oscura por archivo), SVG sueltos dentro de algunos componentes, y LIS-14 dejó el menú
principal sin íconos porque faltaban (y `globe`, el que más se le acercaba, no se veía en tema
claro). Sumar un ícono nuevo era dibujarlo a mano o copiar uno existente.

## Decisión

- Lucide pasa a ser la única librería de íconos de millo-ui y de la web, a través del paquete
  `lucide-react`.
- El ícono se pasa como **componente** (`icon={Trash2}`), no por nombre (`name="trash-bin"`): así
  el bundler ve qué íconos se importan (tree-shaking estático: entran al bundle solo los que se
  usan) y TypeScript tipa el ícono sin que la librería mantenga una lista cerrada de nombres.
- `lucide-react` es **peerDependency** de millo-ui (`^1.0.0`): cada app que usa millo-ui instala su
  propia copia, así que hay una sola versión de Lucide para los íconos internos de millo-ui y los
  de la app, y la app puede usar cualquier ícono de Lucide sin esperar una versión de millo-ui que
  lo agregue.

## Por qué Lucide

Licencia ISC, compatible con React 19, con versiones publicadas este mes. Tiene equivalente para
los 9 íconos de millo-ui 1.5.1 y para las categorías de gastos que van a hacer falta (comida,
colectivo, nafta, mascotas, ropa, salud). En contra: cambia el estilo (es de línea, en una grilla
de 24 px) y hay que renombrar algunos íconos.

## Alternativas consideradas

- **Librerías:**

  | Librería             | A favor                                                                                                                                                                               | En contra                                                                                                                       |
  | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
  | Lucide (recomendada) | Licencia ISC, compatible con React 19, con versiones de este mes. Tiene equivalente para los 9 actuales y para categorías de gastos: comida, colectivo, nafta, mascotas, ropa, salud. | Cambia el estilo: es de línea, en grilla de 24 px. Hay que renombrar algunos iconos.                                            |
  | Gravity UI Icons     | Licencia MIT, con versiones de este mes. Tiene los mismos 9 nombres que hoy, así que casi no hay cambio visual.                                                                       | 817 archivos SVG. No encontramos iconos de cubiertos, colectivo, nafta, mascotas ni ropa, que harían falta para las categorías. |
  | Tabler Icons         | Licencia MIT, compatible con React 19, con versiones de este mes.                                                                                                                     | Falta revisar su catálogo y su estilo contra millo-ui.                                                                          |

  Gravity UI queda descartada por no tener los íconos de las categorías que van a hacer falta;
  Tabler, porque no se evaluó su catálogo ni su estilo contra millo-ui y Lucide ya cubre lo que
  hace falta.

- **Strings con un registro cerrado en millo-ui** (`name="bell"` contra un mapa de los íconos
  permitidos): cada ícono nuevo pide una versión de millo-ui, y el mapa entra entero al bundle
  aunque la app use solo uno.
- **Catálogo completo por nombre** (`icons[name]` de `lucide-react`): permite cualquier ícono sin
  tocar millo-ui, pero mete todo Lucide en el bundle.
- **`DynamicIcon` de Lucide** (`lucide-react/dynamic`): carga asíncrona (el ícono aparece recién
  después del primer render) y un chunk de red por ícono.

## Consecuencias

- Sube el major de millo-ui a 2.0.0: breaking change (`name` → `icon`, sin `alt`, sin
  `ICON_NAMES` / `IconName`).
- Un string en `icon` / `actionIcon` se muestra como texto y TypeScript no lo marca (string
  también es un `ReactNode` válido): queda una regla en `apps/web/CLAUDE.md` ("Íconos") y reglas de
  ESLint en `apps/web` que lo frenan.
- Cada app que use millo-ui instala `lucide-react` como dependencia propia.
- Figma / Penpot ("Millo ui" y "Web gastos") quedan pendientes de actualizarse a los íconos de
  Lucide: fuera de esta HU (LIS-110).

No se edita el ADR [0011](0011-stack-del-front.md) (menciona `millo-ui@^1.1.0`): un ADR aceptado no
se edita, y la versión de millo-ui no era ahí la decisión.
