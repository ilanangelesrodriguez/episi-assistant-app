# EPISI Assistant App — 2.0

Frontend independiente de Next.js, React y TypeScript, basado en el flujo del repositorio `episi-assistant-app`: barra lateral, chat, sugerencias, Markdown y fuentes. La UI se reconstruyó con CSS propio; no es una copia completa de los componentes HeroUI ni de las páginas secundarias del repositorio original. Usar en una carpeta nueva o rama de integración, no sobrescribir sin revisar.

## Inicio (PowerShell)

Requiere Node.js 22 y el backend 2.0 ejecutándose en puerto 3000.

```powershell
npm install
Copy-Item .env.example .env.local
```

Configura `EPISI_API_ACCESS_KEY` igual a `API_ACCESS_KEY` del backend, deja `EPISI_API_BASE_URL=http://localhost:3000` y `APP_ORIGIN=http://localhost:3001` en local.

```powershell
npm run dev
```

Abre http://localhost:3001. Para producción fija `APP_ORIGIN` al dominio HTTPS exacto y `EPISI_API_BASE_URL` a la URL del backend HTTPS. No uses variables `NEXT_PUBLIC_` para claves. El proxy de Next conserva el token en cookie HttpOnly, SameSite=Lax, Secure en HTTPS, y acepta solicitudes desde cualquier origen mediante CORS, incluyendo preflight OPTIONS. Nunca se conecta directamente a Neon desde el navegador.

## Accesos

- Administrador: inicia con el correo/contraseña del comando `db:admin` del backend. En «Administrar usuarios», crea cuentas, suspende/reactiva y restablece claves. Puede usar el chat normal.
- Usuario: inicia con correo y contraseña temporal; debe cambiarla. Puede consultar su historial desde otros navegadores y dispositivos, crear, renombrar y eliminar chats.
- Invitado: acceso sin registro, historial temporal ligado a cookie, no sincroniza entre dispositivos ni se transfiere al iniciar sesión. Al salir, no se puede recuperar. Límite según backend.

El historial se consulta a PostgreSQL por API; no usa sessionStorage para mensajes ni tokens. No hay sincronización en vivo entre pestañas: recarga o vuelve a seleccionar la conversación. No hay migración de historial anterior. Si Dify no confirma un turno, se muestra un aviso y puede ser necesario crear un chat nuevo.

## Validación

```powershell
npm test
npm run typecheck
npm run build
```

Las pruebas unitarias del proxy se ejecutaron sin dependencias externas. En este entorno no fue posible instalar paquetes de npm; no se comprobó compilación de Next ni el flujo real con Neon/Dify. Revisa los cambios antes de producción. El ZIP no contiene secretos ni node_modules.
