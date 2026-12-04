# ParkPro — Sistema de Estacionamiento

Aplicación web **full stack** para gestionar el estacionamiento de vehículos: registro de usuarios, administración de vehículos, reservas por modalidad (diario, mensual, anual) y consulta de tarifas.

> Proyecto Integrador — Curso **Introducción al Desarrollo Web (IDWEB)** · Temas 16 y 17: Integración, pruebas, despliegue y proyecto final.

---

## 1. Nombre del proyecto

**ParkPro**

## 2. Integrantes

- Calcina Layme Alexis Steven
- Hallasi Cusi Misael Santiago

**Grupo:** PSP

## 3. Problema que resuelve

Los estacionamientos suelen gestionar sus reservas y tarifas de forma manual, lo que genera errores de cobro, duplicidad de vehículos y pérdida de información. ParkPro centraliza en una base de datos PostgreSQL los usuarios, sus vehículos, las tarifas y las reservas, y expone una API REST para que el frontend consulte y actualice la información en tiempo real.

## 4. Funcionalidades

- Registro e inicio de sesión de usuarios con contraseña cifrada (bcrypt).
- CRUD de **usuarios** (API).
- CRUD de **vehículos** por usuario.
- CRUD de **reservas** con cálculo automático del precio total: la tarifa (diaria, mensual o anual) se multiplica por los periodos completos de la reserva.
- Cancelación de reservas (cambio de estado) sin borrar el historial.
- CRUD de **precios/tarifas** (rol administrador).
- **Panel de administración** con Bootstrap: gestión de usuarios, vehículos, reservas y precios de todo el sistema, con búsqueda, filtros y resumen de ingresos.
- Panel de usuario con Bootstrap: resumen, tablas, modales, mensajes de error y **resumen de precio en vivo** (tarifa × días, meses o años) al crear o editar una reserva.
- **Página principal rediseñada:** hero original con logo animado, sección "Somos ParkPro" con cifras animadas, seis ventajas con iconos, tarjetas de modalidades con precios dinámicos, guía de tres pasos, CTA final y footer completo.
- Páginas públicas de **modalidades**, **preguntas frecuentes** y **contacto** rediseñadas con el mismo lenguaje visual: tarjetas de vidrio, navegación responsive, buscador de preguntas y acordeón accesible.
- **Contacto con agentes disponibles:** tarjetas de agentes con estado en vivo (disponible, en llamada o fuera de línea), especialidad y tiempo de respuesta. Al elegir un agente, el formulario lo adjunta automáticamente a la solicitud.
- **Flujo de selección de plan:** Modalidades → registro o login → reserva con la modalidad y las fechas ya sugeridas.
- Precios dinámicos en las páginas públicas mediante `fetch()`.
- Validación en cuatro niveles: HTML, JavaScript, backend y PostgreSQL.
- Manejo centralizado de errores HTTP (400, 401, 403, 404, 409, 500).

## 5. Tecnologías utilizadas

| Capa | Tecnologías |
|------|-------------|
| Frontend | HTML5, CSS3, **Bootstrap 5**, JavaScript, DOM, Fetch API |
| Backend | **Node.js**, **Express**, arquitectura por capas |
| Base de datos | **PostgreSQL** (local y/o Supabase) |
| Seguridad | Variables de entorno (`dotenv`), bcrypt, CORS configurado |
| Herramientas | Git, GitHub, Postman / Thunder Client, npm |

## 6. Arquitectura

```text
┌─────────────────────────────────────────────┐
│                 FRONTEND                    │
│  HTML5 + CSS3 + Bootstrap + JavaScript      │
│  DOM + Fetch API                            │
└──────────────────────┬──────────────────────┘
                       │ HTTP / JSON
                       ▼
┌─────────────────────────────────────────────┐
│                  BACKEND                    │
│  Node.js + Express                          │
│                                             │
│  Routes → Controllers → Services → Repos    │
│  Middlewares: CORS, errores, logger         │
└──────────────────────┬──────────────────────┘
                       │ SQL
                       ▼
┌─────────────────────────────────────────────┐
│               POSTGRESQL                    │
│  usuarios · vehiculos · precios · reservas  │
│  PK · FK · UNIQUE · CHECK · índices         │
└──────────────────────┬──────────────────────┘
                       ▼
                  SUPABASE CLOUD
```

El frontend **nunca** se conecta directamente a PostgreSQL: siempre pasa por la API REST.

## 7. Modelo de datos

### Relaciones

```text
usuarios 1 ──── N vehiculos
usuarios 1 ──── N reservas
vehiculos 1 ─── N reservas
precios 1 ───── N reservas   (tipo_espacio + modalidad)
```

### Tablas

