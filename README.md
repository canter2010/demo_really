# Really Style Studio

Base de la aplicación comercial desarrollada con Next.js App Router, React, TypeScript y Tailwind CSS.

## Desarrollo local

Usa Node.js 22.13 o superior y npm. Ejecuta los comandos desde la raíz del repositorio.

```powershell
npm ci
npm run dev
```

Abre [la aplicación local](http://localhost:3000).

## Verificación

```powershell
npm run lint
npm run typecheck
npm run build
npm run start
```

`npm run start` sirve la compilación de producción. Si el servidor de desarrollo sigue activo en el puerto 3000, ciérralo antes de ejecutar este comando.

## Variables de entorno

Copia `.env.example` a `.env.local` cuando dispongas de datos reales. Las variables con prefijo `NEXT_PUBLIC_` son públicas.

| Variable | Uso previsto |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | URL pública completa del sitio, incluido `https://`. |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | Número comercial internacional en dígitos, sin `+` ni espacios. |

## Organización

- `src/app/` contiene las rutas y estilos globales.
- `src/components/` reserva un espacio por módulo, además de los componentes compartidos y de temas.
- `src/config/` centraliza la configuración del sitio.
- `src/data/`, `src/types/`, `src/schemas/`, `src/hooks/` y `src/lib/` alojarán datos, tipos, validaciones, hooks y utilidades.
- `public/` contiene espacios para logotipos, iconos e imágenes.

Los estilos globales enlazan variables CSS con tokens de Tailwind. Botanical Green y Ocean Blue usan los mismos tokens semánticos. El selector parte de la preferencia del sistema y conserva la elección en el navegador. Montserrat y Playfair Display se sirven con next/font. Los SVG de public/logos son provisionales y pueden sustituirse cuando se entregue el logotipo definitivo.

## Preparación para Vercel

Al llegar a la fase de publicación, importa el repositorio de GitHub en Vercel, selecciona Next.js y configura las variables del entorno correspondiente. El comando de compilación es `npm run build`.

## Bloqueo de horarios

El servidor guarda una sola solicitud por fecha y hora de Bolivia. El bloqueo se realiza al abrir WhatsApp desde la revisión y se mantiene aunque el cliente cierre WhatsApp. Solo se guardan el horario y un identificador técnico para permitir reintentos. El estudio confirma la cita por WhatsApp.

En desarrollo y servidores con disco persistente se usa SQLite en `.studio-data/appointments.sqlite`. En Vercel, configura `DATABASE_URL` con PostgreSQL persistente y permisos de creación de tablas. Todas las instancias deben usar la misma base.