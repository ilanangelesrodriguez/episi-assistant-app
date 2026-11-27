<div align="center">

# 🎓 EPISI Assistant

### Tu asistente académico, en un solo lugar.

Consultas claras · Fuentes a la vista · Conversaciones organizadas

![Next.js 16](https://img.shields.io/badge/Next.js-16-111827?style=for-the-badge&logo=nextdotjs)
![React 19](https://img.shields.io/badge/React-19-149ECA?style=for-the-badge&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![HeroUI](https://img.shields.io/badge/HeroUI-7828C8?style=for-the-badge)

**[Empezar](#-inicio-rápido) · [Accesos](#-un-acceso-para-cada-perfil) · [Comandos](#-comandos-del-día-a-día) · [Producción](#-listo-para-producción)**

</div>

---

## ✨ ¿Qué puedes hacer?

| 💬 Consulta                          | 📚 Comprende                                       | 🗂️ Organiza                         |
| :----------------------------------- | :------------------------------------------------- | :---------------------------------- |
| Conversa con el asistente académico. | Lee respuestas en Markdown y consulta sus fuentes. | Crea, renombra y elimina tus chats. |

## 🚀 Inicio rápido

> **Antes de empezar:** instala **Node.js 22** y ejecuta el **backend EPISI 2.0** en el puerto `3000`.

### ① Instala

```powershell
npm install
Copy-Item .env.example .env.local
```

### ② Configura

Completa estos valores en `.env.local`:

| Variable               | Valor local                                                     |
| :--------------------- | :-------------------------------------------------------------- |
| `EPISI_API_BASE_URL`   | `http://localhost:3000`                                         |
| `EPISI_API_ACCESS_KEY` | La misma `API_ACCESS_KEY` del backend; mínimo **32 caracteres** |
| `APP_ORIGIN`           | `http://localhost:3001`                                         |

### ③ Inicia

```powershell
npm run dev
```

**Abre tu asistente → [localhost:3001](http://localhost:3001)**

---

## 👥 Un acceso para cada perfil

| Perfil               | ¿Qué incluye?                                                                      | Primer acceso                                                                              |
| :------------------- | :--------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------- |
| 🛡️ **Administrador** | Chat y gestión de usuarios: crear, suspender, reactivar y restablecer contraseñas. | Cuenta creada con `db:admin` en el backend.                                                |
| 🎓 **Usuario**       | Chat e historial disponible entre dispositivos.                                    | Cambia tu contraseña temporal al ingresar.                                                 |
| 👋 **Invitado**      | Chat sin registro e historial temporal asociado a su cookie.                       | Entra como invitado. El historial se pierde al salir y no se transfiere al iniciar sesión. |

> [!NOTE]
> Para actualizar el historial entre pestañas, recarga o selecciona otra vez la conversación. Si una respuesta no se confirma, actualiza el historial antes de reenviar; puede ser necesario crear otro chat.

## 🛠️ Comandos del día a día

| Quiero…                            | Comando             |
| :--------------------------------- | :------------------ |
| 💻 Desarrollar en el puerto `3001` | `npm run dev`       |
| 🧪 Ejecutar las pruebas del proxy  | `npm test`          |
| 🔎 Revisar los tipos               | `npm run typecheck` |
| 📦 Compilar para producción        | `npm run build`     |
| ▶️ Iniciar la versión compilada    | `npm start`         |

## 🗂️ Encuentra lo que necesitas

```text
episi-assistant-app/
├── app/          Páginas, layouts y rutas API
├── components/   Chat, administración e interfaz
├── config/       Configuración del sitio y fuentes
├── lib/          Cliente API, tipos y lógica del proxy
├── styles/       Estilos compartidos
├── tests/        Pruebas del proxy
└── public/       Recursos estáticos
```

---

## 🔐 Listo para producción

- **Dominios:** configura `APP_ORIGIN` con el dominio HTTPS exacto y `EPISI_API_BASE_URL` con la URL HTTPS del backend.
- **Secretos:** guarda las claves en el servidor, sin el prefijo `NEXT_PUBLIC_`.
- **Sesión:** el proxy usa una cookie `HttpOnly`, `SameSite=Lax` y `Secure` en HTTPS.
- **Datos:** el navegador consulta el proxy de Next.js; el backend accede a PostgreSQL y Dify.

<details>
<summary><strong>⚙️ Rutas adicionales de demostración</strong></summary>

Las rutas `/api/access` y `/api/chat` requieren `EPISI_DEMO_CODE`: mínimo **16 caracteres** y diferente de la clave API.

El chat principal utiliza `/api/episi`.

</details>

---

<div align="center">

**EPISI Assistant** · Consultar. Comprender. Continuar.

[Volver arriba ↑](#-episi-assistant)

</div>
