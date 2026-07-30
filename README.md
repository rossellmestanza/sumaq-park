# Sumaq Park · Carta digital

Menú digital **instalable (PWA)** de **Sumaq Park** (Huancayo), en español, con precios en soles (S/) y pedidos por WhatsApp.

## Desarrollo

```bash
npm install
npm run dev
```

## Producción

```bash
npm run build
npm run preview
```

## PWA e instalación

La app se puede instalar en el celular (Añadir a pantalla de inicio). Usa el logo de Sumaq Park como icono.

## Panel admin

Abre `/admin` para editar precios, URLs de imagen, agregar o eliminar platos.

Credenciales por defecto:

- Usuario: `sumaq`
- Contraseña: `ParkAdmin26`

### Cómo se guarda en el código

- **En local (`npm run dev`)**: al pulsar “Guardar” se escribe `src/data/menu.json`.
- **En Vercel**: necesita un `GITHUB_TOKEN` (permiso `repo` o contents:write). El panel hace commit a GitHub y Vercel redeploya.

Variables en Vercel → Settings → Environment Variables:

```env
ADMIN_USER=sumaq
ADMIN_PASS=ParkAdmin26
ADMIN_SECRET=cambia-este-secreto
GITHUB_TOKEN=ghp_xxx
GITHUB_OWNER=rossellmestanza
GITHUB_REPO=sumaq-park
```

## Preview al compartir en WhatsApp

Las meta tags apuntan a `https://sumaq-park.vercel.app/og-image.jpg`.

La carta se importa desde `src/data/menu.json`.
