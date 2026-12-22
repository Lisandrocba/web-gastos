# 0013. Dónde viven los componentes de UI

- Estado: aceptada
- Fecha: 2026-12-22

## Contexto

El front usa millo-ui desde npm ([ADR 0011](0011-stack-del-front.md)). La versión 1.1.0 exporta 15
componentes y 9 iconos, y para las pantallas que vienen faltan piezas: Divider, Progress,
Badge/Chip, Avatar, Link, Breadcrumb, las primitivas de tabla (Table, TableHead, TableRow,
TableCell) y más iconos. También hacen falta piezas propias de Web Gastos, como la navegación entre
espacios. Hay que definir qué va en la librería y qué va en la app.

## Decisión

Un componente nuevo va a **millo-ui** si sirve en cualquier app, y a **`apps/web`** si sabe algo del
dominio de Web Gastos.

- **A millo-ui:** Divider, Progress, Badge/Chip, Avatar, Link, Breadcrumb, primitivas de tabla e
  iconos.
- **A `apps/web/src/components`:** AppShell, Sidebar, NavItem, Topbar, MetricCard, MovementRow y el
  DataTable que envuelve TanStack Table. Un Sidebar que sabe de espacios Hogar y Empresa no es un
  design system.

El criterio dice a dónde pertenece un componente; la regla de las tres veces (ver Consecuencias),
cuándo se muda.

## Alternativas consideradas

- Construir todo en millo-ui por adelantado: obliga a completar la librería antes de saber la forma
  final de cada componente, y suma la fricción de publicar en cada ajuste.
- Construir todo en `apps/web`: duplica primitivas genéricas y hace divergir la librería.

## Consecuencias

- **Regla de las tres veces:** un componente nace en `apps/web` y recién se promueve a millo-ui
  cuando aparece por tercera vez. La librería no se construye por adelantado contra una lista:
  crece con uso real.
- Una HU que necesita algo nuevo de millo-ui depende de una release del paquete.
- **Iterar sin publicar:** mientras se desarrolla millo-ui, se apunta al repo local con el protocolo
  `portal:` de Yarn 4. Va en `resolutions` del `package.json` raíz, porque la ruta es relativa al
  `package.json` que la declara:

  ```json
  "millo-ui": "portal:../Millo-UI"
  ```

  Después de `yarn install`, se corre el build en Millo-UI y el cambio aparece en la app. **Antes de
  mergear se vuelve al rango de versión publicada.**
