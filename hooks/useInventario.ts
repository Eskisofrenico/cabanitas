'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { InventarioCabana } from '@/lib/types'

export function useInventario(cabanaId?: number) {
  const [inventario, setInventario] = useState<InventarioCabana[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const supabase = createClient()

  useEffect(() => {
    fetchInventario()
  }, [cabanaId])

  const fetchInventario = async () => {
    try {
      setLoading(true)
      let query = supabase
        .from('inventario_cabana')
        .select('*')

      if (cabanaId) {
        query = query.eq('id_cabana', cabanaId)
      }

      const { data, error } = await query.order('id_cabana', { ascending: true })

      if (error) throw error
      setInventario(data || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar inventario')
    } finally {
      setLoading(false)
    }
  }

  return {
    inventario,
    loading,
    error,
    refetch: fetchInventario,
  }
}