| Tabla | Campos principales | Restricciones |
|-------|--------------------|---------------|
| `usuarios` | id, nombre, email, password, telefono, rol | PK, email UNIQUE, CHECK de email/rol/nombre |
| `vehiculos` | id, usuario_id, tipo, marca, modelo, placa, color | PK, FK → usuarios, placa UNIQUE, CHECK tipo |
| `precios` | id, tipo_vehiculo, modalidad, precio | PK, UNIQUE(tipo, modalidad), CHECK precio ≥ 0 |
| `reservas` | id, codigo, usuario_id, vehiculo_id, tipo_espacio, modalidad, fechas, precio, estado | PK, FK → usuarios/vehiculos/precios, UNIQUE(codigo), CHECK fechas/estado/precio |

El esquema completo está en [`database/schema.sql`](database/schema.sql) y los datos iniciales en [`database/seed.sql`](database/seed.sql).

## 8. Estructura del proyecto

```text
ProyectX/
├── frontend/
│   ├── index.html
│   ├── login.html
│   ├── registro.html
│   ├── dashboard.html
│   ├── admin.html
│   ├── promos.html
│   ├── preguntas.html
│   ├── contacto.html
│   ├── css/
│   ├── js/
│   ├── img/
│   └── Font/
│
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── database/
│   │   ├── middlewares/
│   │   ├── repositories/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── utils/
│   │   └── app.js
│   ├── .env.example
│   └── package.json
│
├── database/
│   ├── schema.sql
│   └── seed.sql
│
├── docs/
│   ├── API.md
│   ├── PRUEBAS.md
│   └── SUPABASE.md
│
├── .gitignore
└── README.md
```

## 9. Instalación

### Requisitos

- Node.js 18 o superior
- PostgreSQL 14 o superior (o un proyecto en Supabase)
- Git

### Pasos

```bash
git clone https://github.com/alexiscl0/ProyectX.git
cd ProyectX/backend
npm install
```

## 10. Configuración

Copia el archivo de ejemplo y completa tus credenciales:

```bash
cd backend
cp .env.example .env
```

Ejemplo para PostgreSQL local:

```env
NODE_ENV=development
PORT=5000

DB_HOST=localhost
DB_PORT=5432
DB_NAME=parkpro
DB_USER=postgres
DB_PASSWORD=tu_password
DB_SSL=false

CORS_ORIGIN=http://localhost:5500,http://127.0.0.1:5500,null
```

> ⚠️ El archivo `.env` está en `.gitignore`. **Nunca** subas credenciales a GitHub.

### Crear la base de datos y cargar datos iniciales

```bash
cd backend
npm run db:init
```

Esto ejecuta `database/schema.sql` y `database/seed.sql`, y crea usuarios de demostración:

| Rol | Correo | Contraseña |
|-----|--------|------------|
| Cliente | `demo@parkpro.com` | `demo123` |
| Admin | `admin@parkpro.com` | `admin123` |

## 11. Ejecución

### Backend

```bash
cd backend
npm run dev     # con recarga automática
# o
npm start
```

La API queda disponible en `http://localhost:5000`.

Verifica el estado:

```bash
curl http://localhost:5000/api/estado
```

### Frontend

Abre el frontend con un servidor local (no uses `file://` para evitar problemas de CORS):

```bash
cd frontend
python3 -m http.server 5500
```

Luego visita `http://localhost:5500`.

> También puedes usar la extensión **Live Server** de VS Code en el puerto 5500.

### Paneles según el rol

| Rol | Página | Qué puede hacer |
|-----|--------|-----------------|
| Cliente | `dashboard.html` | Gestionar sus propios vehículos y reservas |
| Administrador | `admin.html` | Gestionar usuarios, todos los vehículos, todas las reservas y las tarifas |

Al iniciar sesión, el sistema redirige automáticamente al panel correspondiente.
El administrador también puede entrar a `admin.html` desde el enlace **Panel admin**
de la barra de navegación.

## 12. Endpoints de la API

Base: `http://localhost:5000/api`

### Autenticación

| Método | Ruta | Descripción |
|--------|------|-------------|
| POST | `/auth/registro` | Registrar usuario |
| POST | `/auth/login` | Iniciar sesión |
| GET | `/auth/perfil/:id` | Obtener perfil público |

### Usuarios

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/usuarios` | Listar usuarios |
| GET | `/usuarios/:id` | Obtener usuario |
| POST | `/usuarios` | Crear usuario |
| PUT / PATCH | `/usuarios/:id` | Actualizar usuario |
| DELETE | `/usuarios/:id` | Eliminar usuario |

### Vehículos

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/vehiculos?usuario_id=1` | Listar (filtro opcional) |
| GET | `/vehiculos/:id` | Obtener vehículo |
| POST | `/vehiculos` | Crear vehículo |
| PUT / PATCH | `/vehiculos/:id` | Actualizar vehículo |
| DELETE | `/vehiculos/:id` | Eliminar vehículo |

