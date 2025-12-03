import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

/**
 * Combina clases de Tailwind CSS de forma segura
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Formatea un número como moneda chilena
 */
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('es-CL', {
    style: 'currency',
    currency: 'CLP',
    minimumFractionDigits: 0,
  }).format(amount)
}

/**
 * Formatea una fecha en formato chileno
 */
export function formatDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return new Intl.DateTimeFormat('es-CL', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(d)
}

/**
 * Formatea una fecha con hora
 */
export function formatDateTime(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return new Intl.DateTimeFormat('es-CL', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d)
}

/**
 * Valida RUT chileno
 */
export function validateRUT(rut: string): boolean {
  // Eliminar puntos y guiones
  const cleanRUT = rut.replace(/\./g, '').replace(/-/g, '')
  
  // Verificar formato básico
  if (!/^\d{7,9}[0-9kK]$/.test(cleanRUT)) {
    return false
  }

  const rutNumber = cleanRUT.slice(0, -1)
  const dv = cleanRUT.slice(-1).toUpperCase()

  // Calcular dígito verificador
  let sum = 0
  let multiplier = 2

  for (let i = rutNumber.length - 1; i >= 0; i--) {
    sum += parseInt(rutNumber[i]) * multiplier
    multiplier = multiplier === 7 ? 2 : multiplier + 1
  }

  const remainder = sum % 11
  const calculatedDV = remainder < 2 ? remainder.toString() : (11 - remainder).toString()
  const finalDV = calculatedDV === '11' ? '0' : calculatedDV === '10' ? 'K' : calculatedDV

  return finalDV === dv
}

/**
 * Formatea RUT con puntos y guión
 */
export function formatRUT(rut: string): string {
  const cleanRUT = rut.replace(/\./g, '').replace(/-/g, '')
  if (cleanRUT.length < 8) return rut

  const rutNumber = cleanRUT.slice(0, -1)
  const dv = cleanRUT.slice(-1).toUpperCase()

  // Agregar puntos
  const formatted = rutNumber.replace(/\B(?=(\d{3})+(?!\d))/g, '.')

  return `${formatted}-${dv}`
}

/**
 * Obtiene el nombre de la temporada según el mes
 */
export function getTemporada(fecha: Date | string): 'Alta' | 'Media' | 'Baja' {
  const d = typeof fecha === 'string' ? new Date(fecha) : fecha
  const mes = d.getMonth() + 1 // getMonth() retorna 0-11

  if (mes === 12 || mes === 1 || mes === 2) {
    return 'Alta'
  } else if (mes === 3 || mes === 7) {
    return 'Media'
  } else {
    return 'Baja'
  }
}

/**
 * Calcula el número de noches entre dos fechas
 */
export function calcularNoches(fechaEntrada: Date | string, fechaSalida: Date | string): number {
  const entrada = typeof fechaEntrada === 'string' ? new Date(fechaEntrada) : fechaEntrada
  const salida = typeof fechaSalida === 'string' ? new Date(fechaSalida) : fechaSalida
  
  const diffTime = salida.getTime() - entrada.getTime()
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
  
  return diffDays > 0 ? diffDays : 0
}

