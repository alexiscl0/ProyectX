# Despliegue en Supabase y hosting

Guía para pasar de PostgreSQL local a **Supabase Cloud** y publicar el backend y el frontend.

---

## 1. Crear el proyecto en Supabase

1. Ingresa a <https://supabase.com> y crea una cuenta.
2. Crea un **New project**.
3. Define:
   - Nombre: `parkpro`
   - Región: la más cercana (por ejemplo, `South America (São Paulo)`).
   - Contraseña de base de datos: guárdala en un lugar seguro.
4. Espera a que el proyecto termine de aprovisionarse.

## 2. Obtener la cadena de conexión

En el panel del proyecto:

1. Ve a **Project Settings → Database**.
2. En **Connection string** selecciona **URI**.
3. Copia la cadena, por ejemplo:

```text
postgresql://postgres.abcdefghijklm:[YOUR-PASSWORD]@aws-0-us-east-1.pooler.supabase.com:6543/postgres
```

> Para aplicaciones serverless o con muchas conexiones, usa el **Connection Pooler** (puerto `6543`). Para migraciones, puedes usar la conexión directa (puerto `5432`).

## 3. Configurar el backend

Edita `backend/.env`:

```env
NODE_ENV=production
PORT=5000

DATABASE_URL=postgresql://postgres.abcdefghijklm:TU_PASSWORD@aws-0-us-east-1.pooler.supabase.com:6543/postgres
DB_SSL=true

CORS_ORIGIN=https://alexiscl0.github.io,https://tu-frontend.netlify.app
```

> `DATABASE_URL` tiene prioridad sobre las variables `DB_*`.

## 4. Crear las tablas y datos iniciales

### Opción A — Desde tu computadora

```bash
cd backend
npm install
npm run db:init
```

`init.js` lee `database/schema.sql` y `database/seed.sql` y ejecuta todo contra Supabase.

### Opción B — Desde el SQL Editor de Supabase

1. Abre **SQL Editor**.
2. Pega el contenido de `database/schema.sql` y ejecuta.
3. Pega el contenido de `database/seed.sql` y ejecuta.

## 5. Probar la conexión

```bash
cd backend
npm start
```

Abre:

```text
https://TU-BACKEND.onrender.com/api/estado
```

Debe responder:

```json
{ "estado": "OK", "base_datos": "Conectada" }
```

---

## 6. Publicar el backend

Opciones recomendadas: **Render**, **Railway** o **Fly.io**.

### Render (ejemplo)

1. Sube el proyecto a GitHub.
2. En Render: **New → Web Service**.
3. Conecta el repositorio.
4. Configura:
   - **Root Directory:** `backend`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Environment:** Node
5. Agrega las variables de entorno (`DATABASE_URL`, `DB_SSL`, `CORS_ORIGIN`, `NODE_ENV`).
6. Despliega y copia la URL pública, por ejemplo:

```text
https://parkpro-api.onrender.com
```

## 7. Publicar el frontend

Opciones: **GitHub Pages**, **Netlify** o **Vercel**.

### GitHub Pages

1. En GitHub: **Settings → Pages**.
2. Source: rama `main`, carpeta `/frontend` (o configura un workflow que publique esa carpeta).
3. La URL quedará como:

```text
https://alexiscl0.github.io/ProyectX/
```

### Conectar el frontend con el backend desplegado

Edita `frontend/js/config.js` y define la URL pública del backend:

```js
window.PARKPRO_API_URL = 'https://parkpro-api.onrender.com/api';
```

Ese archivo se carga antes de `api.js` en todas las páginas, por lo que no
necesitas modificar cada HTML.

## 8. Configurar CORS en producción

En el backend desplegado, define:

```env
CORS_ORIGIN=https://alexiscl0.github.io,https://tu-frontend.netlify.app
```

No uses `*` en producción.

## 9. Verificación final

- [ ] `GET /api/estado` responde `OK`.
- [ ] El frontend carga precios desde la API.
- [ ] Registro y login funcionan contra Supabase.
- [ ] Se pueden crear, editar y eliminar vehículos.
- [ ] Se pueden crear, cancelar y eliminar reservas.
- [ ] El panel funciona en móvil.
- [ ] No hay credenciales en GitHub.
- [ ] `.env` está ignorado por Git.

## 10. Problemas frecuentes

| Problema | Causa probable | Solución |
|----------|----------------|----------|
| `password authentication failed` | Contraseña incorrecta en `DATABASE_URL` | Revisa la contraseña de Supabase |
| `self signed certificate` | SSL mal configurado | Define `DB_SSL=true` |
| `CORS policy` | Origen no permitido | Agrega la URL del frontend a `CORS_ORIGIN` |
| `relation "usuarios" does not exist` | No se ejecutó el esquema | Ejecuta `npm run db:init` o el SQL Editor |
| `too many connections` | Pooler no utilizado | Usa el puerto `6543` (pooler) |
