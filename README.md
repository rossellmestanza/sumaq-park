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

## Preview al compartir en WhatsApp

Configura la URL pública en `.env`:

```env
VITE_SITE_URL=https://tu-dominio.com
```

Así, al compartir el link, WhatsApp muestra **título**, **descripción** e **imagen** (`/og-image.jpg`).

La carta se importa desde `src/data/menu.json`. Las imágenes de cada plato se cargan desde las URLs del catálogo.
