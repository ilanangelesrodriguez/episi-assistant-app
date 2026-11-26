# EPISI Assistant · App

Interfaz conversacional de orientación administrativa y académica para estudiantes y egresados de EPISI — Universidad Nacional del Santa. Basada en la plantilla Next.js del repositorio `ilanangelesrodriguez/episi-assistant-app` y en el contrato de `episi-assistant-api` entregado anteriormente.

## Stack

- Next.js App Router + React 19 + TypeScript.
- HeroUI React y estilos **3.2.8**, Tailwind CSS 4.3.5 (conserva las versiones del repositorio), React Icons, Framer Motion.
- Markdown seguro con react-markdown y remark-gfm: sin HTML crudo ni imágenes remotas de la respuesta.
- Tema claro/oscuro, diseño adaptable, historial por pestaña, citas por documento, copiado, reintento manual, cancelación de la espera y accesibilidad de teclado.

No requiere HeroUI Pro ni `HeroUIProvider` de v2. Framer Motion se utiliza únicamente para animaciones de entrada suaves y respeta la preferencia de movimiento reducido. No simula streaming: el backend Express utiliza `blocking`.

## Inicio local

Requiere Node.js 22.x, npm y el backend Express desplegado o ejecutándose localmente. Usa npm de forma consistente; no mezcles lockfiles de pnpm/yarn.

1. Instala dependencias: `npm install`.
2. Copia `.env.example` a `.env.local` (`Copy-Item .env.example .env.local` en PowerShell).
3. Configura las tres variables privadas:

```dotenv
EPISI_API_BASE_URL=http://localhost:3000
EPISI_API_ACCESS_KEY=valor_de_API_ACCESS_KEY_de_express
EPISI_DEMO_CODE=un_codigo_independiente_de_al_menos_16_caracteres
```

Para un código aleatorio, ejecuta `node -e "console.log(require('node:crypto').randomBytes(16).toString('hex'))"`. No reutilices la clave del backend como código de demostración. No pongas secretos en variables `NEXT_PUBLIC_*` ni en Git.

4. Con Express ejecutándose en el puerto 3000, inicia `npm run dev -- --port 3001` y abre http://localhost:3001. Introduce `EPISI_DEMO_CODE` en el formulario de acceso.
5. Ejecuta `npm test`, `npm run typecheck` y `npm run build`. La compilación no requiere credenciales reales. Si cambias las variables de entorno, reinicia el servidor.

Si Express ya está en Vercel, cambia `EPISI_API_BASE_URL` por su dominio HTTPS real, sin ruta `/api/v1/chat/messages`. Si el backend tiene protección de despliegue de Vercel, asegúrate de que el proxy pueda alcanzarlo (no desactives controles de seguridad sin evaluar el acceso). Como la comunicación con Express se realiza desde el servidor, no hace falta habilitar CORS para el frontend.

## Contrato e integración

```text
Navegador → POST /api/chat (Next.js, mismo origen)
           → POST /api/v1/chat/messages (Express, Bearer privado)
           → POST /v1/chat-messages (Dify) → Gemini + RAG
```

La primera petición envía `{"query":"¿Cómo reservo mi matrícula?"}`. El backend devuelve `success`, `data.answer`, `data.messageId`, `data.conversationId`, `data.sessionToken`, `data.sources`, `data.createdAt`, y opcionalmente `requestId`. La siguiente consulta conserva `conversationId` y `sessionToken` dentro de la conversación correspondiente. El proxy no reenvía campos adicionales ni mensajes internos del proveedor. No se inventan referencias. Los chips indican **documentos recuperados**, no una comprobación de cada afirmación.

`POST /api/access` valida el código de demostración. `POST /api/chat` lo verifica nuevamente para cada solicitud. Se usa una cabecera de mismo origen; no se habilita CORS ni se envían al navegador la clave de Express, Dify o Gemini. El código de demostración es visible para quien lo usa; no equivale a autenticación de usuarios. El código queda solo en memoria hasta cerrar o recargar la página. El historial y los tokens de conversación se conservan en sessionStorage de la pestaña (máximo 20 conversaciones), no en una base de datos. Salir limpia el historial local. Eliminar una conversación NO borra registros en Dify. No ingreses datos personales. Detener interrumpe la espera del navegador, no garantiza cancelar el procesamiento remoto. Reintentar puede duplicar una consulta ya procesada por el servidor; no hay reintentos automáticos.

