# Plan de pruebas — ParkPro

Este documento reúne las pruebas funcionales, de API, de casos límite, de interfaz y de accesibilidad del proyecto.

---

## 1. Pruebas funcionales

| N.º | Funcionalidad | Prueba | Resultado esperado |
|-----|---------------|--------|--------------------|
| F01 | Registro | Crear cuenta con nombre, email y contraseña válidos | Usuario creado y redirección al login |
| F02 | Registro duplicado | Repetir el mismo email | Mensaje "El email ya está registrado" (409) |
| F03 | Login | Ingresar con credenciales correctas | Acceso al dashboard |
| F04 | Login inválido | Contraseña incorrecta | Mensaje "Credenciales incorrectas" (401) |
| F05 | Crear vehículo | Registrar un auto con placa nueva | Vehículo visible en la tabla |
| F06 | Editar vehículo | Cambiar color y modelo | Tabla actualizada |
| F07 | Eliminar vehículo | Confirmar eliminación | Vehículo y sus reservas desaparecen |
| F08 | Crear reserva | Elegir vehículo, modalidad y fechas | Reserva creada con precio automático |
| F09 | Cancelar reserva | Pulsar el botón de cancelar | Estado cambia a `cancelada` |
| F10 | Editar reserva | Cambiar modalidad | Precio recalculado |
| F11 | Listar precios | Abrir pestaña Precios | Tarifas cargadas desde la API |
| F12 | Admin precios | Iniciar sesión como admin y editar tarifa | Precio actualizado |
| F13 | Redirección por rol | Iniciar sesión como admin | Abre `admin.html` automáticamente |
| F14 | Panel admin · usuarios | Crear, editar y eliminar un usuario | Tabla y resumen actualizados |
| F15 | Panel admin · contraseña | Editar usuario y definir nueva contraseña | El usuario puede iniciar sesión con la nueva clave |
| F16 | Panel admin · vehículos | Crear un vehículo asignado a otro usuario | Vehículo visible con su propietario |
| F17 | Panel admin · reservas | Crear una reserva para cualquier usuario | Reserva creada con precio automático |
| F18 | Panel admin · cancelar | Cancelar una reserva desde el panel | Estado `cancelada` y botón de cancelar oculto |
| F19 | Panel admin · búsqueda | Buscar por placa, correo o código | La tabla se filtra en tiempo real |
| F20 | Panel admin · resumen | Revisar las tarjetas superiores | Conteos e ingresos coherentes con las tablas |
| F21 | Protección de acceso | Entrar a `admin.html` como cliente | Redirección a `dashboard.html` |
| F22 | Elegir plan sin sesión | Pulsar "Elegir plan mensual" en `promos.html` | Abre `registro.html?plan=mensual` y muestra el aviso del plan |
| F23 | Registro con plan | Completar el registro | Redirige a `login.html?plan=mensual` conservando el aviso |
| F24 | Login con plan | Iniciar sesión como cliente | Abre `dashboard.html?plan=mensual#tabReservas` y el modal de reserva con la modalidad mensual |
| F25 | Plan sin vehículo | Llegar al panel con un plan y sin vehículos | Se abre el formulario de vehículo y, al guardarlo, la reserva con el plan |
| F26 | Reserva completada | Confirmar la reserva del plan | Se crea la reserva y el parámetro `plan` desaparece de la URL |
| F27 | Plan inválido | Abrir `dashboard.html?plan=semanal` | El plan se ignora y el panel funciona normal |
| F28 | Agentes en horario | Abrir `contacto.html` de lunes a sábado entre 7:00 y 21:00 | Contador con 3 disponibles y estados coherentes |
| F29 | Agentes fuera de horario | Abrir `contacto.html` fuera de ese horario o un domingo | Solo Parki aparece disponible; los humanos pasan a "Fuera de línea" |
| F30 | Seleccionar agente | Pulsar "Hablar con Valeria" | El formulario muestra el aviso del agente y el campo oculto queda con su nombre |
| F31 | Validación de contacto | Enviar el formulario vacío | Se marcan nombre, correo, asunto y mensaje con mensajes de error |
| F32 | Envío de contacto | Completar y enviar el formulario con un agente elegido | Mensaje de éxito con el nombre del agente y el correo; formulario limpio |

---

## 2. Pruebas de API (Postman / Thunder Client)

### Flujo CRUD completo

1. `GET /api/estado` → `200 OK`.
2. `GET /api/precios` → `200 OK` con 9 tarifas.
3. `POST /api/auth/registro` → `201 Created`.
4. `POST /api/auth/login` → `200 OK`.
5. `POST /api/vehiculos` → `201 Created`.
6. `GET /api/vehiculos?usuario_id=1` → `200 OK`.
7. `PUT /api/vehiculos/:id` → `200 OK`.
8. `POST /api/reservas` → `201 Created`.
9. `PATCH /api/reservas/:id` con `{ "estado": "cancelada" }` → `200 OK`.
10. `DELETE /api/reservas/:id` → `200 OK`.
11. `DELETE /api/vehiculos/:id` → `200 OK`.
12. `DELETE /api/usuarios/:id` → `200 OK`.

### Flujo del panel administrador

