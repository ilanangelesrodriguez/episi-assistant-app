# Guía de colaboración

## Cambios claros y fáciles de mantener

- Usa dos espacios de indentación y un formato consistente.
- Divide el código en líneas legibles y separa los bloques relacionados.
- Conserva el comportamiento al realizar cambios de formato.
- Mantén la documentación en español, breve y alineada con el código.
- No publiques secretos ni incluyas archivos `.env.local` en los commits.
- Respeta los cambios existentes del usuario.

## Verificación

Ejecuta `npm test` y `npm run typecheck` después de modificar código.
Para cambios de configuración o integración, comprueba también `npm run build`.

## Next.js

Consulta la documentación local indicada abajo antes de modificar código de Next.js.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
