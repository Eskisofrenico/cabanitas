import { z } from 'zod'

export const loginSchema = z.object({
  email: z.string().email('Email inválido'),
  password: z.string().min(6, 'La contraseña debe tener al menos 6 caracteres'),
  remember: z.boolean(),
})

export type LoginFormData = z.infer<typeof loginSchema>

export const registerSchema = z.object({
  rut: z.string().min(8, 'RUT inválido').max(12, 'RUT inválido'),
  nombre: z.string().min(3, 'El nombre debe tener al menos 3 caracteres'),
  telefono: z.string().regex(/^\+569\d{8}$/, 'Teléfono debe tener formato +569XXXXXXXX'),
  email: z.string().email('Email inválido'),
  direccion: z.string().min(5, 'La dirección debe tener al menos 5 caracteres'),
  password: z
    .string()
    .min(8, 'La contraseña debe tener al menos 8 caracteres')
    .regex(/[A-Z]/, 'La contraseña debe contener al menos una mayúscula')
    .regex(/[a-z]/, 'La contraseña debe contener al menos una minúscula')
    .regex(/[0-9]/, 'La contraseña debe contener al menos un número'),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'Las contraseñas no coinciden',
  path: ['confirmPassword'],
})

export type RegisterFormData = z.infer<typeof registerSchema>

