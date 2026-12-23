# 0014. La web llama a la API en su mismo origen

- Estado: aceptada
- Fecha: 2026-12-23

## Contexto

LIS-13 necesitaba definir desde dónde llama la web a la API, de forma que la cookie de sesión
viaje sola, el navegador no bloquee la respuesta por CORS y se pueda leer el `x-request-id` de
cada error sin tener que exponer esa cabecera en CORS.

## Decisión

- La web llama a la API en su **mismo origen**, con rutas relativas (`/api/...`):
  - En desarrollo, Vite reenvía todo lo que empieza con `/api` a `http://localhost:3000`
    (`server.proxy` en `apps/web/vite.config.ts`). El navegador nunca habla directo con el
    puerto 3000.
  - En producción, el hosting de la web tiene que reenviar `/api/*` a la API de la misma forma
    (por ejemplo, un rewrite). Configurarlo es parte del despliegue, fuera de esta HU.
  - La variable `VITE_API_URL` es opcional: si se define (por ejemplo para apuntar a otra
    dirección), el cliente llama ahí en vez de usar rutas relativas.

## Alternativas consideradas

- API en un subdominio propio (`api.ejemplo.com`): obliga a exponer `x-request-id` con
  `exposedHeaders` en CORS, a configurar cookies entre subdominios y a que el navegador haga
  pedidos CORS en cada request.

## Consecuencias

- La cookie de sesión es de primera parte: no hace falta `credentials` especiales del lado del
  navegador más que `fetch(..., { credentials: 'include' })`.
- El back no necesita cambios en CORS (`exposedHeaders`) para esta HU.
- En producción, `BETTER_AUTH_URL` y el callback de Google tienen que apuntar al dominio de la
  web (no al de la API), porque desde afuera "la API" es una ruta de ese mismo dominio.
- Configurar el rewrite de `/api/*` en el hosting de la web queda pendiente del despliegue.
