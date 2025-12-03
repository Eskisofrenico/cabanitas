// Tipos auxiliares y helpers
import { Database } from './database.types'

// Tipos de tablas
export type Cliente = Database['public']['Tables']['cliente']['Row']
export type Usuario = Database['public']['Tables']['usuario']['Row']
export type Cabana = Database['public']['Tables']['cabana']['Row']
export type Reserva = Database['public']['Tables']['reserva']['Row']
export type ActividadRecreativa = Database['public']['Tables']['actividad_recreativa']['Row']
export type ReservaActividad = Database['public']['Tables']['reserva_actividad']['Row']
export type ItemInventario = Database['public']['Tables']['item_inventario']['Row']
export type InventarioCabana = Database['public']['Tables']['inventario_cabana']['Row']
export type PrestamoImplemento = Database['public']['Tables']['prestamo_implemento']['Row']
export type Mantenimiento = Database['public']['Tables']['mantenimiento']['Row']
export type EncuestaSatisfaccion = Database['public']['Tables']['encuesta_satisfaccion']['Row']
export type LogAuditoria = Database['public']['Tables']['log_auditoria']['Row']

// Tipos de inserción
export type ClienteInsert = Database['public']['Tables']['cliente']['Insert']
export type UsuarioInsert = Database['public']['Tables']['usuario']['Insert']
export type CabanaInsert = Database['public']['Tables']['cabana']['Insert']
export type ReservaInsert = Database['public']['Tables']['reserva']['Insert']
export type ActividadRecreativaInsert = Database['public']['Tables']['actividad_recreativa']['Insert']
export type ReservaActividadInsert = Database['public']['Tables']['reserva_actividad']['Insert']
export type ItemInventarioInsert = Database['public']['Tables']['item_inventario']['Insert']
export type InventarioCabanaInsert = Database['public']['Tables']['inventario_cabana']['Insert']
export type PrestamoImplementoInsert = Database['public']['Tables']['prestamo_implemento']['Insert']
export type MantenimientoInsert = Database['public']['Tables']['mantenimiento']['Insert']
export type EncuestaSatisfaccionInsert = Database['public']['Tables']['encuesta_satisfaccion']['Insert']

// Tipos de actualización
export type ClienteUpdate = Database['public']['Tables']['cliente']['Update']
export type UsuarioUpdate = Database['public']['Tables']['usuario']['Update']
export type CabanaUpdate = Database['public']['Tables']['cabana']['Update']
export type ReservaUpdate = Database['public']['Tables']['reserva']['Update']

// Tipos de roles
export type Rol = 'Administrador' | 'Encargado_Cabanas'

// Tipos de estados
export type EstadoCliente = 'Activo' | 'Inactivo'
export type EstadoUsuario = 'Activo' | 'Inactivo' | 'Bloqueado'
export type EstadoCabana = 'Disponible' | 'Mantenimiento' | 'Fuera_Servicio'
export type EstadoReserva = 'Pendiente' | 'Confirmada' | 'En_Curso' | 'Finalizada' | 'Cancelada'
export type EstadoActividad = 'Activa' | 'Inactiva' | 'Temporal'
export type EstadoReservaActividad = 'Programada' | 'Realizada' | 'Cancelada'
export type EstadoInventario = 'Nuevo' | 'Bueno' | 'Regular' | 'Malo' | 'Requiere_Reemplazo'
export type EstadoDevolucion = 'Pendiente' | 'Devuelto_OK' | 'Devuelto_Danado' | 'No_Devuelto'
export type EstadoMantenimiento = 'Programado' | 'En_Proceso' | 'Completado' | 'Cancelado'
export type NivelUrgencia = 'Baja' | 'Media' | 'Alta' | 'Critica'
export type TipoMantenimiento = 'Preventivo' | 'Correctivo'

