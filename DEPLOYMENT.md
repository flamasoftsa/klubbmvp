# Despliegue de Klubb

## Arquitectura

El repositorio se publica como cuatro proyectos independientes de Vercel. Firebase se mantiene para Authentication y Firestore; Firebase Hosting no se utiliza.

| Proyecto Vercel | Root Directory | Dominio sugerido |
| --- | --- | --- |
| `klubb-web` | `.` | `tudominio.com` |
| `klubb-admin` | `admin-panel` | `admin.tudominio.com` |
| `klubb-organizer` | `organizer-panel` | `organizer.tudominio.com` |
| `klubb-validator` | `validator` | `validator.tudominio.com` |

Todos los proyectos deben utilizar Node.js 22 y el framework Next.js. Cada push a una rama genera un Preview; la rama principal genera Production.

## Creación en Vercel

1. Importar este mismo repositorio cuatro veces desde el panel de Vercel.
2. Asignar a cada proyecto el Root Directory indicado en la tabla.
3. Confirmar que Vercel detecte Next.js y use `npm run build`.
4. Configurar las variables antes del primer despliegue.
5. Proteger los Preview que utilicen datos reales. Lo ideal es crear más adelante un proyecto Firebase separado para staging.

## Variables compartidas del cliente

Estas variables públicas deben existir en los cuatro proyectos:

- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
- `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
- `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
- `NEXT_PUBLIC_FIREBASE_APP_ID`

## Variables por proyecto

### Web pública

- `FIREBASE_SERVICE_ACCOUNT_BASE64` — secreto
- `JWT_SECRET` — secreto compartido con admin y validator
- `SENDGRID_API_KEY` — secreto
- `SENDGRID_FROM_EMAIL`
- `NEXT_PUBLIC_ADMIN_PANEL_URL`
- `NEXT_PUBLIC_ORGANIZER_PANEL_URL`

Las variables `ADMIN_EMAIL`, `ADMIN_PASSWORD` y `ADMIN_DISPLAY_NAME` son solo para el script local de bootstrap y no deben cargarse en Vercel.

### Admin

- `FIREBASE_SERVICE_ACCOUNT_BASE64` — secreto
- `JWT_SECRET` — el mismo valor de la web y validator
- `NEXT_PUBLIC_SITE_URL`

### Organizer

- `FIREBASE_SERVICE_ACCOUNT_BASE64` — secreto

### Validator

- `FIREBASE_SERVICE_ACCOUNT_BASE64` — secreto
- `JWT_SECRET` — el mismo valor de la web y admin

## Reglas operativas

- No copiar archivos `.env.local` al repositorio ni a logs.
- Configurar secretos por separado en Production y Preview.
- Un cambio de variables solo aplica a despliegues nuevos; se debe volver a desplegar.
- Mantener bloqueadas las entradas pagadas hasta completar y certificar Datafast.
- Ejecutar antes de publicar:

```bash
npm run build
npm run build:admin
npm run build:organizer
npm run build:validator
npm run test:rules
```

## Verificación posterior

1. Registro e inicio de sesión en la web.
2. Acceso denegado a paneles con un usuario normal.
3. Acceso correcto de admin, organizer y validator.
4. Compra de una entrada gratuita y generación de PDF.
5. Rechazo de entradas pagadas mientras Datafast esté pendiente.
6. Escaneo único del QR y rechazo del segundo intento.
