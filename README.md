# Sumaq Park · Carta digital

Menú digital **instalable (PWA)** con pedidos por WhatsApp y panel admin con **MongoDB Atlas**.

## Desarrollo

```bash
npm install
npm run dev
```

## MongoDB Atlas (configuración)

1. En [MongoDB Atlas](https://cloud.mongodb.com), abre tu clúster y pulsa **Conectar**.
2. Elige **Drivers** → copia la cadena de conexión.
3. Crea un usuario de base de datos (Database Access).
4. En **Network Access**, agrega `0.0.0.0/0` (permite Vercel) o la IP de tu PC para pruebas.
5. Pega la URI en `.env`:

```env
MONGODB_URI=mongodb+srv://usuario:password@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
MONGODB_DB=sumaqpark
```

6. Carga la carta inicial:

```bash
npm run seed:mongo
```

## Vercel (producción)

En **Settings → Environment Variables** agrega:

```env
MONGODB_URI=...
MONGODB_DB=sumaqpark
ADMIN_USER=sumaq
ADMIN_PASS=ParkAdmin26
ADMIN_SECRET=cambia-este-secreto
```

Luego ejecuta `npm run seed:mongo` una vez desde tu PC (con la misma URI) o sube la carta desde `/admin`.

## Panel admin

- URL: `/admin`
- Usuario: `sumaq`
- Contraseña: `ParkAdmin26`

Edita precios, URLs de imagen, agrega o elimina platos. Al guardar, se actualiza **MongoDB** y la carta cambia al instante (sin redeploy).

## Producción

```bash
npm run build
npm run preview
```
