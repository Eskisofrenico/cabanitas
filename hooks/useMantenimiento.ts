'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Mantenimiento } from '@/lib/types'

export function useMantenimiento(cabanaId?: number) {
  const [mantenimientos, setMantenimientos] = useState<Mantenimiento[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const supabase = createClient()

  useEffect(() => {
    fetchMantenimientos()
  }, [cabanaId])

  const fetchMantenimientos = async () => {
    try {
      setLoading(true)
      let query = supabase
        .from('mantenimiento')
        .select('*')

      if (cabanaId) {
        query = query.eq('id_cabana', cabanaId)
      }

      const { data, error } = await query
        .order('fecha_programada', { ascending: true })

      if (error) throw error
      setMantenimientos(data || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar mantenimientos')
    } finally {
      setLoading(false)
    }
  }

  return {
    mantenimientos,
    loading,
    error,
    refetch: fetchMantenimientos,
  }
}