1. `POST /api/usuarios` con `"rol": "admin"` → `201 Created`.
2. `PUT /api/usuarios/:id` con nueva `password` → `200 OK`.
3. `POST /api/auth/login` con la nueva contraseña → `200 OK`.
4. `GET /api/vehiculos` sin filtros → devuelve los vehículos de todos los usuarios.
5. `GET /api/reservas` sin filtros → devuelve las reservas de todos los usuarios.
6. `POST /api/reservas` para cualquier usuario → `201 Created` con precio automático.
7. `PATCH /api/reservas/:id` con `{ "estado": "cancelada" }` → `200 OK`.
8. `DELETE /api/usuarios/:id` → elimina en cascada sus vehículos y reservas.

### Colección de ejemplo (curl)

```bash
# Estado
curl http://localhost:5000/api/estado

# Login
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"demo@parkpro.com","password":"demo123"}'

# Listar vehículos
curl "http://localhost:5000/api/vehiculos?usuario_id=1"

# Crear vehículo
curl -X POST http://localhost:5000/api/vehiculos \
  -H "Content-Type: application/json" \
  -d '{"usuario_id":1,"tipo":"auto","marca":"Kia","modelo":"Rio","placa":"XYZ-789","color":"Gris"}'
```

---

## 3. Casos límite

| N.º | Entrada | Resultado esperado |
|-----|---------|--------------------|
| L01 | Nombre vacío | 400 — campo requerido |
| L02 | Nombre de 2 caracteres | 400 — mínimo 3 |
| L03 | Email sin `@` | 400 — correo inválido |
| L04 | Contraseña de 5 caracteres | 400 — mínimo 6 |
| L05 | Precio negativo | 400 — precio ≥ 0 |
| L06 | Precio no numérico | 400 — formato inválido |
| L07 | Placa duplicada | 409 — placa ya registrada |
| L08 | Tipo de vehículo `"avion"` | 400 — tipo inválido |
| L09 | Modalidad `"semanal"` | 400 — modalidad inválida |
| L10 | `GET /api/vehiculos/9999` | 404 — vehículo no encontrado |
| L11 | `GET /api/reservas/9999` | 404 — reserva no encontrada |
| L12 | Fecha fin anterior a inicio | 400 — fechas inválidas |
| L13 | Reserva con vehículo de otro usuario | 400 — vehículo no pertenece al usuario |
| L14 | JSON mal formado | 400 — JSON inválido |
| L15 | Petición sin body | 400 — faltan campos |
| L16 | Ruta inexistente `/api/xyz` | 404 — ruta no encontrada |
| L17 | Origen CORS no permitido | 403 — origen no permitido |
| L18 | Contraseña incorrecta | 401 — credenciales incorrectas |

---

## 4. Pruebas de interfaz

| Dispositivo | Ancho | Verificación |
|-------------|-------|--------------|
| Desktop | 1440 px | Navegación, tablas y modales |
| Tablet | 768 px | Menú colapsable y tablas con scroll |
| Móvil | 375 px | Formularios, botones y legibilidad |

Elementos comprobados:

- Navegación entre páginas.
- Apertura y cierre de modales Bootstrap.
- Envío de formularios y mensajes de éxito/error.
- Tablas con datos y estado vacío.
- Botones de editar, cancelar y eliminar.
- Cambio de pestañas (vehículos, reservas, precios).
- Panel de administración (`admin.html`): pestañas de usuarios, vehículos, reservas y precios.
- Búsqueda en tiempo real y filtro por estado de reserva.
- Tarjetas de resumen (usuarios, vehículos, reservas activas e ingresos).
- Redirección automática según el rol después del login.

### Páginas públicas rediseñadas

| Página | Verificación |
|--------|--------------|
| `promos.html` | Tarjetas de planes diario, mensual y anual; precios dinámicos desde la API; botones de acción según la sesión; diseño responsive. |
| `preguntas.html` | Buscador en tiempo real, acordeón con `<details>` accesible, botones "Abrir todas"/"Cerrar todas", contador de resultados y columna de ayuda. |
| `contacto.html` | Agentes con estado según horario, contador de disponibles, selección de agente que se adjunta al formulario, validación y confirmación de envío. |
| Las tres | Header con menú móvil, enlaces de sesión dinámicos, footer consistente y navegación por teclado. |

---

## 5. Pruebas de accesibilidad

- [x] Imágenes con atributo `alt`.
- [x] Formularios con `label` asociado mediante `for`/`id`.
- [x] Navegación con teclado (Tab, Enter, Escape).
- [x] Contraste de texto sobre fondo oscuro.
- [x] Encabezados jerárquicos (`h1` → `h2` → `h3`).
- [x] Botones con `aria-label` cuando solo tienen icono.
- [x] Mensajes de error con `role="status"` y `aria-live`.
- [x] Tablas con `caption` para lectores de pantalla.
- [x] `lang="es"` en todas las páginas.

---

## 6. Pruebas de integración

Flujo verificado:

```text
Dashboard (Bootstrap)
      ↓ fetch()
API REST (Express)
      ↓
Controller → Service → Repository
      ↓ SQL
PostgreSQL
      ↓ JSON
Dashboard actualizado
```

Se comprueba que:

1. El frontend obtiene el `usuario_id` de la sesión.
2. Cada acción del dashboard genera una petición HTTP.
3. El backend valida y persiste los datos.
4. La respuesta JSON actualiza el DOM sin recargar la página.
