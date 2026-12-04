# ParkPro API — Documentación

Base URL local: `http://localhost:5000/api`

Todas las peticiones y respuestas usan `Content-Type: application/json`.

---

## 1. Autenticación

### POST `/auth/registro`

```json
{
  "nombre": "Alexis Calcina",
  "email": "alexis@example.com",
  "password": "secreto123",
  "telefono": "999888777"
}
```

Respuesta `201 Created`:

```json
{
  "mensaje": "Usuario registrado exitosamente",
  "usuario": {
    "id": 3,
    "nombre": "Alexis Calcina",
    "email": "alexis@example.com",
    "telefono": "999888777",
    "rol": "cliente",
    "fecha_registro": "2026-12-04T15:00:00.000Z"
  }
}
```

Errores:

| Código | Caso |
|--------|------|
| 400 | Faltan campos, email inválido o contraseña corta |
| 409 | El email ya está registrado |

### POST `/auth/login`

```json
{
  "email": "demo@parkpro.com",
  "password": "demo123"
}
```

Respuesta `200 OK`:

```json
{
  "mensaje": "Login exitoso",
  "usuario": {
    "id": 1,
    "nombre": "Usuario Demo",
    "email": "demo@parkpro.com",
    "telefono": "999111222",
    "rol": "cliente",
    "fecha_registro": "2026-12-04T15:00:00.000Z"
  }
}
```

Error `401 Unauthorized`:

```json
{ "error": "Credenciales incorrectas" }
```

---

## 2. Usuarios

### GET `/usuarios`

```json
{
  "usuarios": [
    { "id": 1, "nombre": "Usuario Demo", "email": "demo@parkpro.com", "rol": "cliente" }
  ]
}
```

### GET `/usuarios/:id`

```json
{
  "usuario": { "id": 1, "nombre": "Usuario Demo", "email": "demo@parkpro.com" }
}
```

### POST `/usuarios`

```json
{
  "nombre": "Nuevo Usuario",
  "email": "nuevo@example.com",
  "password": "clave123",
  "telefono": "999000111",
  "rol": "cliente"
}
```

### PUT / PATCH `/usuarios/:id`

```json
{
  "nombre": "Nombre Actualizado",
  "telefono": "988777666"
}
```

### DELETE `/usuarios/:id`

```json
{
  "mensaje": "Usuario eliminado exitosamente",
  "usuario": { "id": 3, "nombre": "Nuevo Usuario", "email": "nuevo@example.com" }
}
```

> El **panel de administración** (`frontend/admin.html`) usa `GET /usuarios`,
> `GET /vehiculos` y `GET /reservas` sin filtros para listar todo el sistema.
> También permite crear usuarios con `rol: "admin"` y cambiar contraseñas
> enviando `password` en el `PUT`.

---

## 3. Vehículos

### GET `/vehiculos?usuario_id=1`

```json
{
  "vehiculos": [
    {
      "id": 1,
      "usuario_id": 1,
      "tipo": "auto",
      "marca": "Toyota",
      "modelo": "Corolla",
      "placa": "DEMO-123",
      "color": "Blanco"
    }
  ]
}
```

### POST `/vehiculos`

```json
{
  "usuario_id": 1,
  "tipo": "auto",
  "marca": "Toyota",
  "modelo": "Corolla",
  "placa": "ABC-123",
  "color": "Blanco"
}
```

Respuesta `201 Created`:

```json
{
  "mensaje": "Vehículo agregado exitosamente",
  "vehiculo": {
    "id": 2,
    "usuario_id": 1,
    "tipo": "auto",
    "marca": "Toyota",
    "modelo": "Corolla",
    "placa": "ABC-123",
    "color": "Blanco"
  }
}
```

Errores:

| Código | Caso |
|--------|------|
| 400 | Tipo inválido, campos faltantes o vehículo de otro usuario |
| 404 | Usuario no encontrado |
| 409 | Placa duplicada |

### PUT / PATCH `/vehiculos/:id`

```json
{
  "color": "Rojo",
  "modelo": "Corolla Cross"
}
```

### DELETE `/vehiculos/:id`

Elimina el vehículo y, por `ON DELETE CASCADE`, sus reservas.

---

## 4. Reservas

### GET `/reservas?usuario_id=1&estado=activa`

```json
{
  "reservas": [
    {
      "id": 1,
      "codigo": "PKP-DEMO01",
      "usuario_id": 1,
      "vehiculo_id": 1,
      "tipo_espacio": "auto",
      "modalidad": "mensual",
      "fecha_inicio": "2026-12-04",
      "fecha_fin": "2027-01-04",
      "precio": "200.00",
      "estado": "activa",
      "notas": "Reserva de demostración",
      "marca": "Toyota",
      "modelo": "Corolla",
      "placa": "DEMO-123"
    }
  ]
}
```

### POST `/reservas`

```json
{
  "usuario_id": 1,
  "vehiculo_id": 1,
  "tipo_espacio": "auto",
  "modalidad": "diario",
  "fecha_inicio": "2026-12-10",
  "fecha_fin": "2026-12-12",
  "notas": "Espacio techado"
}
```

El backend busca el precio en la tabla `precios`; **el cliente no envía el precio**.

Respuesta `201 Created`:

```json
{
  "mensaje": "Reserva creada exitosamente",
  "reserva": {
    "id": 2,
    "codigo": "PKP-48213",
    "precio": "10.00",
    "estado": "activa"
  }
}
```

Errores:

| Código | Caso |
|--------|------|
| 400 | Fechas inválidas, fecha fin menor que inicio, vehículo de otro usuario |
| 404 | Usuario, vehículo o precio no encontrado |

### PATCH `/reservas/:id` (cancelar)

```json
{ "estado": "cancelada" }
```

### PUT `/reservas/:id` (actualizar)

```json
{
  "modalidad": "mensual",
  "fecha_fin": "2027-01-10"
}
```

### DELETE `/reservas/:id`

```json
{
  "mensaje": "Reserva eliminada exitosamente",
  "reserva": { "id": 2, "codigo": "PKP-48213" }
}
```

---

## 5. Precios

### GET `/precios`

```json
{
  "precios": [
    { "id": 1, "tipo_vehiculo": "auto", "modalidad": "diario", "precio": "10.00" },
    { "id": 2, "tipo_vehiculo": "auto", "modalidad": "mensual", "precio": "200.00" }
  ]
}
```

### POST `/precios` (rol admin)

```json
{
  "tipo_vehiculo": "auto",
  "modalidad": "diario",
  "precio": 12.5
}
```

Errores:

| Código | Caso |
|--------|------|
| 400 | Tipo/modalidad inválidos o precio negativo |
| 409 | Ya existe esa combinación tipo + modalidad |

### PUT / PATCH `/precios/:id`

```json
{ "precio": 15.0 }
```

### DELETE `/precios/:id`

---

## 6. Salud del servicio

### GET `/api/estado`

```json
{
  "estado": "OK",
  "base_datos": "Conectada",
  "servidor": "Node.js + Express",
  "ahora": "2026-12-04T15:00:00.000Z"
}
```

---

## 7. Formato de errores

```json
{
  "error": "Mensaje comprensible para el usuario",
  "details": { "campos": ["email", "password"] }
}
```

En desarrollo se incluye `stack` para depuración. En producción (`NODE_ENV=production`) no se expone.

| Código | Significado |
|--------|-------------|
| 400 | Error de validación / datos inválidos |
| 401 | Credenciales incorrectas |
| 403 | Origen CORS no permitido |
| 404 | Recurso o ruta no encontrada |
| 409 | Conflicto (duplicado) |
| 500 | Error interno del servidor |