## Subir al repositorio existente

El repositorio ya tiene una plantilla; este ZIP es un reemplazo completo de esa plantilla, no un segundo proyecto anidado. No se hicieron cambios remotos. Si ya tienes trabajo adicional, guárdalo antes de reemplazar archivos. Una forma segura de empezar es clonar y crear una rama:

```bash
git clone https://github.com/ilanangelesrodriguez/episi-assistant-app.git
cd episi-assistant-app
git switch -c feat/episi-chat
```

Si el repositorio sigue siendo solo la plantilla, ejecuta `git rm -r .` dentro del clon (elimina archivos rastreados, no `.git`; no ejecutes si hay cambios que quieres conservar). Copia **el contenido interior** de la carpeta del ZIP al clon. Si tienes cambios propios, integra manualmente en vez de ejecutar el borrado. No copies `.git` ni `node_modules`. Instala, prueba y genera `package-lock.json`.

```bash
git add .
git status
git commit -m "feat: implement EPISI conversational frontend"
git push -u origin feat/episi-chat
```

Verifica que `.env.local` no aparezca en `git status`. Abre un pull request a `main` y revisa los cambios. El archivo LICENSE preserva el de la plantilla existente.

## Vercel

Importa `episi-assistant-app` desde GitHub. Framework **Next.js**, Node.js 22.x, Root Directory `./`, build y output predeterminados. No uses Static Export: se necesitan Route Handlers. Configura en Settings → Environment Variables:

- `EPISI_API_BASE_URL`: dominio real de Express.
- `EPISI_API_ACCESS_KEY`: misma clave configurada en Express (`API_ACCESS_KEY`).
- `EPISI_DEMO_CODE`: código independiente, aleatorio y de mínimo 16 caracteres.

Despliega y entra con el código. El proxy declara `maxDuration=75` y timeout HTTP de 60s, por encima del timeout de Dify configurado anteriormente (50s). Confirma que ambas funciones de Vercel permiten esa duración; si cambias los tiempos, alínea toda la cadena.

## Seguridad antes de apertura institucional

Esta versión es una **demostración de acceso restringido**, no una plataforma pública de producción. Protege el código de acceso, rota sus valores, configura límites de solicitudes distribuidos en Vercel Firewall/otro gateway para `/api/access` y `/api/chat`, y conserva las claves del backend en el servidor. Considera autenticación institucional y una política de privacidad y retención antes de atender a estudiantes reales. No hay rate limiting distribuido implementado en el código. La cuota gratuita de Gemini puede agotarse; el proxy devuelve un error 429 y no reintenta automáticamente. La aplicación web pública de Dify tiene sus propias configuraciones de acceso.

## Pruebas

`npm test` ejecuta pruebas unitarias de configuración, acceso, contrato, sesión, errores, filtrado de respuesta y tamaño de solicitudes usando un proveedor HTTP simulado; no llama a Dify. El entorno de generación no tiene acceso al registro npm, por lo que no se ejecutaron instalación, build, verificación real de tipos de HeroUI, ni pruebas visuales/HTTP del navegador. Verifica las versiones de tu plantilla si tu registro npm no las ofrece. Antes de desplegar, comprueba estas acciones:

- Código incorrecto → acceso denegado. Código correcto → chat.
- Consulta de inasistencias → respuesta real y fuentes, cuando Dify las devuelve.
- Consulta de seguimiento → misma conversación y token.
- Nueva conversación → sesión independiente.
- Tema oscuro, navegación por teclado, vista móvil y zoom al 200%.
- Error 429/timeout → aviso claro; sin respuesta fabricada.
- Salir → historial local eliminado y código solicitado nuevamente.

Documentación: https://heroui.com/en/docs/react/components · https://nextjs.org/docs · https://vercel.com/docs
