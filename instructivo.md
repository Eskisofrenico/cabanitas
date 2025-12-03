# 🏔️ LAS CABAÑITAS - SISTEMA DE GESTIÓN DE ALOJAMIENTO TURÍSTICO

## 📖 ÍNDICE
1. [Descripción del Proyecto](#descripción-del-proyecto)
2. [Stack Tecnológico](#stack-tecnológico)
3. [Instalación y Configuración](#instalación-y-configuración)
4. [Arquitectura del Sistema](#arquitectura-del-sistema)
5. [Roles y Permisos](#roles-y-permisos)
6. [Funcionalidades por Módulo](#funcionalidades-por-módulo)
7. [Reglas de Negocio](#reglas-de-negocio)
8. [Guía de Uso](#guía-de-uso)

---

## 📝 DESCRIPCIÓN DEL PROYECTO

**Las Cabañitas** es un sistema completo de gestión para un complejo turístico de cabañas ubicado en el sur de Chile. El sistema permite gestionar reservas, inventario, mantenimiento, actividades recreativas y encuestas de satisfacción.

### 🎯 Objetivos del Sistema
- **Para Clientes**: Explorar cabañas disponibles, realizar reservas, acceder a promociones
- **Para Administradores**: Control total sobre reservas, inventario, mantenimiento, reportes
- **Para Encargados**: Gestión de preparación de cabañas, inventario y mantenimiento

### 🏗️ Alcance del Proyecto
- ✅ Gestión de 3 cabañas con diferentes capacidades
- ✅ Sistema de reservas con calendario interactivo
- ✅ 5 actividades recreativas (Canopy, Termas, Senderismo, Rafting, Rápel)
- ✅ Control de inventario por cabaña
- ✅ Sistema de mantenimiento preventivo y correctivo
- ✅ Encuestas de satisfacción post-estadía
- ✅ Auditoría completa de acciones del sistema

---

## 💻 STACK TECNOLÓGICO

### Frontend
- **Framework**: Next.js 14 (App Router)
- **Lenguaje**: TypeScript
- **Estilos**: Tailwind CSS
- **UI Components**: Shadcn/ui + Lucide React (iconos)
- **Formularios**: React Hook Form + Zod (validación)
- **Estado**: Zustand
- **Fechas**: date-fns

### Backend
- **Base de Datos**: PostgreSQL (Supabase)
- **Autenticación**: Supabase Auth
- **API**: Supabase Client
- **Seguridad**: Row Level Security (RLS)

### Herramientas
- **Package Manager**: pnpm
- **Version Control**: Git
- **Deploy**: Vercel (recomendado)

---

## 🚀 INSTALACIÓN Y CONFIGURACIÓN

### 1️⃣ Prerrequisitos
```bash
# Node.js 18+ y pnpm instalados
node --version  # v18.0.0 o superior
pnpm --version  # 8.0.0 o superior
```

### 2️⃣ Clonar e Instalar Dependencias
```bash
# Clonar repositorio
git clone [URL_DEL_REPOSITORIO]
cd las-cabanitas-frontend

# Instalar dependencias
pnpm install
```

### 3️⃣ Configurar Variables de Entorno
Crear archivo `.env.local` en la raíz:
```env
NEXT_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=tu_anon_key_aqui
```

### 4️⃣ Configurar Base de Datos en Supabase
1. Crear cuenta en [Supabase](https://supabase.com)
2. Crear nuevo proyecto
3. Ejecutar scripts SQL (ubicados en `/database/scripts/`)
4. Habilitar Row Level Security (RLS) en todas las tablas
5. Crear usuarios de prueba en Authentication

### 5️⃣ Ejecutar Proyecto
```bash
# Modo desarrollo
pnpm dev

# Compilar para producción
pnpm build

# Ejecutar producción
pnpm start
```

Abrir navegador en: `http://localhost:3000`

---

## 🏛️ ARQUITECTURA DEL SISTEMA

### Estructura de Carpetas
```
las-cabanitas-frontend/
│
├── app/                          # App Router de Next.js
│   ├── (public)/                 # Rutas públicas (sin autenticación)
│   │   ├── page.tsx              # Homepage
│   │   ├── cabanas/              # Catálogo de cabañas
│   │   └── promociones/          # Promociones activas
│   │
│   ├── (auth)/                   # Rutas de autenticación
│   │   ├── login/                # Inicio de sesión
│   │   └── register/             # Registro de clientes
│   │
│   ├── (cliente)/                # Panel de cliente
│   │   ├── reservas/             # Mis reservas
│   │   ├── perfil/               # Mi perfil
│   │   └── layout.tsx            # Layout con navbar de cliente
│   │
│   ├── (admin)/                  # Panel de administrador
│   │   ├── dashboard/            # Dashboard principal
│   │   ├── reservas/             # Gestión de reservas
│   │   ├── calendario/           # Calendario de disponibilidad
│   │   ├── inventario/           # Control de inventario
│   │   ├── mantenimiento/        # Gestión de mantenimiento
│   │   ├── encuestas/            # Análisis de encuestas
│   │   ├── clientes/             # Base de datos de clientes
│   │   ├── reportes/             # Reportes y estadísticas
│   │   └── layout.tsx            # Layout con sidebar de admin
│   │
│   └── (encargado)/              # Panel de encargado
│       ├── dashboard/            # Dashboard de encargado
│       ├── inventario/           # Revisión de inventario
│       ├── mantenimiento/        # Registro de mantenimiento
│       ├── preparacion/          # Estado de cabañas
│       └── layout.tsx            # Layout con sidebar de encargado
│
├── components/                   # Componentes reutilizables
│   ├── home/                     # Componentes del homepage
│   ├── auth/                     # Componentes de autenticación
│   ├── dashboard/                # Componentes de dashboards
│   ├── reservas/                 # Componentes de reservas
│   ├── calendario/               # Calendario de reservas
│   ├── inventario/               # Componentes de inventario
│   ├── mantenimiento/            # Componentes de mantenimiento
│   └── ui/                       # Componentes base (Button, Card, etc.)
│
├── lib/                          # Utilidades y configuración
│   ├── supabase/                 # Configuración de Supabase
│   ├── types/                    # Tipos de TypeScript
│   ├── validations/              # Schemas de Zod
│   └── utils.ts                  # Funciones auxiliares
│
├── hooks/                        # Custom Hooks
│   ├── useAuth.ts                # Hook de autenticación
│   ├── useReservas.ts            # Hook de reservas
│   ├── useInventario.ts          # Hook de inventario
│   └── useMantenimiento.ts       # Hook de mantenimiento
│
└── public/                       # Archivos estáticos
    ├── images/                   # Imágenes de cabañas
    └── logo.svg                  # Logo del proyecto
```

### Base de Datos - 12 Tablas Principales
1. **cliente** - Información de clientes
2. **usuario** - Usuarios del sistema (admin, encargado)
3. **cabana** - Catálogo de cabañas
4. **reserva** - Reservas realizadas
5. **actividad_recreativa** - Actividades disponibles
6. **reserva_actividad** - Relación reservas-actividades
7. **item_inventario** - Catálogo de ítems
8. **inventario_cabana** - Inventario por cabaña
9. **prestamo_implemento** - Préstamos de equipos
10. **mantenimiento** - Registro de mantenimientos
11. **encuesta_satisfaccion** - Encuestas de clientes
12. **log_auditoria** - Auditoría del sistema

---

## 👥 ROLES Y PERMISOS

### 🔵 CLIENTE (Usuario Público)
**Acceso**: Registro propio vía formulario web

**Permisos**:
- ✅ Ver catálogo de cabañas y promociones
- ✅ Realizar reservas (con pago)
- ✅ Ver sus propias reservas
- ✅ Editar perfil personal
- ✅ Completar encuestas de satisfacción
- ❌ NO puede ver información de otros clientes
- ❌ NO puede acceder a dashboards administrativos

**Datos Requeridos para Registro**:
- RUT (validado con algoritmo chileno)
- Nombre completo
- Email (único)
- Teléfono (formato +569XXXXXXXX)
- Dirección
- Contraseña

---

### 🟢 ADMINISTRADOR
**Acceso**: Creado directamente en Supabase Auth + tabla usuario

**Permisos** (Acceso Total):
- ✅ **Reservas**: Crear, ver, editar, confirmar, cancelar todas las reservas
- ✅ **Calendario**: Ver disponibilidad global, asignar cabañas
- ✅ **Inventario**: Ver y editar inventario de todas las cabañas
- ✅ **Mantenimiento**: Programar, ejecutar, cerrar mantenimientos
- ✅ **Clientes**: Ver base de datos completa, editar, desactivar
- ✅ **Encuestas**: Ver todas las encuestas y análisis estadísticos
- ✅ **Reportes**: Generar reportes de ocupación, ingresos, satisfacción
- ✅ **Configuración**: Editar tarifas, actividades, usuarios del sistema
- ✅ **Auditoría**: Ver logs completos del sistema

**Dashboard del Administrador - Métricas Principales**:
```
┌─────────────────────────────────────────────────────┐
│  📊 DASHBOARD ADMINISTRADOR                         │
├─────────────────────────────────────────────────────┤
│                                                     │
│  📈 KPIs Principales (Cards superiores):           │
│  ┌─────────┬─────────┬─────────┬─────────┐        │
│  │ Ingresos│ Reservas│   Tasa  │Satisfac.│        │
│  │  Mes    │ Activas │ Ocupación│  Media │        │
│  │ $2.5M   │    8    │   75%   │  4.6/5 │        │
│  └─────────┴─────────┴─────────┴─────────┘        │
│                                                     │
│  📅 Calendario de Ocupación (Este Mes):            │
│  ┌───────────────────────────────────────┐         │
│  │ [Gráfico de barras por cabaña]        │         │
│  │ Cabaña 1: ████████░░ 80%              │         │
│  │ Cabaña 2: ██████░░░░ 60%              │         │
│  │ Cabaña 3: ███████████ 95%             │         │
│  └───────────────────────────────────────┘         │
│                                                     │
│  🔔 Alertas y Notificaciones:                      │
│  • 3 ítems de inventario bajo stock                │
│  • 1 mantenimiento crítico programado hoy          │
│  • 2 reservas pendientes de confirmación           │
│  • 1 encuesta con calificación baja (<3)           │
│                                                     │
│  📋 Reservas Recientes (Últimas 5):                │
│  ┌────┬────────┬────────┬────────┬────────┐       │
│  │Cod.│Cliente │Cabaña  │Entrada │Estado  │       │
│  ├────┼────────┼────────┼────────┼────────┤       │
│  │0012│Juan P. │El Roble│05-Dic  │Confirm.│       │
│  │0011│María G.│Coihues │07-Dic  │Pendien.│       │
│  └────┴────────┴────────┴────────┴────────┘       │
│                                                     │
│  📊 Gráfico de Ingresos (Últimos 6 Meses):        │
│  ┌───────────────────────────────────────┐         │
│  │ [Gráfico de línea temporal]            │         │
│  └───────────────────────────────────────┘         │
└─────────────────────────────────────────────────────┘
```

**Módulos del Administrador**:
1. **Reservas**
   - Lista completa con filtros (fecha, estado, cabaña)
   - Crear nueva reserva manual
   - Editar reserva existente
   - Cambiar estados (Confirmar, En Curso, Finalizar, Cancelar)
   - Asignar actividades recreativas
   - Registro de pagos

2. **Calendario**
   - Vista mensual con código de colores por cabaña
   - Vista semanal detallada
   - Disponibilidad en tiempo real
   - Drag & drop para reasignar reservas
   - Límite: 100 años hacia atrás desde fecha actual

3. **Inventario**
   - Lista de inventario por cabaña
   - Alertas de ítems faltantes (cantidad_actual < cantidad_esperada)
   - Editar cantidades actuales
   - Registrar reposiciones
   - Historial de cambios

4. **Mantenimiento**
   - Lista de mantenimientos (filtros por estado y urgencia)
   - Programar nuevo mantenimiento
   - Asignar técnicos externos
   - Registrar costos (mano de obra + materiales)
   - Cerrar mantenimientos con descripción de solución

5. **Clientes**
   - Base de datos completa
   - Búsqueda por RUT, nombre, email
   - Ver historial de reservas por cliente
   - Notas de comportamiento
   - Desactivar/reactivar clientes

6. **Encuestas**
   - Lista de todas las encuestas
   - Filtros por calificación
   - Análisis estadístico por período
   - Alertas automáticas (calificación < 3)
   - Exportar a Excel/PDF

7. **Reportes**
   - Reporte de ocupación por período
   - Reporte de ingresos detallado
   - Actividades más populares
   - Análisis de satisfacción
   - Comparativa de temporadas

8. **Configuración**
   - Editar información de cabañas
   - Ajustar tarifas por temporada
   - Gestionar actividades recreativas
   - Administrar usuarios del sistema
   - Configuración general

---

### 🟡 ENCARGADO DE CABAÑAS
**Acceso**: Creado por administrador en Supabase Auth + tabla usuario

**Permisos** (Limitados):
- ✅ **Inventario**: Ver y actualizar inventario de todas las cabañas
- ✅ **Mantenimiento**: Ver, crear y actualizar mantenimientos
- ✅ **Preparación**: Cambiar estado de cabañas (Lista, En Preparación, Ocupada)
- ✅ **Préstamos**: Registrar préstamos y devoluciones de implementos
- ❌ NO puede ver información sensible de clientes
- ❌ NO puede crear/editar reservas
- ❌ NO puede ver reportes financieros
- ❌ NO puede acceder a logs de auditoría

**Dashboard del Encargado - Vista Operativa**:
```
┌─────────────────────────────────────────────────────┐
│  🔧 DASHBOARD ENCARGADO                             │
├─────────────────────────────────────────────────────┤
│                                                     │
│  📋 Tareas Prioritarias Hoy:                       │
│  ┌──────────────────────────────────────┐          │
│  │ ⚠️  1 Mantenimiento Crítico           │          │
│  │     Cabaña 3 - Problema agua caliente │          │
│  │                                        │          │
│  │ 🔴 3 Ítems de Inventario Faltantes    │          │
│  │     Cabaña 1 - 1 Juego de toallas     │          │
│  │     Cabaña 2 - 1 Frazada               │          │
│  │     Cabaña 3 - 1 Vajilla completa     │          │
│  │                                        │          │
│  │ 🏠 2 Cabañas para Preparar             │          │
│  │     Cabaña 1 - Check-out hoy 11:00    │          │
│  │     Cabaña 2 - Check-in mañana 15:00  │          │
│  └──────────────────────────────────────┘          │
│                                                     │
│  📊 Estado de Cabañas:                             │
│  ┌────────────┬─────────────┬──────────┐          │
│  │Cabaña      │Estado       │Próxima   │          │
│  ├────────────┼─────────────┼──────────┤          │
│  │El Roble    │🟢 Ocupada    │Check-out │          │
│  │            │             │Hoy 11:00 │          │
│  ├────────────┼─────────────┼──────────┤          │
│  │Los Coihues │🟡 En Prep.   │Check-in  │          │
│  │            │             │Hoy 15:00 │          │
│  ├────────────┼─────────────┼──────────┤          │
│  │Alto Pinar  │🔴 Manten.    │Reparación│          │
│  │            │             │en proceso│          │
│  └────────────┴─────────────┴──────────┘          │
│                                                     │
│  🛠️ Mantenimientos Pendientes (3):                 │
│  • Cabaña 3 - Agua caliente (Crítico)              │
│  • Cabaña 2 - Ventana quebrada (Alto)              │
│  • Cabaña 1 - Grifo cocina (Medio)                 │
│                                                     │
│  📦 Préstamos Activos (4):                          │
│  • 2 Equipos de trekking - Reserva #0006           │
│  • 3 Equipos de trekking - Reserva #0007           │
│  • 1 Juego de asado - Reserva #0006                │
│  • 2 Juegos de asado - Reserva #0007               │
└─────────────────────────────────────────────────────┘
```

**Módulos del Encargado**:
1. **Inventario**
   - Ver inventario de todas las cabañas
   - Actualizar cantidades actuales después de revisión
   - Marcar estado general (Nuevo, Bueno, Regular, Malo)
   - Ver alertas de ítems faltantes
   - NO puede eliminar ítems

2. **Mantenimiento**
   - Ver lista de mantenimientos
   - Crear nuevo registro de mantenimiento
   - Actualizar estado (Programado → En Proceso → Completado)
   - Registrar costos de materiales
   - Subir fotos del problema/solución

3. **Preparación de Cabañas**
   - Lista de cabañas con estado actual
   - Cambiar estado: Lista / En Preparación / Ocupada / Mantenimiento
   - Checklist de tareas de preparación
   - Registrar observaciones

4. **Préstamos de Implementos**
   - Registrar nuevos préstamos
   - Actualizar devoluciones
   - Marcar estado: Devuelto OK / Dañado / No Devuelto
   - Calcular cobros por daños

---

## 🌐 FUNCIONALIDADES POR MÓDULO

### 1️⃣ HOMEPAGE (Público)

**Ruta**: `/`

**Secciones**:
```
┌──────────────────────────────────────────┐
│  HERO SECTION                            │
│  - Imagen panorámica de las cabañas      │
│  - Título: "Vive la Naturaleza"          │
│  - Botón CTA: "Reserva Ahora"            │
└──────────────────────────────────────────┘

┌──────────────────────────────────────────┐
│  NUESTRAS CABAÑAS                        │
│  ┌─────┐  ┌─────┐  ┌─────┐              │
│  │  C1 │  │  C2 │  │  C3 │              │
│  │Roble│  │Coih.│  │Pinar│              │
│  └─────┘  └─────┘  └─────┘              │
│  - Galería de imágenes                   │
│  - Capacidad, dormitorios, baños         │
│  - Precio desde: $45.000/noche           │
│  - Botón: "Ver Detalles"                 │
└──────────────────────────────────────────┘

┌──────────────────────────────────────────┐
│  PROMOCIONES ACTIVAS                     │
│  🎉 20% OFF Temporada Baja (Junio-Nov)   │
│  🎁 4ta Noche Gratis en Temporada Alta   │
│  👨‍👩‍👧‍👦 Descuento Familiar: -15% (5+ pers) │
└──────────────────────────────────────────┘

┌──────────────────────────────────────────┐
│  ACTIVIDADES RECREATIVAS                 │
│  - Canopy                                │
│  - Termas naturales                      │
│  - Senderismo guiado                     │
│  - Rafting                               │
│  - Rápel                                 │
└──────────────────────────────────────────┘

┌──────────────────────────────────────────┐
│  TESTIMONIOS                             │
│  - Calificación promedio: 4.6/5          │
│  - Últimas 3 reseñas destacadas          │
└──────────────────────────────────────────┘

┌──────────────────────────────────────────┐
│  FOOTER                                  │
│  - Contacto                              │
│  - Redes sociales                        │
│  - Políticas                             │
└──────────────────────────────────────────┘
```

**Navbar**:
- Logo + "Las Cabañitas"
- Menú: Inicio | Cabañas | Promociones | Actividades | Contacto
- Botones: **Iniciar Sesión** | **Registrarse**

---

### 2️⃣ LOGIN Y REGISTRO

#### **Login** (`/auth/login`)
**Formulario**:
```typescript
{
  email: string,          // Validación: formato email
  password: string,       // Mínimo 6 caracteres
  remember: boolean       // Checkbox "Recordar sesión"
}
```

**Flujo**:
1. Usuario ingresa credenciales
2. Sistema valida con Supabase Auth
3. Si exitoso → Redirige según rol:
   - Cliente → `/cliente/dashboard`
   - Administrador → `/admin/dashboard`
   - Encargado → `/encargado/dashboard`
4. Si falla → Muestra error + incrementa `intentos_fallidos`
5. Después de 5 intentos → Bloquea cuenta (estado = 'Bloqueado')

---

#### **Registro** (`/auth/register`)
**Formulario**:
```typescript
{
  rut: string,            // Validación: algoritmo chileno
  nombre: string,         // Mínimo 3 caracteres
  telefono: string,       // Formato: +569XXXXXXXX
  email: string,          // Único en sistema
  direccion: string,
  password: string,       // Mínimo 8 caracteres, 1 mayúscula, 1 número
  confirmPassword: string // Debe coincidir con password
}
```

**Validaciones**:
- RUT: Algoritmo de verificación chileno (módulo 11)
- Email: Formato válido + único en BD
- Teléfono: Regex `^\+569\d{8}$`
- Contraseña: Mínimo 8 caracteres, 1 mayúscula, 1 minúscula, 1 número

**Flujo**:
1. Usuario completa formulario
2. Frontend valida con Zod
3. Si válido → Crear usuario en Supabase Auth
4. Crear registro en tabla `cliente`
5. Enviar email de verificación
6. Redirigir a `/auth/login` con mensaje de éxito

---

### 3️⃣ CALENDARIO DE RESERVAS

**Ruta**: `/admin/calendario` (Administrador) | `/reservar` (Cliente)

**Características**:
- **Rango de fechas**: Desde 100 años atrás hasta infinito hacia el futuro
- **Vista Mensual**: Grid de días con disponibilidad por cabaña
- **Vista Semanal**: Detalle hora por hora (opcional)
- **Código de Colores**:
  - 🟢 Verde: Disponible
  - 🟡 Amarillo: Reserva Pendiente
  - 🔵 Azul: Reserva Confirmada
  - 🔴 Rojo: Ocupada / En Curso
  - ⚫ Gris: Mantenimiento / Fuera de Servicio

**Interacciones**:
- Click en día → Ver detalles de disponibilidad
- Drag & drop (solo admin) → Mover reserva
- Filtros: Por cabaña, por estado
- Navegación: Botones ⬅️ Mes Anterior | Mes Actual | Mes Siguiente ➡️

**Límite de 100 años hacia atrás**:
```typescript
const MIN_DATE = new Date();
MIN_DATE.setFullYear(MIN_DATE.getFullYear() - 100);

// En el calendario
if (selectedDate < MIN_DATE) {
  showError("No se puede seleccionar una fecha anterior a 100 años");
  return;
}
```

---

### 4️⃣ SISTEMA DE RESERVAS

#### **Crear Reserva (Cliente)**
**Ruta**: `/cliente/reservar/nueva`

**Paso 1: Seleccionar Cabaña y Fechas**
```
┌──────────────────────────────────────────┐
│  Cabaña: [Dropdown: El Roble ▼]         │
│  Fecha Entrada: [10/12/2024 📅]          │
│  Fecha Salida:  [13/12/2024 📅]          │
│  Personas: [4]                           │
│  [Verificar Disponibilidad]              │
└──────────────────────────────────────────┘
```

**Paso 2: Actividades Recreativas (Opcional)**
```
┌──────────────────────────────────────────┐
│  ☑️ Canopy - $15,000/persona              │
│     Fecha: [11/12/2024 📅]               │
│     Personas: [4]  Subtotal: $60,000     │
│                                          │
│  ☑️ Termas - $8,000/persona               │
│     Fecha: [12/12/2024 📅]               │
│     Personas: [4]  Subtotal: $32,000     │
└──────────────────────────────────────────┘
```

**Paso 3: Resumen y Pago**
```
┌──────────────────────────────────────────┐
│  RESUMEN DE RESERVA                      │
│  ────────────────────────────────────    │
│  Cabaña El Roble (3 noches)              │
│  Tarifa: $60,000 x 3 = $180,000          │
│                                          │
│  Actividades:                            │
│  • Canopy: $60,000                       │
│  • Termas: $32,000                       │
│  ────────────────────────────────────    │
│  TOTAL: $272,000                         │
│                                          │
│  Método de pago:                         │
│  ○ Transferencia                         │
│  ○ Tarjeta de crédito/débito             │
│                                          │
│  [Confirmar Reserva]                     │
└──────────────────────────────────────────┘
```

#### **Gestionar Reservas (Administrador)**
**Ruta**: `/admin/reservas`

**Lista de Reservas**:
- Tabla con filtros (estado, fecha, cabaña)
- Acciones: Ver, Editar, Confirmar, Cancelar
- Búsqueda por código de reserva o RUT de cliente
- Exportar a Excel

**Estados de Reserva**:
1. **Pendiente**: Creada, esperando confirmación de pago
2. **Confirmada**: Pago recibido, reserva asegurada
3. **En_Curso**: Cliente ya hizo check-in
4. **Finalizada**: Check-out realizado
5. **Cancelada**: Reserva anulada

**Transiciones de Estado Permitidas**:
```
Pendiente → Confirmada → En_Curso → Finalizada
    ↓
Cancelada
```

---

## 📋 REGLAS DE NEGOCIO

### 🏠 Cabañas
1. No puede haber 2 reservas confirmadas/en curso con fechas solapadas para la misma cabaña
2. Tarifas varían por temporada:
   - **Alta** (Dic, Ene, Feb): Precio máximo
   - **Media** (Mar, Jul): Precio medio
   - **Baja** (Abr, May, Jun, Ago, Sep, Oct, Nov): Precio mínimo
3. Estado "Mantenimiento" bloquea la cabaña para reservas

### 📅 Reservas
1. Fecha de salida SIEMPRE debe ser posterior a fecha de entrada
2. Cantidad de personas no puede exceder capacidad de cabaña
3. Monto pagado no puede superar monto total
4. Código de reserva único: `RES-YYYY-XXXX`
5. Cliente solo puede tener 1 encuesta por reserva

### 📦 Inventario
1. Alerta automática cuando `cantidad_actual < cantidad_esperada`
2. Solo encargados y administradores pueden actualizar inventario
3. Cada ítem tiene fecha de última revisión

### 🔧 Mantenimiento
1. Urgencia "Crítica" debe ejecutarse en máximo 24 horas
2. Costo total = costo_mano_obra + costo_materiales (auto-calculado)
3. Estado "En_Proceso" bloquea la cabaña automáticamente
4. Solo puede cerrarse con descripción de solución

### 📊 Encuestas
1. Solo se puede completar después de check-out (estado = Finalizada)
2. Calificación promedio se calcula automáticamente
3. Alerta automática si calificación_general < 3.0

### 🔐 Auditoría
1. Logs NO pueden modificarse ni eliminarse
2. Retención mínima: 2 años
3. Solo administradores pueden ver logs

---

## 📚 GUÍA DE USO

### Para Clientes

#### 1. Registrarse
1. Ir a `/auth/register`
2. Completar formulario con datos personales
3. Verificar email recibido
4. Iniciar sesión en `/auth/login`

#### 2. Realizar una Reserva
1. Explorar cabañas en homepage
2. Click en "Reservar Ahora"
3. Seleccionar cabaña, fechas y cantidad de personas
4. Agregar actividades recreativas (opcional)
5. Revisar resumen y total
6. Completar pago
7. Recibir confirmación por email

#### 3. Gestionar Mis Reservas
1. Ir a `/cliente/reservas`
2. Ver lista de reservas (pasadas, actuales, futuras)
3. Ver detalles de cada reserva
4. Cancelar reserva (solo si estado = Pendiente)

#### 4. Completar Encuesta
1. Después del check-out, ir a `/cliente/encuestas`
2. Seleccionar reserva finalizada
3. Calificar cabaña, limpieza, equipos, atención, actividades
4. Dejar comentarios y sugerencias
5. Enviar encuesta

---

### Para Administradores

#### 1. Dashboard Principal
1. Iniciar sesión como administrador
2. Ver KPIs principales (ingresos, ocupación, satisfacción)
3. Revisar alertas del día
4. Acceder a módulos desde sidebar

#### 2. Gestionar Reservas
1. Ir a `/admin/reservas`
2. Filtrar por estado, fecha o cabaña
3. Crear reserva manual: Click en "Nueva Reserva"
4. Confirmar reservas pendientes
5. Realizar check-in/check-out
6. Cancelar reservas si necesario

#### 3. Calendario de Disponibilidad
1. Ir a `/admin/calendario`
2. Ver ocupación mensual con código de colores
3. Identificar períodos de alta/baja ocupación
4. Planificar mantenimientos en períodos libres

#### 4. Control de Inventario
1. Ir a `/admin/inventario`
2. Ver alertas de ítems faltantes
3. Actualizar cantidades después de revisión
4. Programar reposiciones

#### 5. Gestión de Mantenimiento
1. Ir a `/admin/mantenimiento`
2. Ver mantenimientos pendientes ordenados por urgencia
3. Crear nuevo mantenimiento: Click en "Programar"
4. Asignar técnico externo si necesario
5. Actualizar estado a "En Proceso"
6. Registrar costos y solución
7. Cerrar mantenimiento

#### 6. Análisis de Encuestas
1. Ir a `/admin/encuestas`
2. Ver calificación promedio general
3. Filtrar encuestas por período
4. Identificar áreas de mejora
5. Responder a comentarios negativos

#### 7. Reportes
1. Ir a `/admin/reportes`
2. Seleccionar tipo de reporte
3. Definir rango de fechas
4. Generar reporte
5. Exportar a Excel o PDF

---

### Para Encargados

#### 1. Dashboard Operativo
1. Iniciar sesión como encargado
2. Ver tareas prioritarias del día
3. Revisar estado de cabañas
4. Atender alertas de inventario y mantenimiento

#### 2. Revisión de Inventario
1. Ir a `/encargado/inventario`
2. Seleccionar cabaña a revisar
3. Verificar cada ítem físicamente
4. Actualizar cantidad actual
5. Marcar estado general
6. Guardar cambios

#### 3. Registro de Mantenimiento
1. Ir a `/encargado/mantenimiento`
2. Detectar problema en cabaña
3. Crear nuevo registro de mantenimiento
4. Definir nivel de urgencia
5. Subir fotos del problema
6. Notificar a administrador si es crítico

#### 4. Preparación de Cabañas
1. Ir a `/encargado/preparacion`
2. Ver lista de cabañas con próximos check-in/out
3. Cambiar estado a "En Preparación"
4. Completar checklist:
   - ✅ Limpieza profunda
   - ✅ Revisión de inventario
   - ✅ Verificación de electrodomésticos
   - ✅ Cambio de ropa de cama
   - ✅ Reposición de insumos
5. Cambiar estado a "Lista"

#### 5. Préstamos de Implementos
1. Ir a `/encargado/prestamos`
2. Cliente solicita equipo (ej: trekking)
3. Registrar préstamo:
   - Reserva asociada
   - Ítem prestado
   - Cantidad
   - Fecha de devolución esperada
4. Al devolver:
   - Verificar estado del equipo
   - Marcar: Devuelto OK / Dañado / No Devuelto
   - Registrar cobro si aplica

---

## 🔒 SEGURIDAD

### Row Level Security (RLS)
- Todas las tablas tienen RLS habilitado
- Políticas específicas por rol
- Clientes solo ven sus propios datos
- Logs de auditoría solo para administradores

### Autenticación
- Supabase Auth con JWT tokens
- Sesiones con expiración
- Bloqueo automático después de 5 intentos fallidos
- Recuperación de contraseña vía email

### Validaciones
- Frontend: Zod schemas
- Backend: PostgreSQL constraints
- Sanitización de inputs
- Prevención de SQL injection

---

## 📱 RESPONSIVE DESIGN

El sistema es completamente responsive:
- **Desktop** (1024px+): Sidebar expandido, tablas completas
- **Tablet** (768px-1023px): Sidebar colapsable, tablas con scroll horizontal
- **Mobile** (< 768px): Menú hamburguesa, cards en lugar de tablas

---

## 🚀 DEPLOY

### Vercel (Recomendado)
```bash
# Instalar Vercel CLI
pnpm add -g vercel

# Desplegar
vercel

# Variables de entorno en Vercel Dashboard
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
```

### Otras Opciones
- Netlify
- AWS Amplify
- Railway
- Render

---

## 📞 SOPORTE

**Equipo de Desarrollo**:
- Ignacio López (Scrum Master)
- Gerardo Millán (Backend/Testing)
- Mauricio Orellana (Frontend/UX)

**Profesor Guía**:
- Emilio Andrés Yáñez Veloso

**Institución**:
- INACAP - Área de Informática

---

## 📄 LICENCIA

Este proyecto es parte de un trabajo académico para INACAP.

© 2025 Las Cabañitas - Todos los derechos reservados

---

## 📝 CHANGELOG

### Versión 1.0.0 (Diciembre 2024)
- ✅ Sistema base implementado
- ✅ 12 tablas de base de datos
- ✅ Autenticación multi-rol
- ✅ CRUD completo de reservas
- ✅ Sistema de inventario
- ✅ Gestión de mantenimiento
- ✅ Dashboard para admin y encargado
- ✅ Homepage con catálogo de cabañas

### Próximas Versiones
- 🔜 Sistema de notificaciones push
- 🔜 Chat en vivo con soporte
- 🔜 Integración con pasarelas de pago
- 🔜 App móvil nativa
- 🔜 Sistema de fidelización de clientes

---