### Reservas

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/reservas?usuario_id=1&estado=activa` | Listar con filtros |
| GET | `/reservas/:id` | Obtener reserva |
| POST | `/reservas` | Crear reserva (precio automático) |
| PUT / PATCH | `/reservas/:id` | Actualizar reserva o estado |
| DELETE | `/reservas/:id` | Eliminar reserva |

**Cálculo del precio:** el backend toma la tarifa de la tabla `precios` según `tipo_vehiculo` y `modalidad` y la multiplica por los periodos completos de la reserva:

| Modalidad | Periodo | Ejemplo |
|-----------|---------|---------|
| Diario | 1 día | 5 días × S/ 10 = S/ 50 |
| Mensual | 30 días | 60 días → 2 meses × S/ 150 = S/ 300 |
| Anual | 365 días | 730 días → 2 años × S/ 1500 = S/ 3000 |

Una reserva que no completa un periodo paga como mínimo un periodo. Para evitar cobros extra por diferencias de calendario (meses de 31 días o años bisiestos), se tolera **un día de gracia** antes de sumar otro periodo. El precio nunca se toma del cliente: se recalcula en el backend al crear o actualizar la reserva. En **Mi panel** el modal muestra la tarifa, la duración y el total estimado en vivo antes de guardar.

### Precios

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/precios` | Listar tarifas |
| GET | `/precios/:id` | Obtener tarifa |
| POST | `/precios` | Crear tarifa (admin) |
| PUT / PATCH | `/precios/:id` | Actualizar tarifa (admin) |
| DELETE | `/precios/:id` | Eliminar tarifa (admin) |

### Salud

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/api/estado` | Estado del servidor y la base de datos |

Ejemplos completos en [`docs/API.md`](docs/API.md).

## 13. Pruebas

- Pruebas funcionales y casos límite: [`docs/PRUEBAS.md`](docs/PRUEBAS.md)
- Pruebas de API con Postman/Thunder Client.
- Pruebas de interfaz en desktop, tablet y móvil.
- Pruebas de accesibilidad: `alt`, `label`, navegación por teclado, contraste y jerarquía de encabezados.

## 14. Capturas de pantalla

> Agrega aquí las capturas del proyecto:
>
> - `docs/capturas/inicio.png`
> - `docs/capturas/login.png`
> - `docs/capturas/dashboard.png`
> - `docs/capturas/api-postman.png`

## 15. URL de la aplicación desplegada

- Frontend: _pendiente de publicar (GitHub Pages / Netlify / Vercel)_
- Backend: _pendiente de publicar (Render / Railway / Fly.io)_
- Base de datos: _Supabase Cloud_

Instrucciones de despliegue en [`docs/SUPABASE.md`](docs/SUPABASE.md).

## 16. Checklist antes del despliegue

### Código
- [x] La aplicación funciona localmente.
- [x] No hay errores de JavaScript en consola.
- [x] Las rutas REST funcionan.
- [x] El CRUD funciona.

### Base de datos
- [x] Tablas creadas con PK/FK.
- [x] Restricciones `UNIQUE`, `CHECK` e índices.
- [x] Datos iniciales cargados.
- [ ] Conexión de producción configurada (Supabase).

### Seguridad
- [x] `.env` fuera de Git.
- [x] Credenciales fuera del código.
- [x] CORS configurado por orígenes.
- [x] Validación en backend y base de datos.
- [x] Contraseñas cifradas con bcrypt.

### Frontend
- [x] Diseño responsive.
- [x] Formularios con validación.
- [x] Mensajes de error visibles.
- [ ] Enlaces sociales reales (actualmente `#`).

## 17. Flujo de trabajo con Git

```bash
git init
git add .
git commit -m "Inicialización del proyecto"

git add .
git commit -m "Migración del backend a Node.js + Express"

git add .
git commit -m "Modelo PostgreSQL con PK, FK y restricciones"

git add .
git commit -m "Implementación de API REST y CRUD"

git add .
git commit -m "Integración Frontend con Fetch API y Bootstrap"

git add .
git commit -m "Documentación y preparación para despliegue"
```

## 18. Nota sobre la versión anterior

La versión inicial del proyecto usaba **Python + Flask + MySQL**. Esa versión fue reemplazada por completo y retirada del repositorio. La versión activa y evaluable es la de **Node.js + Express + PostgreSQL**.

## 19. Limitaciones y mejoras futuras

- **Autorización en el backend:** el rol `admin` se usa para mostrar/ocultar acciones en el dashboard, pero la API todavía no valida tokens JWT. Como siguiente paso se recomienda implementar autenticación con JWT y middlewares de autorización por rol.
- **Disponibilidad de espacios:** las reservas no verifican solapamientos de fechas por espacio físico; se puede agregar una consulta de traslape.
- **Pruebas automatizadas:** se pueden agregar pruebas con `node:test` + Supertest o Jest.
- **Enlaces sociales:** reemplazar los `href="#"` por las cuentas reales del proyecto.
- **Capturas de pantalla:** completar la carpeta [`docs/capturas`](docs/capturas).
- **Paginación:** agregar `limit`/`offset` a los listados cuando el volumen de datos crezca.
