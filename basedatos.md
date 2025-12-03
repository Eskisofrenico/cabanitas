# 🗄️ BASE DE DATOS - LAS CABAÑITAS

## 📑 ÍNDICE
1. [Visión General](#visión-general)
2. [Diagrama de Relaciones](#diagrama-de-relaciones)
3. [Diccionario de Tablas](#diccionario-de-tablas)
4. [Relaciones y Claves Foráneas](#relaciones-y-claves-foráneas)
5. [Índices y Constraints](#índices-y-constraints)
6. [Row Level Security (RLS)](#row-level-security-rls)
7. [Funciones y Triggers](#funciones-y-triggers)
8. [Vistas](#vistas)
9. [Queries Útiles](#queries-útiles)
10. [Scripts SQL](#scripts-sql)

---

## 🎯 VISIÓN GENERAL

### Información del Sistema
- **Motor**: PostgreSQL 15+ (Supabase)
- **Total de Tablas**: 12 tablas principales
- **Total de Vistas**: 3 vistas
- **Total de Funciones**: 4 funciones personalizadas
- **Seguridad**: Row Level Security (RLS) habilitado en todas las tablas
- **Auditoría**: Sistema completo de logs

### Módulos del Sistema
```
┌─────────────────────────────────────────────────┐
│  SISTEMA LAS CABAÑITAS - ARQUITECTURA DE BD    │
├─────────────────────────────────────────────────┤
│                                                 │
│  ┌─────────────┐     ┌──────────────┐          │
│  │  USUARIOS   │────▶│ AUTENTICACIÓN│          │
│  │  & CLIENTES │     │  Supabase    │          │
│  └─────────────┘     └──────────────┘          │
│         │                                       │
│         ▼                                       │
│  ┌─────────────────────────────────┐           │
│  │       RESERVAS Y PAGOS          │           │
│  │  • Reservas                     │           │
│  │  • Actividades Recreativas      │           │
│  └─────────────────────────────────┘           │
│         │                                       │
│         ▼                                       │
│  ┌─────────────────────────────────┐           │
│  │    OPERACIONES CABAÑAS          │           │
│  │  • Inventario                   │           │
│  │  • Mantenimiento                │           │
│  │  • Préstamos                    │           │
│  └─────────────────────────────────┘           │
│         │                                       │
│         ▼                                       │
│  ┌─────────────────────────────────┐           │
│  │  SATISFACCIÓN Y AUDITORÍA       │           │
│  │  • Encuestas                    │           │
│  │  • Logs de Auditoría            │           │
│  └─────────────────────────────────┘           │
└─────────────────────────────────────────────────┘
```

---

## 🔗 DIAGRAMA DE RELACIONES

### Diagrama Entidad-Relación Simplificado
```
                    ┌──────────────┐
                    │ auth.users   │ (Supabase Auth)
                    │──────────────│
                    │ id           │
                    │ email        │
                    └──────┬───────┘
                           │
                ┌──────────┴──────────┐
                │                     │
                ▼                     ▼
        ┌──────────────┐      ┌──────────────┐
        │   cliente    │      │   usuario    │
        │──────────────│      │──────────────│
        │ id_cliente   │      │ id_usuario   │
        │ rut          │      │ auth_user_id │◀────┐
        │ nombre       │      │ rol          │     │
        │ email        │      │ estado       │     │
        └──────┬───────┘      └──────┬───────┘     │
               │                     │             │
               │                     │    ┌────────┴─────────┐
               │                     │    │                  │
               ▼                     ▼    ▼                  ▼
        ┌──────────────┐      ┌──────────────┐      ┌──────────────┐
        │   reserva    │◀────▶│   cabana     │      │ log_auditoria│
        │──────────────│      │──────────────│      │──────────────│
        │ id_reserva   │      │ id_cabana    │      │ id_log       │
        │ id_cliente   │──┐   │ nombre       │      │ id_usuario   │
        │ id_cabana    │──┘   │ capacidad    │      │ tabla_afectada│
        │ fecha_entrada│      │ tarifas      │      └──────────────┘
        │ fecha_salida │      └──────┬───────┘
        │ estado       │             │
        └──────┬───────┘             │
               │                     │
        ┌──────┴──────────┐         │
        │                 │         │
        ▼                 ▼         ▼
┌──────────────┐  ┌──────────────┐  ┌──────────────────┐
│ reserva_     │  │ prestamo_    │  │ inventario_      │
│ actividad    │  │ implemento   │  │ cabana           │
│──────────────│  │──────────────│  │──────────────────│
│ id_reserva   │  │ id_reserva   │  │ id_cabana        │
│ id_actividad │  │ id_item      │  │ id_item          │
│ fecha        │  │ fecha_prest. │  │ cantidad_esperada│
└──────┬───────┘  └──────┬───────┘  │ cantidad_actual  │
       │                 │          └────────┬─────────┘
       ▼                 ▼                   │
┌──────────────┐  ┌──────────────┐          │
│ actividad_   │  │ item_        │◀─────────┘
│ recreativa   │  │ inventario   │
│──────────────│  │──────────────│
│ id_actividad │  │ id_item      │
│ nombre       │  │ nombre_item  │
│ costo        │  │ categoria    │
└──────────────┘  └──────────────┘

        ┌──────────────┐          ┌──────────────────┐
        │ mantenimiento│◀─────────│     cabana       │
        │──────────────│          └──────────────────┘
        │ id_cabana    │
        │ tipo         │
        │ urgencia     │
        └──────────────┘

        ┌──────────────────┐
        │ encuesta_        │◀────────────┐
        │ satisfaccion     │             │
        │──────────────────│             │
        │ id_reserva       │─────────────┘
        │ calificaciones   │      (1:1)
        │ comentarios      │
        └──────────────────┘
```

### Leyenda de Relaciones
- `──▶` : Relación Uno a Muchos (1:N)
- `◀──▶` : Relación Muchos a Muchos (N:M)
- `(1:1)` : Relación Uno a Uno

---

## 📚 DICCIONARIO DE TABLAS

### 1. **cliente** 👤
**Descripción**: Almacena información de los clientes que realizan reservas.

| Campo | Tipo | Restricciones | Descripción |
|-------|------|---------------|-------------|
| `id_cliente` | SERIAL | PRIMARY KEY | Identificador único |
| `rut` | VARCHAR(12) | UNIQUE, NOT NULL | RUT chileno con formato XX.XXX.XXX-X |
| `nombre` | VARCHAR(100) | NOT NULL | Nombre completo del cliente |
| `telefono` | VARCHAR(15) | NOT NULL | Formato +569XXXXXXXX |
| `email` | VARCHAR(100) | UNIQUE, NOT NULL | Email único |
| `direccion` | TEXT | NOT NULL | Dirección completa |
| `estado` | VARCHAR(20) | DEFAULT 'Activo' | Activo/Inactivo |
| `fecha_registro` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Fecha de registro |
| `updated_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Última actualización |

**Índices**:
- `idx_cliente_email` en `email`
- `idx_cliente_telefono` en `telefono`
- `idx_cliente_rut` en `rut`

**Constraints**:
```sql
CHECK (rut ~ '^\d{1,2}\.\d{3}\.\d{3}-[\dkK]$')
CHECK (email ~ '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$')
CHECK (telefono ~ '^\+569\d{8}$')
CHECK (estado IN ('Activo', 'Inactivo'))
```

---

### 2. **usuario** 🔐
**Descripción**: Usuarios del sistema con diferentes roles (Administrador, Encargado de Cabañas).

| Campo | Tipo | Restricciones | Descripción |
|-------|------|---------------|-------------|
| `id_usuario` | SERIAL | PRIMARY KEY | Identificador único |
| `auth_user_id` | UUID | UNIQUE, NOT NULL, FK | Referencia a auth.users |
| `nombre_usuario` | VARCHAR(50) | UNIQUE, NOT NULL | Username único |
| `nombre_completo` | VARCHAR(100) | NOT NULL | Nombre completo |
| `email` | VARCHAR(100) | UNIQUE, NOT NULL | Email único |
| `rol` | VARCHAR(30) | NOT NULL | Rol del usuario |
| `estado` | VARCHAR(20) | DEFAULT 'Activo' | Estado de la cuenta |
| `intentos_fallidos` | INTEGER | DEFAULT 0 | Contador de intentos fallidos |
| `fecha_creacion` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Fecha de creación |
| `ultimo_acceso` | TIMESTAMP | NULL | Último inicio de sesión |
| `updated_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Última actualización |

**Constraints**:
```sql
CHECK (rol IN ('Administrador', 'Encargado_Cabanas'))
CHECK (estado IN ('Activo', 'Inactivo', 'Bloqueado'))
CHECK (intentos_fallidos >= 0 AND intentos_fallidos <= 5)
```

**Trigger**: Bloqueo automático cuando `intentos_fallidos >= 5`

---

### 3. **cabana** 🏠
**Descripción**: Catálogo de cabañas disponibles con sus características.

| Campo | Tipo | Restricciones | Descripción |
|-------|------|---------------|-------------|
| `id_cabana` | SERIAL | PRIMARY KEY | Identificador único |
| `codigo_cabana` | VARCHAR(10) | UNIQUE, NOT NULL | Código único (C1, C2, C3) |
| `nombre` | VARCHAR(100) | NOT NULL | Nombre de la cabaña |
| `descripcion` | TEXT | NULL | Descripción detallada |
| `capacidad_personas` | INTEGER | NOT NULL | Capacidad máxima |
| `numero_dormitorios` | INTEGER | NOT NULL | Cantidad de dormitorios |
| `numero_banos` | INTEGER | NOT NULL | Cantidad de baños |
| `tarifa_base_temporada_baja` | DECIMAL(10,2) | NOT NULL | Tarifa temporada baja |
| `tarifa_base_temporada_media` | DECIMAL(10,2) | NOT NULL | Tarifa temporada media |
| `tarifa_base_temporada_alta` | DECIMAL(10,2) | NOT NULL | Tarifa temporada alta |
| `servicios` | TEXT[] | NULL | Array de servicios |
| `estado` | VARCHAR(30) | DEFAULT 'Disponible' | Estado actual |
| `fecha_creacion` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Fecha de creación |
| `updated_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Última actualización |

**Constraints**:
```sql
CHECK (capacidad_personas > 0 AND capacidad_personas <= 12)
CHECK (numero_dormitorios > 0 AND numero_dormitorios <= 4)
CHECK (numero_banos > 0 AND numero_banos <= 3)
CHECK (tarifa_base_temporada_alta >= tarifa_base_temporada_media)
CHECK (tarifa_base_temporada_media >= tarifa_base_temporada_baja)
CHECK (estado IN ('Disponible', 'Mantenimiento', 'Fuera_Servicio'))
```

**Datos Actuales**:
```sql
-- 3 cabañas configuradas:
-- C1: El Roble (6 personas, 2 dorm, 2 baños)
-- C2: Los Coihues (4 personas, 1 dorm, 1 baño)
-- C3: Alto Pinar (8 personas, 3 dorm, 2 baños)
```

---

### 4. **reserva** 📅
**Descripción**: Registro de todas las reservas realizadas.

| Campo | Tipo | Restricciones | Descripción |
|-------|------|---------------|-------------|
| `id_reserva` | SERIAL | PRIMARY KEY | Identificador único |
| `codigo_reserva` | VARCHAR(20) | UNIQUE, NOT NULL | Código único RES-YYYY-XXXX |
| `id_cliente` | INTEGER | NOT NULL, FK | Referencia a cliente |
| `id_cabana` | INTEGER | NOT NULL, FK | Referencia a cabaña |
| `fecha_entrada` | DATE | NOT NULL | Fecha de check-in |
| `fecha_salida` | DATE | NOT NULL | Fecha de check-out |
| `cantidad_personas` | INTEGER | NOT NULL | Cantidad de huéspedes |
| `monto_total` | DECIMAL(10,2) | NOT NULL | Monto total de la reserva |
| `monto_pagado` | DECIMAL(10,2) | DEFAULT 0 | Monto ya pagado |
| `estado_reserva` | VARCHAR(20) | DEFAULT 'Pendiente' | Estado actual |
| `fecha_registro` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Fecha de creación |
| `fecha_confirmacion` | TIMESTAMP | NULL | Fecha de confirmación |
| `observaciones` | TEXT | NULL | Notas adicionales |
| `id_usuario_registro` | INTEGER | NOT NULL, FK | Usuario que registró |
| `updated_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Última actualización |

**Índices**:
- `idx_reserva_cliente` en `id_cliente`
- `idx_reserva_cabana_fechas` en `(id_cabana, fecha_entrada, fecha_salida)`
- `idx_reserva_estado` en `estado_reserva`

**Constraints**:
```sql
CHECK (fecha_salida > fecha_entrada)
CHECK (cantidad_personas > 0)
CHECK (monto_total > 0)
CHECK (monto_pagado >= 0 AND monto_pagado <= monto_total)
CHECK (estado_reserva IN ('Pendiente', 'Confirmada', 'En_Curso', 'Finalizada', 'Cancelada'))
```

**Estados del Ciclo de Vida**:
```
Pendiente → Confirmada → En_Curso → Finalizada
    ↓
Cancelada
```

---

### 5. **actividad_recreativa** 🎢
**Descripción**: Catálogo de actividades disponibles para los huéspedes.

| Campo | Tipo | Restricciones | Descripción |
|-------|------|---------------|-------------|
| `id_actividad` | SERIAL | PRIMARY KEY | Identificador único |
| `nombre_actividad` | VARCHAR(100) | NOT NULL | Nombre de la actividad |
| `descripcion` | TEXT | NULL | Descripción detallada |
| `costo_por_persona` | DECIMAL(10,2) | NOT NULL | Costo individual |
| `duracion_horas` | DECIMAL(4,2) | NULL | Duración en horas |
| `capacidad_minima` | INTEGER | NULL | Mínimo de participantes |
| `capacidad_maxima` | INTEGER | NULL | Máximo de participantes |
| `requiere_equipo_especial` | BOOLEAN | DEFAULT FALSE | Requiere equipo |
| `observaciones` | TEXT | NULL | Notas adicionales |
| `estado` | VARCHAR(20) | DEFAULT 'Activa' | Estado actual |

**Constraints**:
```sql
CHECK (costo_por_persona >= 0)
CHECK (duracion_horas > 0)
CHECK (capacidad_maxima > capacidad_minima)
CHECK (estado IN ('Activa', 'Inactiva', 'Temporal'))
```

**Actividades Configuradas**:
```sql
1. Canopy      - $15,000 (2h, 2-8 pers, requiere equipo)
2. Termas      - $8,000  (3h, 1-20 pers)
3. Senderismo  - $5,000  (3h, 2-15 pers)
4. Rafting     - $25,000 (4h, 4-10 pers, requiere equipo)
5. Rápel       - $18,000 (2h, 2-6 pers, requiere equipo)
```

---

### 6. **reserva_actividad** 🎯
**Descripción**: Relación N:M entre reservas y actividades recreativas.

| Campo | Tipo | Restricciones | Descripción |
|-------|------|---------------|-------------|
| `id_reserva_actividad` | SERIAL | PRIMARY KEY | Identificador único |
| `id_reserva` | INTEGER | NOT NULL, FK | Referencia a reserva |
| `id_actividad` | INTEGER | NOT NULL, FK | Referencia a actividad |
| `cantidad_personas` | INTEGER | NOT NULL | Participantes |
| `fecha_programada` | DATE | NOT NULL | Fecha de la actividad |
| `costo_total` | DECIMAL(10,2) | NOT NULL | Costo total calculado |
| `estado` | VARCHAR(20) | DEFAULT 'Programada' | Estado actual |
| `observaciones` | TEXT | NULL | Notas especiales |

**Constraints**:
```sql
CHECK (cantidad_personas > 0)
CHECK (costo_total > 0)
CHECK (estado IN ('Programada', 'Realizada', 'Cancelada'))
UNIQUE (id_reserva, id_actividad, fecha_programada)
```

---

### 7. **item_inventario** 📦
**Descripción**: Catálogo de ítems de inventario (utensilios, equipos, implementos).

| Campo | Tipo | Restricciones | Descripción |
|-------|------|---------------|-------------|
| `id_item` | SERIAL | PRIMARY KEY | Identificador único |
| `codigo_item` | VARCHAR(20) | UNIQUE, NOT NULL | Código único |
| `nombre_item` | VARCHAR(100) | NOT NULL | Nombre del ítem |
| `descripcion` | TEXT | NULL | Descripción detallada |
| `categoria` | VARCHAR(50) | NOT NULL | Categoría del ítem |
| `valor_reposicion` | DECIMAL(10,2) | NULL | Valor de reposición |
| `es_fragil` | BOOLEAN | DEFAULT FALSE | Es frágil |
| `requiere_mantenimiento` | BOOLEAN | DEFAULT FALSE | Requiere mantenimiento |
| `observaciones` | TEXT | NULL | Notas adicionales |

**Categorías**:
- Cocina
- Dormitorio
- Baño
- Sala
- Exterior
- Recreativo

**Constraints**:
```sql
CHECK (categoria IN ('Cocina', 'Dormitorio', 'Baño', 'Sala', 'Exterior', 'Recreativo'))
CHECK (valor_reposicion >= 0)
```

**Ítems Configurados**:
```sql
COC-001: Juego de ollas (5 pzas)        - $35,000
COC-002: Vajilla completa (6 personas)  - $25,000
DOR-001: Juego de sábanas matrimonial   - $18,000
DOR-002: Frazada polar                  - $12,000
BAN-001: Juego de toallas (3 pzas)      - $15,000
EXT-001: Juego de asado                 - $45,000
REC-001: Equipo de trekking             - $35,000
```

---

### 8. **inventario_cabana** 📋
**Descripción**: Control de inventario específico por cabaña.

| Campo | Tipo | Restricciones | Descripción |
|-------|------|---------------|-------------|
| `id_inventario` | SERIAL | PRIMARY KEY | Identificador único |
| `id_cabana` | INTEGER | NOT NULL, FK | Referencia a cabaña |
| `id_item` | INTEGER | NOT NULL, FK | Referencia a item |
| `cantidad_esperada` | INTEGER | NOT NULL | Cantidad que debería haber |
| `cantidad_actual` | INTEGER | NOT NULL | Cantidad real presente |
| `estado_general` | VARCHAR(30) | DEFAULT 'Bueno' | Estado del ítem |
| `fecha_ultima_revision` | DATE | NULL | Última revisión |
| `observaciones` | TEXT | NULL | Notas de revisión |
| `updated_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Última actualización |

**Constraints**:
```sql
CHECK (cantidad_esperada > 0)
CHECK (cantidad_actual >= 0)
CHECK (estado_general IN ('Nuevo', 'Bueno', 'Regular', 'Malo', 'Requiere_Reemplazo'))
UNIQUE (id_cabana, id_item)
```

**Alerta Automática**:
```sql
-- Se genera alerta cuando cantidad_actual < cantidad_esperada
-- Visible en vista: vista_inventario_bajo
```

---

### 9. **prestamo_implemento** 🎒
**Descripción**: Registro de préstamos de implementos recreativos a huéspedes.

| Campo | Tipo | Restricciones | Descripción |
|-------|------|---------------|-------------|
| `id_prestamo` | SERIAL | PRIMARY KEY | Identificador único |
| `id_reserva` | INTEGER | NOT NULL, FK | Reserva asociada |
| `id_item` | INTEGER | NOT NULL, FK | Ítem prestado |
| `cantidad` | INTEGER | NOT NULL | Cantidad prestada |
| `fecha_prestamo` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Fecha/hora de préstamo |
| `fecha_devolucion_esperada` | DATE | NOT NULL | Fecha esperada de devolución |
| `fecha_devolucion_real` | TIMESTAMP | NULL | Fecha real de devolución |
| `estado_devolucion` | VARCHAR(30) | DEFAULT 'Pendiente' | Estado actual |
| `observaciones_prestamo` | TEXT | NULL | Notas al prestar |
| `observaciones_devolucion` | TEXT | NULL | Notas al devolver |
| `monto_cobrado` | DECIMAL(10,2) | DEFAULT 0 | Cobro por daños |

**Constraints**:
```sql
CHECK (cantidad > 0)
CHECK (monto_cobrado >= 0)
CHECK (estado_devolucion IN ('Pendiente', 'Devuelto_OK', 'Devuelto_Danado', 'No_Devuelto'))
```

**Flujo**:
```
1. Préstamo → estado = 'Pendiente'
2. Devolución OK → estado = 'Devuelto_OK', monto_cobrado = 0
3. Devolución con daño → estado = 'Devuelto_Danado', monto_cobrado > 0
4. No devuelto → estado = 'No_Devuelto', monto_cobrado = valor_reposicion
```

---

### 10. **mantenimiento** 🔧
**Descripción**: Registro de mantenimientos preventivos y correctivos.

| Campo | Tipo | Restricciones | Descripción |
|-------|------|---------------|-------------|
| `id_mantenimiento` | SERIAL | PRIMARY KEY | Identificador único |
| `id_cabana` | INTEGER | NOT NULL, FK | Cabaña afectada |
| `tipo_mantenimiento` | VARCHAR(20) | NOT NULL | Tipo de mantenimiento |
| `fecha_programada` | DATE | NOT NULL | Fecha programada |
| `fecha_ejecucion` | DATE | NULL | Fecha real de ejecución |
| `descripcion_problema` | TEXT | NULL | Descripción del problema |
| `descripcion_solucion` | TEXT | NULL | Descripción de la solución |
| `area_afectada` | VARCHAR(100) | NULL | Área de la cabaña |
| `nivel_urgencia` | VARCHAR(20) | NOT NULL | Nivel de urgencia |
| `requiere_tecnico_externo` | BOOLEAN | DEFAULT FALSE | Requiere técnico |
| `nombre_tecnico` | VARCHAR(100) | NULL | Nombre del técnico |
| `costo_mano_obra` | DECIMAL(10,2) | DEFAULT 0 | Costo mano de obra |
| `costo_materiales` | DECIMAL(10,2) | DEFAULT 0 | Costo materiales |
| `costo_total` | DECIMAL(10,2) | GENERATED ALWAYS | Suma automática |
| `estado` | VARCHAR(20) | DEFAULT 'Programado' | Estado actual |
| `id_usuario_registro` | INTEGER | NOT NULL, FK | Usuario que registró |
| `fecha_creacion` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Fecha de creación |
| `updated_at` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Última actualización |

**Constraints**:
```sql
CHECK (tipo_mantenimiento IN ('Preventivo', 'Correctivo'))
CHECK (nivel_urgencia IN ('Baja', 'Media', 'Alta', 'Critica'))
CHECK (costo_mano_obra >= 0)
CHECK (costo_materiales >= 0)
CHECK (estado IN ('Programado', 'En_Proceso', 'Completado', 'Cancelado'))

-- Campo calculado automáticamente
costo_total DECIMAL(10,2) GENERATED ALWAYS AS (costo_mano_obra + costo_materiales) STORED
```

**Niveles de Urgencia y Tiempos**:
```
Crítica: Debe ejecutarse en 24 horas
Alta:    Debe ejecutarse en 48 horas
Media:   Debe ejecutarse en 1 semana
Baja:    Puede programarse según disponibilidad
```

---

### 11. **encuesta_satisfaccion** ⭐
**Descripción**: Encuestas de satisfacción completadas por clientes.

| Campo | Tipo | Restricciones | Descripción |
|-------|------|---------------|-------------|
| `id_encuesta` | SERIAL | PRIMARY KEY | Identificador único |
| `id_reserva` | INTEGER | UNIQUE, NOT NULL, FK | Reserva asociada (1:1) |
| `calificacion_cabana` | INTEGER | NOT NULL | Calificación 1-5 |
| `calificacion_limpieza` | INTEGER | NOT NULL | Calificación 1-5 |
| `calificacion_equipos` | INTEGER | NOT NULL | Calificación 1-5 |
| `calificacion_atencion` | INTEGER | NOT NULL | Calificación 1-5 |
| `calificacion_actividades` | INTEGER | NULL | Calificación 1-5 |
| `calificacion_general` | DECIMAL(3,2) | GENERATED ALWAYS | Promedio automático |
| `comentarios` | TEXT | NULL | Comentarios generales |
| `sugerencias` | TEXT | NULL | Sugerencias de mejora |
| `recomendaria` | BOOLEAN | NULL | ¿Recomendaría? |
| `fecha_encuesta` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Fecha de llenado |

**Constraints**:
```sql
CHECK (calificacion_cabana BETWEEN 1 AND 5)
CHECK (calificacion_limpieza BETWEEN 1 AND 5)
CHECK (calificacion_equipos BETWEEN 1 AND 5)
CHECK (calificacion_atencion BETWEEN 1 AND 5)
CHECK (calificacion_actividades IS NULL OR calificacion_actividades BETWEEN 1 AND 5)

-- Campo calculado automáticamente (promedio de las 5 calificaciones)
calificacion_general DECIMAL(3,2) GENERATED ALWAYS AS (
    (calificacion_cabana + calificacion_limpieza + calificacion_equipos + 
     calificacion_atencion + COALESCE(calificacion_actividades, 0)) / 
    CASE WHEN calificacion_actividades IS NULL THEN 4.0 ELSE 5.0 END
) STORED
```

**Alerta Automática**:
```sql
-- Si calificacion_general < 3.0 → Notificar a administrador
```

---

### 12. **log_auditoria** 📝
**Descripción**: Registro completo de auditoría de acciones en el sistema.

| Campo | Tipo | Restricciones | Descripción |
|-------|------|---------------|-------------|
| `id_log` | SERIAL | PRIMARY KEY | Identificador único |
| `id_usuario` | INTEGER | NOT NULL, FK | Usuario que realizó la acción |
| `accion` | VARCHAR(50) | NOT NULL | Tipo de acción |
| `tabla_afectada` | VARCHAR(100) | NOT NULL | Tabla modificada |
| `id_registro_afectado` | INTEGER | NULL | ID del registro |
| `datos_anteriores` | JSONB | NULL | Datos antes del cambio |
| `datos_nuevos` | JSONB | NULL | Datos después del cambio |
| `direccion_ip` | VARCHAR(45) | NULL | IP del usuario |
| `fecha_hora` | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP | Timestamp exacto |
| `descripcion` | TEXT | NULL | Descripción de la acción |

**Constraints**:
```sql
CHECK (accion IN ('INSERT', 'UPDATE', 'DELETE', 'LOGIN', 'LOGOUT'))
```

**Características Especiales**:
```sql
-- NO SE PUEDEN MODIFICAR NI ELIMINAR REGISTROS
-- Solo administradores pueden leer
-- Retención mínima: 2 años
```

**Ejemplos de Acciones Auditadas**:
- Creación/modificación/eliminación de reservas
- Cambios de estado de reservas
- Modificaciones de inventario
- Inicio/cierre de sesión
- Cambios en configuración de cabañas
- Creación/cierre de mantenimientos

---

## 🔗 RELACIONES Y CLAVES FORÁNEAS

### Tabla de Relaciones

| Tabla Origen | Campo FK | Tabla Destino | Campo Destino | Tipo | Cascada |
|--------------|----------|---------------|---------------|------|---------|
| `usuario` | `auth_user_id` | `auth.users` | `id` | 1:1 | CASCADE |
| `reserva` | `id_cliente` | `cliente` | `id_cliente` | N:1 | CASCADE |
| `reserva` | `id_cabana` | `cabana` | `id_cabana` | N:1 | RESTRICT |
| `reserva` | `id_usuario_registro` | `usuario` | `id_usuario` | N:1 | RESTRICT |
| `reserva_actividad` | `id_reserva` | `reserva` | `id_reserva` | N:1 | CASCADE |
| `reserva_actividad` | `id_actividad` | `actividad_recreativa` | `id_actividad` | N:1 | RESTRICT |
| `inventario_cabana` | `id_cabana` | `cabana` | `id_cabana` | N:1 | CASCADE |
| `inventario_cabana` | `id_item` | `item_inventario` | `id_item` | N:1 | RESTRICT |
| `prestamo_implemento` | `id_reserva` | `reserva` | `id_reserva` | N:1 | CASCADE |
| `prestamo_implemento` | `id_item` | `item_inventario` | `id_item` | N:1 | RESTRICT |
| `mantenimiento` | `id_cabana` | `cabana` | `id_cabana` | N:1 | RESTRICT |
| `mantenimiento` | `id_usuario_registro` | `usuario` | `id_usuario` | N:1 | RESTRICT |
| `encuesta_satisfaccion` | `id_reserva` | `reserva` | `id_reserva` | 1:1 | CASCADE |
| `log_auditoria` | `id_usuario` | `usuario` | `id_usuario` | N:1 | RESTRICT |

### Explicación de Cascadas

**CASCADE**: Cuando se elimina el registro padre, se eliminan automáticamente los registros hijos.
```sql
-- Ejemplo: Si se elimina una reserva, se eliminan sus actividades y préstamos
DELETE FROM reserva WHERE id_reserva = 1;
-- También se eliminan automáticamente:
-- - Todos los registros en reserva_actividad con id_reserva = 1
-- - Todos los registros en prestamo_implemento con id_reserva = 1
```

**RESTRICT**: No permite eliminar el registro padre si existen registros hijos.
```sql
-- Ejemplo: No se puede eliminar una cabaña si tiene reservas
DELETE FROM cabana WHERE id_cabana = 1;
-- Error: "update or delete on table "cabana" violates foreign key constraint"
```

---

## 🔒 ROW LEVEL SECURITY (RLS)

### Políticas Habilitadas

Todas las tablas tienen RLS habilitado:
```sql
ALTER TABLE [tabla] ENABLE ROW LEVEL SECURITY;
```

### Políticas por Rol

#### 🔵 **ADMINISTRADOR** (Acceso Total)
```sql
-- Políticas para todas las tablas
CREATE POLICY "admin_all_access"
ON [tabla]
FOR ALL
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM usuario
        WHERE auth_user_id = auth.uid()
        AND rol = 'Administrador'
        AND estado = 'Activo'
    )
);
```

**Tablas con acceso total**:
- ✅ cliente
- ✅ cabana
- ✅ reserva
- ✅ actividad_recreativa
- ✅ reserva_actividad
- ✅ item_inventario
- ✅ inventario_cabana
- ✅ prestamo_implemento
- ✅ mantenimiento
- ✅ encuesta_satisfaccion
- ✅ log_auditoria (solo lectura)
- ✅ usuario

---

#### 🟢 **ENCARGADO DE CABAÑAS** (Acceso Limitado)
```sql
-- Política para inventario_cabana
CREATE POLICY "encargado_inventario_select"
ON inventario_cabana
FOR SELECT
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM usuario
        WHERE auth_user_id = auth.uid()
        AND rol IN ('Encargado_Cabanas', 'Administrador')
        AND estado = 'Activo'
    )
);

CREATE POLICY "encargado_inventario_update"
ON inventario_cabana
FOR UPDATE
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM usuario
        WHERE auth_user_id = auth.uid()
        AND rol IN ('Encargado_Cabanas', 'Administrador')
        AND estado = 'Activo'
    )
);

-- Política para mantenimiento (CRUD completo)
CREATE POLICY "encargado_mantenimiento_all"
ON mantenimiento
FOR ALL
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM usuario
        WHERE auth_user_id = auth.uid()
        AND rol IN ('Encargado_Cabanas', 'Administrador')
        AND estado = 'Activo'
    )
);
```

**Permisos del Encargado**:
- ✅ **inventario_cabana**: SELECT, UPDATE
- ✅ **mantenimiento**: ALL (SELECT, INSERT, UPDATE, DELETE)
- ❌ **reserva**: Sin acceso
- ❌ **cliente**: Sin acceso
- ❌ **log_auditoria**: Sin acceso
- ❌ **encuesta_satisfaccion**: Sin acceso

---

#### 🟡 **CLIENTE** (Acceso a sus propios datos)
```sql
-- Cliente solo ve sus propias reservas
CREATE POLICY "cliente_reservas_propias"
ON reserva
FOR SELECT
TO authenticated
USING (
    id_cliente = (
        SELECT c.id_cliente
        FROM cliente c
        WHERE c.email = auth.jwt()->>'email'
    )
);

-- Cliente solo ve sus propias encuestas
CREATE POLICY "cliente_encuestas_propias"
ON encuesta_satisfaccion
FOR SELECT
TO authenticated
USING (
    id_reserva IN (
        SELECT r.id_reserva
        FROM reserva r
        JOIN cliente c ON r.id_cliente = c.id_cliente
        WHERE c.email = auth.jwt()->>'email'
    )
);
```

**Permisos del Cliente**:
- ✅ **reserva**: Solo sus propias reservas (SELECT)
- ✅ **encuesta_satisfaccion**: Solo sus propias encuestas (SELECT, INSERT)
- ✅ **cliente**: Solo su propio registro (SELECT, UPDATE)
- ❌ Todo lo demás: Sin acceso

---

### Verificar Políticas RLS
```sql
-- Ver estado de RLS en todas las tablas
SELECT
    schemaname,
    tablename,
    rowsecurity as rls_enabled
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY tablename;

-- Ver políticas de una tabla específica
SELECT
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual,
    with_check
FROM pg_policies
WHERE schemaname = 'public'
AND tablename = 'reserva';
```

---

## ⚙️ FUNCIONES Y TRIGGERS

### 1. **update_updated_at_column()**

**Propósito**: Actualizar automáticamente el campo `updated_at` cuando se modifica un registro.
```sql
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;
```

**Aplicado a las tablas**:
- cliente
- cabana
- reserva
- usuario
- inventario_cabana
- mantenimiento

**Ejemplo de trigger**:
```sql
CREATE TRIGGER update_cliente_updated_at
    BEFORE UPDATE ON cliente
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();
```

---

### 2. **validar_disponibilidad_cabana()**

**Propósito**: Verificar si una cabaña está disponible en un rango de fechas.
```sql
CREATE OR REPLACE FUNCTION validar_disponibilidad_cabana(
    p_id_cabana INTEGER,
    p_fecha_entrada DATE,
    p_fecha_salida DATE,
    p_id_reserva_excluir INTEGER DEFAULT NULL
)
RETURNS BOOLEAN AS $$
DECLARE
    v_conflictos INTEGER;
BEGIN
    SELECT COUNT(*)
    INTO v_conflictos
    FROM reserva
    WHERE id_cabana = p_id_cabana
        AND estado_reserva IN ('Confirmada', 'En_Curso')
        AND (p_id_reserva_excluir IS NULL OR id_reserva != p_id_reserva_excluir)
        AND (
            -- Casos de solapamiento de fechas
            (fecha_entrada <= p_fecha_entrada AND fecha_salida > p_fecha_entrada)
            OR (fecha_entrada < p_fecha_salida AND fecha_salida >= p_fecha_salida)
            OR (fecha_entrada >= p_fecha_entrada AND fecha_salida <= p_fecha_salida)
        );

    RETURN v_conflictos = 0;
END;
$$ LANGUAGE plpgsql;
```

**Uso**:
```sql
-- Verificar disponibilidad antes de crear reserva
SELECT validar_disponibilidad_cabana(1, '2024-12-15', '2024-12-18');
-- Retorna TRUE si está disponible, FALSE si hay conflicto
```

---

### 3. **generar_codigo_reserva()**

**Propósito**: Generar código único de reserva en formato `RES-YYYY-XXXX`.
```sql
CREATE OR REPLACE FUNCTION generar_codigo_reserva()
RETURNS VARCHAR AS $$
DECLARE
    v_codigo VARCHAR(20);
    v_existe BOOLEAN;
    v_year VARCHAR(4);
BEGIN
    v_year := TO_CHAR(CURRENT_DATE, 'YYYY');

    LOOP
        -- Generar código con formato RES-YYYY-XXXX
        v_codigo := 'RES-' || v_year || '-' || LPAD(FLOOR(RANDOM() * 10000)::TEXT, 4, '0');

        -- Verificar si existe
        SELECT EXISTS(SELECT 1 FROM reserva WHERE codigo_reserva = v_codigo)
        INTO v_existe;

        -- Si no existe, salir del loop
        EXIT WHEN NOT v_existe;
    END LOOP;

    RETURN v_codigo;
END;
$$ LANGUAGE plpgsql;
```

**Uso**:
```sql
-- Generar código al crear reserva
INSERT INTO reserva (codigo_reserva, id_cliente, id_cabana, ...)
VALUES (generar_codigo_reserva(), 1, 1, ...);
```

---

### 4. **calcular_tarifa_temporada()**

**Propósito**: Calcular la tarifa correcta según la temporada.
```sql
CREATE OR REPLACE FUNCTION calcular_tarifa_temporada(
    p_id_cabana INTEGER,
    p_fecha DATE
)
RETURNS DECIMAL(10,2) AS $$
DECLARE
    v_mes INTEGER;
    v_tarifa DECIMAL(10,2);
BEGIN
    v_mes := EXTRACT(MONTH FROM p_fecha);

    SELECT
        CASE
            -- Temporada Alta: Diciembre, Enero, Febrero
            WHEN v_mes IN (12, 1, 2) THEN tarifa_base_temporada_alta
            -- Temporada Media: Marzo, Julio
            WHEN v_mes IN (3, 7) THEN tarifa_base_temporada_media
            -- Temporada Baja: Resto del año
            ELSE tarifa_base_temporada_baja
        END
    INTO v_tarifa
    FROM cabana
    WHERE id_cabana = p_id_cabana;

    RETURN v_tarifa;
END;
$$ LANGUAGE plpgsql;
```

**Uso**:
```sql
-- Obtener tarifa para una fecha específica
SELECT calcular_tarifa_temporada(1, '2024-12-15');
-- Retorna: 85000 (temporada alta para Cabaña El Roble)
```

---

## 👁️ VISTAS

### 1. **vista_disponibilidad_cabanas**

**Propósito**: Ver disponibilidad actual de cada cabaña.
```sql
CREATE VIEW vista_disponibilidad_cabanas
WITH (security_invoker=on)
AS
SELECT
    c.id_cabana,
    c.codigo_cabana,
    c.nombre,
    c.capacidad_personas,
    c.estado,
    COUNT(r.id_reserva) as reservas_activas
FROM cabana c
LEFT JOIN reserva r ON c.id_cabana = r.id_cabana
    AND r.estado_reserva IN ('Confirmada', 'En_Curso')
    AND CURRENT_DATE BETWEEN r.fecha_entrada AND r.fecha_salida
GROUP BY c.id_cabana, c.codigo_cabana, c.nombre, c.capacidad_personas, c.estado
ORDER BY c.codigo_cabana;
```

**Resultado de ejemplo**:
```
id_cabana | codigo_cabana | nombre         | capacidad | estado      | reservas_activas
----------|---------------|----------------|-----------|-------------|------------------
    1     | C1            | El Roble       |     6     | Disponible  |        0
    2     | C2            | Los Coihues    |     4     | Disponible  |        1
    3     | C3            | Alto Pinar     |     8     | Mantenimiento|       0
```

**Uso**:
```sql
-- Ver cabañas disponibles ahora
SELECT * FROM vista_disponibilidad_cabanas WHERE reservas_activas = 0 AND estado = 'Disponible';
```

---

### 2. **vista_inventario_bajo**

**Propósito**: Alertar sobre ítems con stock insuficiente.
```sql
CREATE VIEW vista_inventario_bajo
WITH (security_invoker=on)
AS
SELECT
    c.codigo_cabana,
    c.nombre as nombre_cabana,
    i.nombre_item,
    ic.cantidad_esperada,
    ic.cantidad_actual,
    (ic.cantidad_esperada - ic.cantidad_actual) as faltantes,
    ic.estado_general,
    ic.fecha_ultima_revision
FROM inventario_cabana ic
JOIN cabana c ON ic.id_cabana = c.id_cabana
JOIN item_inventario i ON ic.id_item = i.id_item
WHERE ic.cantidad_actual < ic.cantidad_esperada
ORDER BY (ic.cantidad_esperada - ic.cantidad_actual) DESC, c.codigo_cabana;
```

**Resultado de ejemplo**:
```
codigo_cabana | nombre_cabana  | nombre_item          | esperada | actual | faltantes | estado  
--------------|----------------|----------------------|----------|--------|-----------|----------
C1            | El Roble       | Juego de toallas     |    3     |   2    |     1     | Bueno
C2            | Los Coihues    | Frazada polar        |    2     |   1    |     1     | Bueno
C3            | Alto Pinar     | Vajilla completa     |    2     |   1    |     1     | Bueno
```

**Uso**:
```sql
-- Ver alertas de inventario
SELECT * FROM vista_inventario_bajo;
```

---

### 3. **vista_mantenimientos_pendientes**

**Propósito**: Ver mantenimientos que requieren atención.
```sql
CREATE VIEW vista_mantenimientos_pendientes
WITH (security_invoker=on)
AS
SELECT
    m.id_mantenimiento,
    c.codigo_cabana,
    c.nombre as nombre_cabana,
    m.tipo_mantenimiento,
    m.nivel_urgencia,
    m.fecha_programada,
    m.estado,
    m.descripcion_problema,
    m.area_afectada
FROM mantenimiento m
JOIN cabana c ON m.id_cabana = c.id_cabana
WHERE m.estado IN ('Programado', 'En_Proceso')
ORDER BY
    CASE m.nivel_urgencia
        WHEN 'Critica' THEN 1
        WHEN 'Alta' THEN 2
        WHEN 'Media' THEN 3
        WHEN 'Baja' THEN 4
    END,
    m.fecha_programada;
```

**Resultado de ejemplo**:
```
id_mant | codigo | nombre       | tipo       | urgencia | fecha_prog  | estado     
--------|--------|--------------|------------|----------|-------------|-------------
   15   | C3     | Alto Pinar   | Correctivo | Critica  | 2024-12-02  | En_Proceso
   14   | C2     | Los Coihues  | Correctivo | Alta     | 2024-12-01  | En_Proceso
   17   | C3     | Alto Pinar   | Correctivo | Alta     | 2024-12-04  | Programado
```

**Uso**:
```sql
-- Ver mantenimientos críticos
SELECT * FROM vista_mantenimientos_pendientes WHERE nivel_urgencia = 'Critica';
```

---

## 📊 QUERIES ÚTILES

### Reportes de Ocupación
```sql
-- 1. Tasa de ocupación por mes
SELECT
    TO_CHAR(r.fecha_entrada, 'YYYY-MM') as mes,
    c.nombre as cabana,
    COUNT(r.id_reserva) as total_reservas,
    SUM(r.fecha_salida - r.fecha_entrada) as noches_ocupadas,
    ROUND(
        SUM(r.fecha_salida - r.fecha_entrada)::DECIMAL / 
        EXTRACT(DAY FROM DATE_TRUNC('MONTH', r.fecha_entrada) + INTERVAL '1 MONTH - 1 DAY') * 100,
        2
    ) as porcentaje_ocupacion
FROM reserva r
JOIN cabana c ON r.id_cabana = c.id_cabana
WHERE r.estado_reserva IN ('Confirmada', 'En_Curso', 'Finalizada')
GROUP BY TO_CHAR(r.fecha_entrada, 'YYYY-MM'), c.nombre
ORDER BY mes DESC, c.nombre;
```

---

### Reportes de Ingresos
```sql
-- 2. Ingresos por mes y cabaña
SELECT
    TO_CHAR(r.fecha_entrada, 'YYYY-MM') as mes,
    c.nombre as cabana,
    COUNT(r.id_reserva) as reservas,
    SUM(r.monto_total) as ingresos_reservas,
    SUM(ra.costo_total) as ingresos_actividades,
    SUM(r.monto_total) + COALESCE(SUM(ra.costo_total), 0) as ingresos_totales
FROM reserva r
JOIN cabana c ON r.id_cabana = c.id_cabana
LEFT JOIN reserva_actividad ra ON r.id_reserva = ra.id_reserva
WHERE r.estado_reserva IN ('Confirmada', 'En_Curso', 'Finalizada')
GROUP BY TO_CHAR(r.fecha_entrada, 'YYYY-MM'), c.nombre
ORDER BY mes DESC, ingresos_totales DESC;
```

---

### Análisis de Satisfacción
```sql
-- 3. Promedio de calificaciones por mes
SELECT
    TO_CHAR(e.fecha_encuesta, 'YYYY-MM') as mes,
    COUNT(e.id_encuesta) as total_encuestas,
    ROUND(AVG(e.calificacion_cabana), 2) as avg_cabana,
    ROUND(AVG(e.calificacion_limpieza), 2) as avg_limpieza,
    ROUND(AVG(e.calificacion_equipos), 2) as avg_equipos,
    ROUND(AVG(e.calificacion_atencion), 2) as avg_atencion,
    ROUND(AVG(e.calificacion_actividades), 2) as avg_actividades,
    ROUND(AVG(e.calificacion_general), 2) as avg_general,
    COUNT(CASE WHEN e.recomendaria = TRUE THEN 1 END) as total_recomendarian,
    ROUND(
        COUNT(CASE WHEN e.recomendaria = TRUE THEN 1 END)::DECIMAL / 
        COUNT(e.id_encuesta) * 100,
        2
    ) as porcentaje_recomendacion
FROM encuesta_satisfaccion e
GROUP BY TO_CHAR(e.fecha_encuesta, 'YYYY-MM')
ORDER BY mes DESC;
```

---

### Clientes Frecuentes
```sql
-- 4. Top 10 clientes por cantidad de reservas
SELECT
    c.id_cliente,
    c.nombre,
    c.email,
    c.telefono,
    COUNT(r.id_reserva) as total_reservas,
    SUM(r.monto_total) as monto_total_gastado,
    ROUND(AVG(e.calificacion_general), 2) as calificacion_promedio,
    MAX(r.fecha_salida) as ultima_visita
FROM cliente c
JOIN reserva r ON c.id_cliente = r.id_cliente
LEFT JOIN encuesta_satisfaccion e ON r.id_reserva = e.id_reserva
WHERE r.estado_reserva IN ('Finalizada')
GROUP BY c.id_cliente, c.nombre, c.email, c.telefono
ORDER BY total_reservas DESC, monto_total_gastado DESC
LIMIT 10;
```

---

### Actividades Más Populares
```sql
-- 5. Ranking de actividades recreativas
SELECT
    a.nombre_actividad,
    COUNT(ra.id_reserva_actividad) as veces_solicitada,
    SUM(ra.cantidad_personas) as total_participantes,
    SUM(ra.costo_total) as ingresos_generados,
    ROUND(AVG(ra.cantidad_personas), 2) as promedio_personas
FROM actividad_recreativa a
JOIN reserva_actividad ra ON a.id_actividad = ra.id_actividad
WHERE ra.estado IN ('Programada', 'Realizada')
GROUP BY a.id_actividad, a.nombre_actividad
ORDER BY veces_solicitada DESC, ingresos_generados DESC;
```

---

### Estado de Inventario Global
```sql
-- 6. Resumen de inventario por categoría
SELECT
    i.categoria,
    COUNT(DISTINCT i.id_item) as items_unicos,
    SUM(ic.cantidad_esperada) as total_esperado,
    SUM(ic.cantidad_actual) as total_actual,
    SUM(ic.cantidad_esperada - ic.cantidad_actual) as total_faltante,
    ROUND(
        SUM(ic.cantidad_actual)::DECIMAL / 
        NULLIF(SUM(ic.cantidad_esperada), 0) * 100,
        2
    ) as porcentaje_disponible
FROM item_inventario i
JOIN inventario_cabana ic ON i.id_item = ic.id_item
GROUP BY i.categoria
ORDER BY total_faltante DESC;
```

---

### Mantenimientos por Cabaña
```sql
-- 7. Historial de mantenimientos por cabaña
SELECT
    c.codigo_cabana,
    c.nombre as cabana,
    COUNT(m.id_mantenimiento) as total_mantenimientos,
    COUNT(CASE WHEN m.tipo_mantenimiento = 'Preventivo' THEN 1 END) as preventivos,
    COUNT(CASE WHEN m.tipo_mantenimiento = 'Correctivo' THEN 1 END) as correctivos,
    SUM(m.costo_total) as costo_total,
    ROUND(AVG(m.costo_total), 2) as costo_promedio,
    MAX(m.fecha_ejecucion) as ultimo_mantenimiento
FROM cabana c
LEFT JOIN mantenimiento m ON c.id_cabana = m.id_cabana
WHERE m.estado = 'Completado'
GROUP BY c.id_cabana, c.codigo_cabana, c.nombre
ORDER BY total_mantenimientos DESC;
```

---

### Reservas Próximas a Llegar
```sql
-- 8. Check-ins de los próximos 7 días
SELECT
    r.codigo_reserva,
    c.nombre as cliente,
    cab.nombre as cabana,
    r.fecha_entrada,
    r.fecha_salida,
    r.cantidad_personas,
    r.estado_reserva,
    r.fecha_entrada - CURRENT_DATE as dias_para_checkin
FROM reserva r
JOIN cliente c ON r.id_cliente = c.id_cliente
JOIN cabana cab ON r.id_cabana = cab.id_cabana
WHERE r.estado_reserva = 'Confirmada'
AND r.fecha_entrada BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '7 days'
ORDER BY r.fecha_entrada;
```

---

### Auditoría de Acciones
```sql
-- 9. Últimas 50 acciones en el sistema
SELECT
    l.fecha_hora,
    u.nombre_usuario,
    u.rol,
    l.accion,
    l.tabla_afectada,
    l.descripcion,
    l.direccion_ip
FROM log_auditoria l
JOIN usuario u ON l.id_usuario = u.id_usuario
ORDER BY l.fecha_hora DESC
LIMIT 50;
```

---

### Dashboard KPIs
```sql
-- 10. KPIs principales para dashboard
SELECT
    -- Ingresos del mes actual
    (SELECT COALESCE(SUM(monto_total), 0)
     FROM reserva
     WHERE estado_reserva IN ('Confirmada', 'En_Curso', 'Finalizada')
     AND EXTRACT(MONTH FROM fecha_entrada) = EXTRACT(MONTH FROM CURRENT_DATE)
     AND EXTRACT(YEAR FROM fecha_entrada) = EXTRACT(YEAR FROM CURRENT_DATE)
    ) as ingresos_mes_actual,

    -- Reservas activas (confirmadas + en curso)
    (SELECT COUNT(*)
     FROM reserva
     WHERE estado_reserva IN ('Confirmada', 'En_Curso')
    ) as reservas_activas,

    -- Tasa de ocupación actual
    (SELECT ROUND(
        COUNT(CASE WHEN estado_reserva IN ('Confirmada', 'En_Curso') 
                   AND CURRENT_DATE BETWEEN fecha_entrada AND fecha_salida 
              THEN 1 END)::DECIMAL /
        (SELECT COUNT(*) FROM cabana WHERE estado = 'Disponible') * 100,
        2
     )
     FROM reserva
    ) as tasa_ocupacion_hoy,

    -- Calificación promedio
    (SELECT ROUND(AVG(calificacion_general), 2)
     FROM encuesta_satisfaccion
     WHERE EXTRACT(YEAR FROM fecha_encuesta) = EXTRACT(YEAR FROM CURRENT_DATE)
    ) as calificacion_promedio_ano,

    -- Items de inventario faltantes
    (SELECT COUNT(*)
     FROM inventario_cabana
     WHERE cantidad_actual < cantidad_esperada
    ) as items_faltantes,

    -- Mantenimientos pendientes
    (SELECT COUNT(*)
     FROM mantenimiento
     WHERE estado IN ('Programado', 'En_Proceso')
    ) as mantenimientos_pendientes,

    -- Reservas pendientes de confirmación
    (SELECT COUNT(*)
     FROM reserva
     WHERE estado_reserva = 'Pendiente'
    ) as reservas_pendientes;
```

---

## 🛠️ SCRIPTS SQL

### Script de Creación Completo
```sql
-- ============================================
-- SCRIPT COMPLETO DE CREACIÓN DE BASE DE DATOS
-- LAS CABAÑITAS
-- ============================================

-- 1. CREAR TABLAS
-- Ver archivo: /database/scripts/01_crear_tablas.sql

-- 2. CREAR FUNCIONES
-- Ver archivo: /database/scripts/02_crear_funciones.sql

-- 3. CREAR TRIGGERS
-- Ver archivo: /database/scripts/03_crear_triggers.sql

-- 4. HABILITAR RLS Y CREAR POLÍTICAS
-- Ver archivo: /database/scripts/04_configurar_rls.sql

-- 5. CREAR VISTAS
-- Ver archivo: /database/scripts/05_crear_vistas.sql

-- 6. INSERTAR DATOS DE PRUEBA
-- Ver archivo: /database/scripts/06_insertar_datos_prueba.sql

-- 7. VERIFICAR INSTALACIÓN
-- Ver archivo: /database/scripts/07_verificar_instalacion.sql
```

### Verificar Estado de la Base de Datos
```sql
-- ============================================
-- SCRIPT DE VERIFICACIÓN
-- ============================================

-- 1. Verificar todas las tablas
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
ORDER BY table_name;

-- 2. Verificar RLS habilitado
SELECT
    schemaname,
    tablename,
    rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY tablename;

-- 3. Verificar políticas
SELECT
    schemaname,
    tablename,
    policyname,
    cmd
FROM pg_policies
WHERE schemaname = 'public'
ORDER BY tablename, policyname;

-- 4. Verificar funciones personalizadas
SELECT
    routine_name,
    routine_type
FROM information_schema.routines
WHERE routine_schema = 'public'
AND routine_name LIKE '%cabana%' OR routine_name LIKE '%reserva%'
ORDER BY routine_name;

-- 5. Verificar vistas
SELECT
    table_name,
    view_definition
FROM information_schema.views
WHERE table_schema = 'public'
ORDER BY table_name;

-- 6. Contar registros por tabla
SELECT 'cliente' as tabla, COUNT(*) as registros FROM cliente
UNION ALL
SELECT 'usuario', COUNT(*) FROM usuario
UNION ALL
SELECT 'cabana', COUNT(*) FROM cabana
UNION ALL
SELECT 'reserva', COUNT(*) FROM reserva
UNION ALL
SELECT 'actividad_recreativa', COUNT(*) FROM actividad_recreativa
UNION ALL
SELECT 'reserva_actividad', COUNT(*) FROM reserva_actividad
UNION ALL
SELECT 'item_inventario', COUNT(*) FROM item_inventario
UNION ALL
SELECT 'inventario_cabana', COUNT(*) FROM inventario_cabana
UNION ALL
SELECT 'prestamo_implemento', COUNT(*) FROM prestamo_implemento
UNION ALL
SELECT 'mantenimiento', COUNT(*) FROM mantenimiento
UNION ALL
SELECT 'encuesta_satisfaccion', COUNT(*) FROM encuesta_satisfaccion
UNION ALL
SELECT 'log_auditoria', COUNT(*) FROM log_auditoria
ORDER BY tabla;
```

---

## 📈 MODELO DE DATOS - RESUMEN VISUAL

### Cardinalidad de Relaciones
```
┌──────────────────────────────────────────────────────┐
│  CLIENTE (1) ────▶ (N) RESERVA                       │
│  Un cliente puede tener muchas reservas              │
│                                                      │
│  CABAÑA (1) ────▶ (N) RESERVA                        │
│  Una cabaña puede tener muchas reservas              │
│                                                      │
│  RESERVA (N) ◀────▶ (M) ACTIVIDAD_RECREATIVA         │
│  Relación N:M a través de reserva_actividad         │
│                                                      │
│  CABAÑA (1) ────▶ (N) INVENTARIO_CABAÑA              │
│  Una cabaña tiene muchos ítems de inventario         │
│                                                      │
│  ITEM_INVENTARIO (1) ────▶ (N) INVENTARIO_CABAÑA     │
│  Un ítem puede estar en muchas cabañas               │
│                                                      │
│  RESERVA (1) ────▶ (1) ENCUESTA_SATISFACCION         │
│  Una reserva tiene máximo una encuesta               │
│                                                      │
│  USUARIO (1) ────▶ (N) LOG_AUDITORIA                 │
│  Un usuario genera muchos logs                       │
└──────────────────────────────────────────────────────┘
```

---

## 🎓 BUENAS PRÁCTICAS IMPLEMENTADAS

### 1. **Normalización**
✅ Tercera Forma Normal (3FN) en todas las tablas
✅ Sin redundancia de datos
✅ Dependencias funcionales correctas

### 2. **Integridad Referencial**
✅ Claves foráneas en todas las relaciones
✅ Constraints de validación
✅ Cascadas apropiadas (CASCADE vs RESTRICT)

### 3. **Seguridad**
✅ Row Level Security habilitado
✅ Políticas específicas por rol
✅ Auditoría completa de acciones

### 4. **Performance**
✅ Índices en columnas frecuentemente consultadas
✅ Vistas para queries complejas recurrentes
✅ Campos calculados con GENERATED ALWAYS

### 5. **Mantenibilidad**
✅ Nombres descriptivos y consistentes
✅ Comentarios en tablas y columnas (opcional)
✅ Funciones reutilizables

---

