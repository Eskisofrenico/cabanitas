'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { Eye, EyeOff, UserPlus, AlertCircle } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import type { Database } from '@/lib/types/database.types';

export default function RegisterPage() {
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [formData, setFormData] = useState({
        rut: '',
        nombre: '',
        telefono: '',
        email: '',
        direccion: '',
        password: '',
        confirmPassword: ''
    });
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [completarPerfil, setCompletarPerfil] = useState(false);
    const router = useRouter();
    const searchParams = useSearchParams();
    const supabase = createClient();

    useEffect(() => {
        // Verificar si viene con el parámetro de completar perfil
        const completeProfile = searchParams.get('completeProfile') === 'true';
        setCompletarPerfil(completeProfile);
        
        if (completeProfile) {
            // Si viene para completar perfil, verificar si el usuario está autenticado
            const checkAuth = async () => {
                const { data: { user } } = await supabase.auth.getUser();
                if (user && user.email) {
                    // Pre-llenar el email
                    setFormData(prev => ({
                        ...prev,
                        email: user.email || ''
                    }));
                } else {
                    // Si no está autenticado, redirigir al login
                    router.push('/login');
                }
            };
            checkAuth();
        }
    }, [searchParams, router, supabase]);

    const validateForm = () => {
        const newErrors: Record<string, string> = {};

        // Validar RUT
        if (!formData.rut || formData.rut.length < 8 || formData.rut.length > 12) {
            newErrors.rut = 'RUT inválido';
        }

        // Validar Nombre
        if (!formData.nombre || formData.nombre.length < 3) {
            newErrors.nombre = 'El nombre debe tener al menos 3 caracteres';
        }

        // Validar Teléfono
        if (!formData.telefono || !/^\+569\d{8}$/.test(formData.telefono)) {
            newErrors.telefono = 'Teléfono debe tener formato +569XXXXXXXX';
        }

        // Validar Email
        if (!formData.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
            newErrors.email = 'Email inválido';
        }

        // Validar Dirección
        if (!formData.direccion || formData.direccion.length < 5) {
            newErrors.direccion = 'La dirección debe tener al menos 5 caracteres';
        }

        // Validar Password (solo si no está completando perfil)
        if (!completarPerfil) {
            if (!formData.password || formData.password.length < 8) {
                newErrors.password = 'La contraseña debe tener al menos 8 caracteres';
            } else if (!/[A-Z]/.test(formData.password)) {
                newErrors.password = 'La contraseña debe contener al menos una mayúscula';
            } else if (!/[a-z]/.test(formData.password)) {
                newErrors.password = 'La contraseña debe contener al menos una minúscula';
            } else if (!/[0-9]/.test(formData.password)) {
                newErrors.password = 'La contraseña debe contener al menos un número';
            }

            // Validar Confirm Password
            if (formData.password !== formData.confirmPassword) {
                newErrors.confirmPassword = 'Las contraseñas no coinciden';
            }
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        if (!validateForm()) {
            return;
        }

        setIsLoading(true);

        try {
            let user: any = null;
            let session: any = null;

            // Si está completando perfil, el usuario ya está autenticado
            if (completarPerfil) {
                const { data: { user: currentUser }, error: userError } = await supabase.auth.getUser();
                if (userError || !currentUser) {
                    setError('No estás autenticado. Por favor, inicia sesión primero.');
                    setIsLoading(false);
                    router.push('/login');
                    return;
                }
                user = currentUser;
                
                // Verificar que el email coincida
                if (user.email !== formData.email.trim()) {
                    setError('El email debe coincidir con tu cuenta autenticada.');
                    setIsLoading(false);
                    return;
                }

                // Verificar si ya existe en la tabla cliente
                const { data: clienteExistente } = await supabase
                    .from('cliente')
                    .select('id_cliente')
                    .eq('email', formData.email.trim())
                    .maybeSingle();

                if (clienteExistente) {
                    // El usuario ya tiene registro en cliente
                    setError('Ya tienes un perfil de cliente. Serás redirigido a tus reservas.');
                    setIsLoading(false);
                    setTimeout(() => {
                        router.push('/cliente/reservas');
                    }, 2000);
                    return;
                }
            } else {
                // Registrar usuario en Supabase Auth
                const { data: authData, error: authError } = await supabase.auth.signUp({
                    email: formData.email.trim(),
                    password: formData.password,
                    options: {
                        data: {
                            nombre: formData.nombre,
                            rut: formData.rut,
                        }
                    }
                });

                user = authData?.user;
                session = authData?.session;

                // Si el usuario ya existe, intentar hacer login y completar el registro
                if (authError && authError.message?.includes('already registered')) {
                    // Intentar hacer login
                    const { data: loginData, error: loginError } = await supabase.auth.signInWithPassword({
                        email: formData.email.trim(),
                        password: formData.password
                    });

                    if (loginError) {
                        setError('Este email ya está registrado. Por favor, inicia sesión o usa otro email.');
                        setIsLoading(false);
                        return;
                    }

                    user = loginData.user;
                    session = loginData.session;

                    // Verificar si ya existe en la tabla cliente
                    const { data: clienteExistente } = await supabase
                        .from('cliente')
                        .select('id_cliente')
                        .eq('email', formData.email.trim())
                        .maybeSingle();

                    if (clienteExistente) {
                        // El usuario ya existe tanto en auth como en cliente
                        setError('Este email ya está registrado. Por favor, inicia sesión.');
                        setIsLoading(false);
                        router.push('/login');
                        return;
                    }
                } else if (authError) {
                    setError(authError.message || 'Error al registrar usuario. Por favor, intenta nuevamente.');
                    setIsLoading(false);
                    return;
                }
            }

            if (user) {
                // Crear registro en la tabla cliente (o actualizar si ya existe)
                const clienteInsert = {
                    rut: formData.rut,
                    nombre: formData.nombre,
                    telefono: formData.telefono,
                    email: formData.email.trim(),
                    direccion: formData.direccion,
                    estado: 'Activo' as const,
                };
                
                // Intentar insertar, si falla por duplicado, intentar actualizar
                const { error: clienteError } = await supabase
                    .from('cliente')
                    .insert(clienteInsert as any);

                if (clienteError) {
                    // Si el error es por duplicado, verificar si realmente existe
                    if (clienteError.code === '23505' || clienteError.message?.includes('duplicate')) {
                        const { data: clienteExistente } = await supabase
                            .from('cliente')
                            .select('id_cliente')
                            .eq('email', formData.email.trim())
                            .maybeSingle();

                        if (clienteExistente) {
                            // Ya existe, redirigir al login
                            setError('Este email ya está registrado. Por favor, inicia sesión.');
                            setIsLoading(false);
                            router.push('/login');
                            return;
                        }
                    }
                    
                    console.error('Error al crear cliente:', clienteError);
                    setError('Error al crear el perfil. Por favor, contacta al administrador.');
                    setIsLoading(false);
                    return;
                }

                // Registro exitoso: usuario creado en Auth y cliente en la base de datos
                if (completarPerfil) {
                    // Si está completando perfil, redirigir directamente a reservas
                    router.push('/cliente/reservas');
                } else if (session) {
                    // Si hay sesión, significa que la confirmación de email está deshabilitada
                    // y el usuario ya está autenticado
                    // Verificar si es usuario del sistema (Admin/Encargado) o cliente
                    const { data: userData } = await supabase
                        .from('usuario')
                        .select('rol')
                        .eq('auth_user_id', user.id)
                        .maybeSingle();

                    if (userData) {
                        // Usuario del sistema
                        const rol = (userData as any).rol;
                        if (rol === 'Administrador') {
                            router.push('/admin/dashboard');
                        } else if (rol === 'Encargado_Cabanas') {
                            router.push('/encargado/dashboard');
                        } else {
                            router.push('/cliente/reservas');
                        }
                    } else {
                        // Cliente normal
                        router.push('/cliente/reservas');
                    }
                } else {
                    // Confirmación de email habilitada - necesita confirmar
                    router.push('/login?registered=true&confirmEmail=true');
                }
            }
        } catch (err) {
            setError('Ocurrió un error inesperado. Por favor, intenta nuevamente.');
            setIsLoading(false);
        }
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
        // Limpiar error del campo cuando el usuario empiece a escribir
        if (errors[name]) {
            setErrors(prev => {
                const newErrors = { ...prev };
                delete newErrors[name];
                return newErrors;
            });
        }
    };

    return (
        <div style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            position: 'relative',
            overflow: 'hidden',
            padding: '20px',
            background: 'linear-gradient(135deg, #5EEAD4 0%, #7DD3FC 50%, #A5F3FC 100%)'
        }}>
            {/* Register Container */}
            <div style={{
                position: 'relative',
                zIndex: 1,
                width: '100%',
                maxWidth: '520px',
                animation: 'fadeInUp 0.8s ease-out'
            }}>
                {/* Register Card - Blanco */}
                <div style={{
                    background: '#ffffff',
                    borderRadius: '24px',
                    padding: '48px 40px',
                    boxShadow: '0 20px 60px rgba(0, 0, 0, 0.15)',
                    transition: 'all 0.3s ease'
                }}>
                    {/* Logo */}
                    <div style={{ textAlign: 'center', marginBottom: '10px' }}>
                        <div style={{
                            display: 'inline-block'
                        }}>
                            <Image
                                src="/logo.png"
                                alt="Las Cabañitas Logo"
                                width={260}
                                height={160}
                                style={{ borderRadius: '12px', objectFit: 'contain' }}
                            />
                        </div>
                    </div>

                    {/* Mensaje informativo cuando se completa el perfil */}
                    {completarPerfil && (
                        <div style={{
                            marginBottom: '24px',
                            padding: '14px 16px',
                            background: '#f0fdf4',
                            border: '1px solid #86efac',
                            borderRadius: '12px',
                            display: 'flex',
                            alignItems: 'start',
                            gap: '12px'
                        }}>
                            <AlertCircle size={20} style={{ color: '#22c55e', flexShrink: 0, marginTop: '2px' }} />
                            <div>
                                <p style={{ color: '#166534', fontSize: '0.9rem', margin: '0 0 4px 0', fontWeight: 600 }}>
                                    Completa tu perfil de cliente
                                </p>
                                <p style={{ color: '#166534', fontSize: '0.85rem', margin: 0 }}>
                                    Ya estás autenticado. Solo necesitas completar tu información para acceder a tus reservas.
                                </p>
                            </div>
                        </div>
                    )}

                    {/* Error Message */}
                    {error && (
                        <div style={{
                            marginBottom: '24px',
                            padding: '14px 16px',
                            background: '#fef2f2',
                            border: '1px solid #fecaca',
                            borderRadius: '12px',
                            display: 'flex',
                            alignItems: 'start',
                            gap: '12px'
                        }}>
                            <AlertCircle size={20} style={{ color: '#dc2626', flexShrink: 0, marginTop: '2px' }} />
                            <p style={{ color: '#dc2626', fontSize: '0.9rem', margin: 0, fontWeight: 500 }}>
                                {error}
                            </p>
                        </div>
                    )}

                    {/* Register Form */}
                    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                        {/* RUT Input */}
                        <div style={{ position: 'relative' }}>
                            <label htmlFor="rut" style={{
                                display: 'block',
                                marginBottom: '8px',
                                color: '#374151',
                                fontSize: '0.9rem',
                                fontWeight: 500
                            }}>
                                RUT
                            </label>
                            <input
                                type="text"
                                id="rut"
                                name="rut"
                                value={formData.rut}
                                onChange={handleChange}
                                style={{
                                    width: '100%',
                                    padding: '14px 16px',
                                    background: '#f9fafb',
                                    border: errors.rut ? '2px solid #dc2626' : '2px solid #e5e7eb',
                                    borderRadius: '12px',
                                    color: '#1f2937',
                                    fontSize: '1rem',
                                    fontWeight: 500,
                                    outline: 'none',
                                    transition: 'all 0.3s ease',
                                    boxSizing: 'border-box'
                                }}
                                onFocus={(e) => {
                                    e.target.style.background = '#ffffff';
                                    e.target.style.borderColor = errors.rut ? '#dc2626' : '#5EEAD4';
                                    e.target.style.boxShadow = errors.rut ? '0 0 0 4px rgba(220, 38, 38, 0.1)' : '0 0 0 4px rgba(94, 234, 212, 0.1)';
                                }}
                                onBlur={(e) => {
                                    e.target.style.background = '#f9fafb';
                                    e.target.style.borderColor = errors.rut ? '#dc2626' : '#e5e7eb';
                                    e.target.style.boxShadow = 'none';
                                }}
                                placeholder="12345678-9"
                            />
                            {errors.rut && (
                                <p style={{ marginTop: '6px', color: '#dc2626', fontSize: '0.85rem' }}>
                                    {errors.rut}
                                </p>
                            )}
                        </div>

                        {/* Nombre Input */}
                        <div style={{ position: 'relative' }}>
                            <label htmlFor="nombre" style={{
                                display: 'block',
                                marginBottom: '8px',
                                color: '#374151',
                                fontSize: '0.9rem',
                                fontWeight: 500
                            }}>
                                Nombre Completo
                            </label>
                            <input
                                type="text"
                                id="nombre"
                                name="nombre"
                                value={formData.nombre}
                                onChange={handleChange}
                                style={{
                                    width: '100%',
                                    padding: '14px 16px',
                                    background: '#f9fafb',
                                    border: errors.nombre ? '2px solid #dc2626' : '2px solid #e5e7eb',
                                    borderRadius: '12px',
                                    color: '#1f2937',
                                    fontSize: '1rem',
                                    fontWeight: 500,
                                    outline: 'none',
                                    transition: 'all 0.3s ease',
                                    boxSizing: 'border-box'
                                }}
                                onFocus={(e) => {
                                    e.target.style.background = '#ffffff';
                                    e.target.style.borderColor = errors.nombre ? '#dc2626' : '#5EEAD4';
                                    e.target.style.boxShadow = errors.nombre ? '0 0 0 4px rgba(220, 38, 38, 0.1)' : '0 0 0 4px rgba(94, 234, 212, 0.1)';
                                }}
                                onBlur={(e) => {
                                    e.target.style.background = '#f9fafb';
                                    e.target.style.borderColor = errors.nombre ? '#dc2626' : '#e5e7eb';
                                    e.target.style.boxShadow = 'none';
                                }}
                                placeholder="Juan Pérez"
                            />
                            {errors.nombre && (
                                <p style={{ marginTop: '6px', color: '#dc2626', fontSize: '0.85rem' }}>
                                    {errors.nombre}
                                </p>
                            )}
                        </div>

                        {/* Teléfono Input */}
                        <div style={{ position: 'relative' }}>
                            <label htmlFor="telefono" style={{
                                display: 'block',
                                marginBottom: '8px',
                                color: '#374151',
                                fontSize: '0.9rem',
                                fontWeight: 500
                            }}>
                                Teléfono
                            </label>
                            <input
                                type="tel"
                                id="telefono"
                                name="telefono"
                                value={formData.telefono}
                                onChange={handleChange}
                                style={{
                                    width: '100%',
                                    padding: '14px 16px',
                                    background: '#f9fafb',
                                    border: errors.telefono ? '2px solid #dc2626' : '2px solid #e5e7eb',
                                    borderRadius: '12px',
                                    color: '#1f2937',
                                    fontSize: '1rem',
                                    fontWeight: 500,
                                    outline: 'none',
                                    transition: 'all 0.3s ease',
                                    boxSizing: 'border-box'
                                }}
                                onFocus={(e) => {
                                    e.target.style.background = '#ffffff';
                                    e.target.style.borderColor = errors.telefono ? '#dc2626' : '#5EEAD4';
                                    e.target.style.boxShadow = errors.telefono ? '0 0 0 4px rgba(220, 38, 38, 0.1)' : '0 0 0 4px rgba(94, 234, 212, 0.1)';
                                }}
                                onBlur={(e) => {
                                    e.target.style.background = '#f9fafb';
                                    e.target.style.borderColor = errors.telefono ? '#dc2626' : '#e5e7eb';
                                    e.target.style.boxShadow = 'none';
                                }}
                                placeholder="+56912345678"
                            />
                            {errors.telefono && (
                                <p style={{ marginTop: '6px', color: '#dc2626', fontSize: '0.85rem' }}>
                                    {errors.telefono}
                                </p>
                            )}
                        </div>

                        {/* Email Input */}
                        <div style={{ position: 'relative' }}>
                            <label htmlFor="email" style={{
                                display: 'block',
                                marginBottom: '8px',
                                color: '#374151',
                                fontSize: '0.9rem',
                                fontWeight: 500
                            }}>
                                Correo Electrónico
                            </label>
                            <input
                                type="email"
                                id="email"
                                name="email"
                                value={formData.email}
                                onChange={handleChange}
                                disabled={completarPerfil}
                                style={{
                                    width: '100%',
                                    padding: '14px 16px',
                                    background: completarPerfil ? '#f3f4f6' : '#f9fafb',
                                    border: errors.email ? '2px solid #dc2626' : '2px solid #e5e7eb',
                                    borderRadius: '12px',
                                    color: completarPerfil ? '#6b7280' : '#1f2937',
                                    fontSize: '1rem',
                                    fontWeight: 500,
                                    outline: 'none',
                                    transition: 'all 0.3s ease',
                                    boxSizing: 'border-box',
                                    cursor: completarPerfil ? 'not-allowed' : 'text'
                                }}
                                onFocus={(e) => {
                                    e.target.style.background = '#ffffff';
                                    e.target.style.borderColor = errors.email ? '#dc2626' : '#5EEAD4';
                                    e.target.style.boxShadow = errors.email ? '0 0 0 4px rgba(220, 38, 38, 0.1)' : '0 0 0 4px rgba(94, 234, 212, 0.1)';
                                }}
                                onBlur={(e) => {
                                    e.target.style.background = '#f9fafb';
                                    e.target.style.borderColor = errors.email ? '#dc2626' : '#e5e7eb';
                                    e.target.style.boxShadow = 'none';
                                }}
                                placeholder="nombre@ejemplo.com"
                            />
                            {errors.email && (
                                <p style={{ marginTop: '6px', color: '#dc2626', fontSize: '0.85rem' }}>
                                    {errors.email}
                                </p>
                            )}
                        </div>

                        {/* Dirección Input */}
                        <div style={{ position: 'relative' }}>
                            <label htmlFor="direccion" style={{
                                display: 'block',
                                marginBottom: '8px',
                                color: '#374151',
                                fontSize: '0.9rem',
                                fontWeight: 500
                            }}>
                                Dirección
                            </label>
                            <input
                                type="text"
                                id="direccion"
                                name="direccion"
                                value={formData.direccion}
                                onChange={handleChange}
                                style={{
                                    width: '100%',
                                    padding: '14px 16px',
                                    background: '#f9fafb',
                                    border: errors.direccion ? '2px solid #dc2626' : '2px solid #e5e7eb',
                                    borderRadius: '12px',
                                    color: '#1f2937',
                                    fontSize: '1rem',
                                    fontWeight: 500,
                                    outline: 'none',
                                    transition: 'all 0.3s ease',
                                    boxSizing: 'border-box'
                                }}
                                onFocus={(e) => {
                                    e.target.style.background = '#ffffff';
                                    e.target.style.borderColor = errors.direccion ? '#dc2626' : '#5EEAD4';
                                    e.target.style.boxShadow = errors.direccion ? '0 0 0 4px rgba(220, 38, 38, 0.1)' : '0 0 0 4px rgba(94, 234, 212, 0.1)';
                                }}
                                onBlur={(e) => {
                                    e.target.style.background = '#f9fafb';
                                    e.target.style.borderColor = errors.direccion ? '#dc2626' : '#e5e7eb';
                                    e.target.style.boxShadow = 'none';
                                }}
                                placeholder="Calle Principal 123, Ciudad"
                            />
                            {errors.direccion && (
                                <p style={{ marginTop: '6px', color: '#dc2626', fontSize: '0.85rem' }}>
                                    {errors.direccion}
                                </p>
                            )}
                        </div>

                        {/* Password Input - Solo mostrar si no está completando perfil */}
                        {!completarPerfil && (
                        <div style={{ position: 'relative' }}>
                            <label htmlFor="password" style={{
                                display: 'block',
                                marginBottom: '8px',
                                color: '#374151',
                                fontSize: '0.9rem',
                                fontWeight: 500
                            }}>
                                Contraseña
                            </label>
                            <input
                                type={showPassword ? 'text' : 'password'}
                                id="password"
                                name="password"
                                value={formData.password}
                                onChange={handleChange}
                                style={{
                                    width: '100%',
                                    padding: '14px 16px',
                                    paddingRight: '48px',
                                    background: '#f9fafb',
                                    border: errors.password ? '2px solid #dc2626' : '2px solid #e5e7eb',
                                    borderRadius: '12px',
                                    color: '#1f2937',
                                    fontSize: '1rem',
                                    fontWeight: 500,
                                    outline: 'none',
                                    transition: 'all 0.3s ease',
                                    boxSizing: 'border-box'
                                }}
                                onFocus={(e) => {
                                    e.target.style.background = '#ffffff';
                                    e.target.style.borderColor = errors.password ? '#dc2626' : '#5EEAD4';
                                    e.target.style.boxShadow = errors.password ? '0 0 0 4px rgba(220, 38, 38, 0.1)' : '0 0 0 4px rgba(94, 234, 212, 0.1)';
                                }}
                                onBlur={(e) => {
                                    e.target.style.background = '#f9fafb';
                                    e.target.style.borderColor = errors.password ? '#dc2626' : '#e5e7eb';
                                    e.target.style.boxShadow = 'none';
                                }}
                                placeholder="••••••••"
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                style={{
                                    position: 'absolute',
                                    right: '16px',
                                    top: '50%',
                                    transform: 'translateY(-50%)',
                                    marginTop: '12px',
                                    background: 'none',
                                    border: 'none',
                                    color: '#6b7280',
                                    cursor: 'pointer',
                                    padding: '4px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    transition: 'all 0.3s ease',
                                    borderRadius: '6px'
                                }}
                                onMouseEnter={(e) => {
                                    e.currentTarget.style.color = '#374151';
                                    e.currentTarget.style.background = '#f3f4f6';
                                }}
                                onMouseLeave={(e) => {
                                    e.currentTarget.style.color = '#6b7280';
                                    e.currentTarget.style.background = 'none';
                                }}
                                aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                            >
                                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                            </button>
                            {errors.password && (
                                <p style={{ marginTop: '6px', color: '#dc2626', fontSize: '0.85rem' }}>
                                    {errors.password}
                                </p>
                            )}
                        </div>
                        )}

                        {/* Confirm Password Input - Solo mostrar si no está completando perfil */}
                        {!completarPerfil && (
                        <div style={{ position: 'relative' }}>
                            <label htmlFor="confirmPassword" style={{
                                display: 'block',
                                marginBottom: '8px',
                                color: '#374151',
                                fontSize: '0.9rem',
                                fontWeight: 500
                            }}>
                                Confirmar Contraseña
                            </label>
                            <input
                                type={showConfirmPassword ? 'text' : 'password'}
                                id="confirmPassword"
                                name="confirmPassword"
                                value={formData.confirmPassword}
                                onChange={handleChange}
                                style={{
                                    width: '100%',
                                    padding: '14px 16px',
                                    paddingRight: '48px',
                                    background: '#f9fafb',
                                    border: errors.confirmPassword ? '2px solid #dc2626' : '2px solid #e5e7eb',
                                    borderRadius: '12px',
                                    color: '#1f2937',
                                    fontSize: '1rem',
                                    fontWeight: 500,
                                    outline: 'none',
                                    transition: 'all 0.3s ease',
                                    boxSizing: 'border-box'
                                }}
                                onFocus={(e) => {
                                    e.target.style.background = '#ffffff';
                                    e.target.style.borderColor = errors.confirmPassword ? '#dc2626' : '#5EEAD4';
                                    e.target.style.boxShadow = errors.confirmPassword ? '0 0 0 4px rgba(220, 38, 38, 0.1)' : '0 0 0 4px rgba(94, 234, 212, 0.1)';
                                }}
                                onBlur={(e) => {
                                    e.target.style.background = '#f9fafb';
                                    e.target.style.borderColor = errors.confirmPassword ? '#dc2626' : '#e5e7eb';
                                    e.target.style.boxShadow = 'none';
                                }}
                                placeholder="••••••••"
                            />
                            <button
                                type="button"
                                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                style={{
                                    position: 'absolute',
                                    right: '16px',
                                    top: '50%',
                                    transform: 'translateY(-50%)',
                                    marginTop: '12px',
                                    background: 'none',
                                    border: 'none',
                                    color: '#6b7280',
                                    cursor: 'pointer',
                                    padding: '4px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    transition: 'all 0.3s ease',
                                    borderRadius: '6px'
                                }}
                                onMouseEnter={(e) => {
                                    e.currentTarget.style.color = '#374151';
                                    e.currentTarget.style.background = '#f3f4f6';
                                }}
                                onMouseLeave={(e) => {
                                    e.currentTarget.style.color = '#6b7280';
                                    e.currentTarget.style.background = 'none';
                                }}
                                aria-label={showConfirmPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                            >
                                {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                            </button>
                            {errors.confirmPassword && (
                                <p style={{ marginTop: '6px', color: '#dc2626', fontSize: '0.85rem' }}>
                                    {errors.confirmPassword}
                                </p>
                            )}
                        </div>
                        )}

                        {/* Submit Button */}
                        <button
                            type="submit"
                            disabled={isLoading}
                            style={{
                                width: '100%',
                                padding: '16px 32px',
                                marginTop: '8px',
                                background: 'linear-gradient(135deg, #5EEAD4 0%, #2DD4BF 100%)',
                                color: 'white',
                                fontSize: '1rem',
                                fontWeight: 600,
                                border: 'none',
                                borderRadius: '12px',
                                cursor: isLoading ? 'not-allowed' : 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '8px',
                                transition: 'all 0.3s ease',
                                boxShadow: '0 4px 14px rgba(94, 234, 212, 0.4)',
                                opacity: isLoading ? 0.7 : 1
                            }}
                            onMouseEnter={(e) => {
                                if (!isLoading) {
                                    e.currentTarget.style.transform = 'translateY(-2px)';
                                    e.currentTarget.style.boxShadow = '0 6px 20px rgba(94, 234, 212, 0.5)';
                                }
                            }}
                            onMouseLeave={(e) => {
                                e.currentTarget.style.transform = 'translateY(0)';
                                e.currentTarget.style.boxShadow = '0 4px 14px rgba(94, 234, 212, 0.4)';
                            }}
                        >
                            {isLoading ? (
                                <>
                                    <div style={{
                                        width: '20px',
                                        height: '20px',
                                        border: '3px solid rgba(255, 255, 255, 0.3)',
                                        borderTopColor: 'white',
                                        borderRadius: '50%',
                                        animation: 'spin 0.8s linear infinite'
                                    }}></div>
                                    Registrando...
                                </>
                            ) : (
                                <>
                                    <UserPlus size={20} />
                                    {completarPerfil ? 'Completar Perfil' : 'Registrarse'}
                                </>
                            )}
                        </button>
                    </form>

                    {/* Divider */}
                    <div style={{ position: 'relative', textAlign: 'center', margin: '32px 0' }}>
                        <div style={{
                            position: 'absolute',
                            top: '50%',
                            left: 0,
                            width: '100%',
                            height: '1px',
                            background: '#e5e7eb'
                        }}></div>
                        <span style={{
                            position: 'relative',
                            display: 'inline-block',
                            padding: '0 16px',
                            background: '#ffffff',
                            color: '#9ca3af',
                            fontSize: '0.9rem',
                            fontWeight: 500
                        }}>
                            o
                        </span>
                    </div>

                    {/* Login Link */}
                    <div style={{ textAlign: 'center' }}>
                        <p style={{ color: '#6b7280', fontSize: '0.95rem' }}>
                            ¿Ya tienes una cuenta?{' '}
                            <Link
                                href="/login"
                                style={{
                                    color: '#5EEAD4',
                                    fontWeight: 600,
                                    textDecoration: 'none',
                                    transition: 'all 0.3s ease'
                                }}
                                onMouseEnter={(e) => {
                                    e.currentTarget.style.color = '#2DD4BF';
                                    e.currentTarget.style.textDecoration = 'underline';
                                }}
                                onMouseLeave={(e) => {
                                    e.currentTarget.style.color = '#5EEAD4';
                                    e.currentTarget.style.textDecoration = 'none';
                                }}
                            >
                                Inicia sesión aquí
                            </Link>
                        </p>
                    </div>

                    {/* Back to Home */}
                    <div style={{ textAlign: 'center', marginTop: '24px' }}>
                        <Link
                            href="/"
                            style={{
                                color: '#9ca3af',
                                fontSize: '0.9rem',
                                textDecoration: 'none',
                                transition: 'all 0.3s ease',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px'
                            }}
                            onMouseEnter={(e) => {
                                e.currentTarget.style.color = '#6b7280';
                            }}
                            onMouseLeave={(e) => {
                                e.currentTarget.style.color = '#9ca3af';
                            }}
                        >
                            ← Volver al inicio
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
}

