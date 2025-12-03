
export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      cliente: {
        Row: {
          id_cliente: number
          rut: string
          nombre: string
          telefono: string
          email: string
          direccion: string
          estado: 'Activo' | 'Inactivo'
          fecha_registro: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['cliente']['Row'], 'id_cliente' | 'fecha_registro' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['cliente']['Insert']>
      }
      usuario: {
        Row: {
          id_usuario: number
          auth_user_id: string
          nombre_usuario: string
          nombre_completo: string
          email: string
          rol: 'Administrador' | 'Encargado_Cabanas'
          estado: 'Activo' | 'Inactivo' | 'Bloqueado'
          intentos_fallidos: number
          fecha_creacion: string
          ultimo_acceso: string | null
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['usuario']['Row'], 'id_usuario' | 'fecha_creacion' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['usuario']['Insert']>
      }
      cabana: {
        Row: {
          id_cabana: number
          codigo_cabana: string
          nombre: string
          descripcion: string | null
          capacidad_personas: number
          numero_dormitorios: number
          numero_banos: number
          tarifa_base_temporada_baja: number
          tarifa_base_temporada_media: number
          tarifa_base_temporada_alta: number
          servicios: string[] | null
          estado: 'Disponible' | 'Mantenimiento' | 'Fuera_Servicio'
          fecha_creacion: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['cabana']['Row'], 'id_cabana' | 'fecha_creacion' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['cabana']['Insert']>
      }
      reserva: {
        Row: {
          id_reserva: number
          codigo_reserva: string
          id_cliente: number
          id_cabana: number
          fecha_entrada: string
          fecha_salida: string
          cantidad_personas: number
          monto_total: number
          monto_pagado: number
          estado_reserva: 'Pendiente' | 'Confirmada' | 'En_Curso' | 'Finalizada' | 'Cancelada'
          fecha_registro: string
          fecha_confirmacion: string | null
          observaciones: string | null
          id_usuario_registro: number
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['reserva']['Row'], 'id_reserva' | 'fecha_registro' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['reserva']['Insert']>
      }
      actividad_recreativa: {
        Row: {
          id_actividad: number
          nombre_actividad: string
          descripcion: string | null
          costo_por_persona: number
          duracion_horas: number | null
          capacidad_minima: number | null
          capacidad_maxima: number | null
          requiere_equipo_especial: boolean
          observaciones: string | null
          estado: 'Activa' | 'Inactiva' | 'Temporal'
        }
        Insert: Omit<Database['public']['Tables']['actividad_recreativa']['Row'], 'id_actividad'>
        Update: Partial<Database['public']['Tables']['actividad_recreativa']['Insert']>
      }
      reserva_actividad: {
        Row: {
          id_reserva_actividad: number
          id_reserva: number
          id_actividad: number
          cantidad_personas: number
          fecha_programada: string
          costo_total: number
          estado: 'Programada' | 'Realizada' | 'Cancelada'
          observaciones: string | null
        }
        Insert: Omit<Database['public']['Tables']['reserva_actividad']['Row'], 'id_reserva_actividad'>
        Update: Partial<Database['public']['Tables']['reserva_actividad']['Insert']>
      }
      item_inventario: {
        Row: {
          id_item: number
          codigo_item: string
          nombre_item: string
          descripcion: string | null
          categoria: 'Cocina' | 'Dormitorio' | 'Baño' | 'Sala' | 'Exterior' | 'Recreativo'
          valor_reposicion: number | null
          es_fragil: boolean
          requiere_mantenimiento: boolean
          observaciones: string | null
        }
        Insert: Omit<Database['public']['Tables']['item_inventario']['Row'], 'id_item'>
        Update: Partial<Database['public']['Tables']['item_inventario']['Insert']>
      }
      inventario_cabana: {
        Row: {
          id_inventario: number
          id_cabana: number
          id_item: number
          cantidad_esperada: number
          cantidad_actual: number
          estado_general: 'Nuevo' | 'Bueno' | 'Regular' | 'Malo' | 'Requiere_Reemplazo'
          fecha_ultima_revision: string | null
          observaciones: string | null
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['inventario_cabana']['Row'], 'id_inventario' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['inventario_cabana']['Insert']>
      }
      prestamo_implemento: {
        Row: {
          id_prestamo: number
          id_reserva: number
          id_item: number
          cantidad: number
          fecha_prestamo: string
          fecha_devolucion_esperada: string
          fecha_devolucion_real: string | null
          estado_devolucion: 'Pendiente' | 'Devuelto_OK' | 'Devuelto_Danado' | 'No_Devuelto'
          observaciones_prestamo: string | null
          observaciones_devolucion: string | null
          monto_cobrado: number
        }
        Insert: Omit<Database['public']['Tables']['prestamo_implemento']['Row'], 'id_prestamo' | 'fecha_prestamo'>
        Update: Partial<Database['public']['Tables']['prestamo_implemento']['Insert']>
      }
      mantenimiento: {
        Row: {
          id_mantenimiento: number
          id_cabana: number
          tipo_mantenimiento: 'Preventivo' | 'Correctivo'
          fecha_programada: string
          fecha_ejecucion: string | null
          descripcion_problema: string | null
          descripcion_solucion: string | null
          area_afectada: string | null
          nivel_urgencia: 'Baja' | 'Media' | 'Alta' | 'Critica'
          requiere_tecnico_externo: boolean
          nombre_tecnico: string | null
          costo_mano_obra: number
          costo_materiales: number
          costo_total: number
          estado: 'Programado' | 'En_Proceso' | 'Completado' | 'Cancelado'
          id_usuario_registro: number
          fecha_creacion: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['mantenimiento']['Row'], 'id_mantenimiento' | 'fecha_creacion' | 'updated_at' | 'costo_total'>
        Update: Partial<Database['public']['Tables']['mantenimiento']['Insert']>
      }
      encuesta_satisfaccion: {
        Row: {
          id_encuesta: number
          id_reserva: number
          calificacion_cabana: number
          calificacion_limpieza: number
          calificacion_equipos: number
          calificacion_atencion: number
          calificacion_actividades: number | null
          calificacion_general: number
          comentarios: string | null
          sugerencias: string | null
          recomendaria: boolean | null
          fecha_encuesta: string
        }
        Insert: Omit<Database['public']['Tables']['encuesta_satisfaccion']['Row'], 'id_encuesta' | 'fecha_encuesta' | 'calificacion_general'>
        Update: Partial<Database['public']['Tables']['encuesta_satisfaccion']['Insert']>
      }
      log_auditoria: {
        Row: {
          id_log: number
          id_usuario: number
          accion: 'INSERT' | 'UPDATE' | 'DELETE' | 'LOGIN' | 'LOGOUT'
          tabla_afectada: string
          id_registro_afectado: number | null
          datos_anteriores: Json | null
          datos_nuevos: Json | null
          direccion_ip: string | null
          fecha_hora: string
          descripcion: string | null
        }
        Insert: Omit<Database['public']['Tables']['log_auditoria']['Row'], 'id_log' | 'fecha_hora'>
        Update: never
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
  }
}

