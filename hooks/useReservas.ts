'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Reserva } from '@/lib/types'

export function useReservas() {
  const [reservas, setReservas] = useState<Reserva[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const supabase = createClient()

  useEffect(() => {
    fetchReservas()
  }, [])

  const fetchReservas = async () => {
    try {
      setLoading(true)
      const { data, error } = await supabase
        .from('reserva')
        .select('*')
        .order('fecha_registro', { ascending: false })

      if (error) throw error
      setReservas(data || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar reservas')
    } finally {
      setLoading(false)
    }
  }

  return {
    reservas,
    loading,
    error,
    refetch: fetchReservas,
  }
}

