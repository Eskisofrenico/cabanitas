'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { Eye, EyeOff, LogIn, AlertCircle, CheckCircle } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import type { Usuario } from '@/lib/types';

export default function LoginPage() {
    const [showPassword, setShowPassword] = useState(false);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [rememberMe, setRememberMe] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const router = useRouter();
    const searchParams = useSearchParams();
    const supabase = createClient();
    
    // Verificar si viene de registro y necesita confirmar email
    const needsEmailConfirmation = searchParams?.get('confirmEmail') === 'true';
    const registered = searchParams?.get('registered') === 'true';

    // Mostrar logs guardados al cargar la página y crear función global para verlos
    useEffect(() => {
        const showSavedLogs = () => {
            const savedLogs = sessionStorage.getItem('login_debug_logs');
            if (savedLogs) {
                try {
                    const logs = JSON.parse(savedLogs);
                    console.group('📋 LOGS DE LOGIN (desde sessionStorage)');
                    logs.forEach((log: any) => {
                        console.log(`${log.timestamp} - ${log.message}`, log.data || '');
                    });
                    console.groupEnd();
                    return logs;
                } catch (e) {
                    console.error('Error al parsear logs:', e);
                    return null;
                }
            } else {
                console.log('ℹ️ No hay logs guardados en sessionStorage');
                return null;
            }
        };

        // Mostrar logs automáticamente al cargar
        showSavedLogs();

        // Crear función global para ver logs desde cualquier página
        (window as any).verLogsLogin = showSavedLogs;
        
        // Limpiar logs después de mostrarlos (opcional, comentado para debug)
        // sessionStorage.removeItem('login_debug_logs');
    }, []);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError(null);

        try {
            // Autenticar con Supabase
            const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
                email: email.trim(),
                password: password,
            });

            if (authError) {
                // Manejar error de email no confirmado
                if (authError.message?.includes('Email not confirmed') || authError.message?.includes('email_not_confirmed')) {
                    setError('Por favor, confirma tu email antes de iniciar sesión. Revisa tu bandeja de entrada y haz clic en el enlace de confirmación.');
                } else {
                    setError(authError.message || 'Error al iniciar sesión. Verifica tus credenciales.');
                }
                setIsLoading(false);
                return;
            }

            if (authData.user) {
                const logData: any[] = [];
                const addLog = (message: string, data?: any) => {
                    const logEntry = { message, data, timestamp: new Date().toISOString() };
                    logData.push(logEntry);
                    console.log(message, data || '');
                };

                addLog('🔐 Usuario autenticado:', {
                    id: authData.user.id,
                    email: authData.user.email
                });

                // Verificar el rol del usuario y redirigir según corresponda
                // Primero intentar buscar por auth_user_id
                let { data: userData, error: userError } = await supabase
                    .from('usuario')
                    .select('rol')
                    .eq('auth_user_id', authData.user.id)
                    .maybeSingle(); // Usar maybeSingle en lugar de single para evitar error si no existe

                addLog('📋 Búsqueda por auth_user_id:', {
                    auth_user_id: authData.user.id,
                    userData,
                    error: userError ? {
                        code: userError.code,
                        message: userError.message,
                        details: userError.details,
                        hint: userError.hint
                    } : null
                });

                // Si hay un error de permisos o RLS, mostrar el error
                if (userError) {
                    if (userError.code === 'PGRST301' || userError.message?.includes('permission') || userError.message?.includes('policy')) {
                        console.error('❌ Error de permisos RLS:', userError);
                        setError('Error de permisos al verificar el rol. Verifica las políticas RLS en Supabase.');
                        setIsLoading(false);
                        return;
                    }
                }

                // Si no se encuentra por auth_user_id, intentar por email
                if ((userError && userError.code === 'PGRST116') || (!userData && !userError)) {
                    if (authData.user.email) {
                        addLog('🔍 No encontrado por auth_user_id, buscando por email...');
                        const { data: userDataByEmail, error: emailError } = await supabase
                            .from('usuario')
                            .select('rol')
                            .eq('email', authData.user.email)
                            .maybeSingle();
                        
                        addLog('📧 Búsqueda por email:', {
                            email: authData.user.email,
                            userDataByEmail,
                            error: emailError ? {
                                code: emailError.code,
                                message: emailError.message,
                                details: emailError.details,
                                hint: emailError.hint
                            } : null
                        });
                        
                        if (emailError) {
                            if (emailError.code === 'PGRST301' || emailError.message?.includes('permission') || emailError.message?.includes('policy')) {
                                addLog('❌ Error de permisos RLS en búsqueda por email:', emailError);
                                // Guardar logs antes de mostrar error
                                sessionStorage.setItem('login_debug_logs', JSON.stringify(logData));
                                setError('Error de permisos al verificar el rol. Verifica las políticas RLS en Supabase.');
                                setIsLoading(false);
                                return;
                            }
                        }
                        
                        if (!emailError && userDataByEmail) {
                            userData = userDataByEmail;
                            userError = null;
                            addLog('✅ Usuario encontrado por email:', userData);
                        }
                    }
                }

                // Si hay un error pero no es "no encontrado", mostrar el error
                if (userError && userError.code !== 'PGRST116') {
                    addLog('❌ Error al consultar usuario:', {
                        code: userError.code,
                        message: userError.message,
                        details: userError.details,
                        hint: userError.hint
                    });
                    // Guardar logs antes de mostrar error
                    sessionStorage.setItem('login_debug_logs', JSON.stringify(logData));
                    setError(`Error al verificar el rol: ${userError.message || 'Error desconocido'}`);
                    setIsLoading(false);
                    return;
                }

                if (userData) {
                    // Usuario del sistema (Admin o Encargado)
                    const usuario = userData as Pick<Usuario, 'rol'>;
                    const rol = usuario.rol;
                    addLog('👤 Rol del usuario:', rol);
                    
                    if (rol === 'Administrador') {
                        addLog('🚀 Redirigiendo a /admin/dashboard');
                        // Guardar logs antes de redirigir
                        sessionStorage.setItem('login_debug_logs', JSON.stringify(logData));
                        // Pequeño delay para que se guarden los logs
                        await new Promise(resolve => setTimeout(resolve, 100));
                        router.push('/admin/dashboard');
                        return;
                    } else if (rol === 'Encargado_Cabanas') {
                        addLog('🚀 Redirigiendo a /encargado/dashboard');
                        sessionStorage.setItem('login_debug_logs', JSON.stringify(logData));
                        await new Promise(resolve => setTimeout(resolve, 100));
                        router.push('/encargado/dashboard');
                        return;
                    } else {
                        addLog('⚠️ Rol no reconocido:', rol);
                    }
                } else {
                    addLog('ℹ️ Usuario no encontrado en tabla usuario, redirigiendo a cliente');
                }
                
                // Si no se encontró en la tabla usuario o el rol no coincide, es cliente
                addLog('🚀 Redirigiendo a /cliente/reservas');
                // Guardar logs antes de redirigir
                sessionStorage.setItem('login_debug_logs', JSON.stringify(logData));
                await new Promise(resolve => setTimeout(resolve, 100));
                router.push('/cliente/reservas');
            }
        } catch (err) {
            setError('Ocurrió un error inesperado. Por favor, intenta nuevamente.');
            setIsLoading(false);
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
            {/* Login Container */}
            <div style={{
                position: 'relative',
                zIndex: 1,
                width: '100%',
                maxWidth: '480px',
                animation: 'fadeInUp 0.8s ease-out'
            }}>
                {/* Login Card - Blanco */}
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

                    {/* Success Message - Registro exitoso */}
                    {registered && needsEmailConfirmation && (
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
                            <CheckCircle size={20} style={{ color: '#16a34a', flexShrink: 0, marginTop: '2px' }} />
                            <div>
                                <p style={{ color: '#16a34a', fontSize: '0.9rem', margin: 0, fontWeight: 600, marginBottom: '4px' }}>
                                    ¡Registro exitoso!
                                </p>
                                <p style={{ color: '#15803d', fontSize: '0.85rem', margin: 0 }}>
                                    Por favor, revisa tu email y confirma tu cuenta antes de iniciar sesión.
                                </p>
                            </div>
                        </div>
                    )}

                    {/* Success Message - Solo registro */}
                    {registered && !needsEmailConfirmation && (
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
                            <CheckCircle size={20} style={{ color: '#16a34a', flexShrink: 0, marginTop: '2px' }} />
                            <p style={{ color: '#16a34a', fontSize: '0.9rem', margin: 0, fontWeight: 500 }}>
                                ¡Registro exitoso! Ya puedes iniciar sesión.
                            </p>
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

                    {/* Login Form */}
                    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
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
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                style={{
                                    width: '100%',
                                    padding: '14px 16px',
                                    background: '#f9fafb',
                                    border: '2px solid #e5e7eb',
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
                                    e.target.style.borderColor = '#5EEAD4';
                                    e.target.style.boxShadow = '0 0 0 4px rgba(94, 234, 212, 0.1)';
                                }}
                                onBlur={(e) => {
                                    e.target.style.background = '#f9fafb';
                                    e.target.style.borderColor = '#e5e7eb';
                                    e.target.style.boxShadow = 'none';
                                }}
                                placeholder="nombre@ejemplo.com"
                                required
                            />
                        </div>

                        {/* Password Input */}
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
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                style={{
                                    width: '100%',
                                    padding: '14px 16px',
                                    paddingRight: '48px',
                                    background: '#f9fafb',
                                    border: '2px solid #e5e7eb',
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
                                    e.target.style.borderColor = '#5EEAD4';
                                    e.target.style.boxShadow = '0 0 0 4px rgba(94, 234, 212, 0.1)';
                                }}
                                onBlur={(e) => {
                                    e.target.style.background = '#f9fafb';
                                    e.target.style.borderColor = '#e5e7eb';
                                    e.target.style.boxShadow = 'none';
                                }}
                                placeholder="••••••••"
                                required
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
                        </div>

                        {/* Remember Me & Forgot Password */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '-4px' }}>
                            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', userSelect: 'none' }}>
                                <input
                                    type="checkbox"
                                    checked={rememberMe}
                                    onChange={(e) => setRememberMe(e.target.checked)}
                                    style={{ width: '18px', height: '18px', cursor: 'pointer', accentColor: '#5EEAD4' }}
                                />
                                <span style={{ color: '#374151', fontSize: '0.9rem', fontWeight: 500 }}>
                                    Recordarme
                                </span>
                            </label>
                            <Link
                                href="/recuperar-password"
                                style={{
                                    color: '#5EEAD4',
                                    fontSize: '0.9rem',
                                    fontWeight: 500,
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
                                ¿Olvidaste tu contraseña?
                            </Link>
                        </div>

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
                                    Iniciando sesión...
                                </>
                            ) : (
                                <>
                                    <LogIn size={20} />
                                    Iniciar Sesión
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

                    {/* Register Link */}
                    <div style={{ textAlign: 'center' }}>
                        <p style={{ color: '#6b7280', fontSize: '0.95rem' }}>
                            ¿No tienes una cuenta?{' '}
                            <Link
                                href="/registro"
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
                                Regístrate aquí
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
