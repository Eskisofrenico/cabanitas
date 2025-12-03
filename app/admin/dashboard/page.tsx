'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
    LayoutDashboard,
    Calendar,
    Home,
    Users,
    Settings,
    TrendingUp,
    TrendingDown,
    DollarSign,
    Activity,
    LogOut,
    Menu,
    X,
    Bell,
    Search
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

export default function AdminDashboard() {
    const [sidebarOpen, setSidebarOpen] = useState(true);
    const [userEmail, setUserEmail] = useState<string>('');
    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState<Array<{
        title: string;
        value: string;
        subtitle?: string;
        change: string;
        trend: 'up' | 'down';
        icon: any;
        color: string;
        bgGradient: string;
    }>>([
        {
            title: 'Total Reservas',
            value: '0',
            change: '0%',
            trend: 'up' as 'up' | 'down',
            icon: Calendar,
            color: '#22c55e',
            bgGradient: 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)'
        },
        {
            title: 'Cabañas Activas',
            value: '0',
            change: '0',
            trend: 'up' as 'up' | 'down',
            icon: Home,
            color: '#3b82f6',
            bgGradient: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)'
        },
        {
            title: 'Ingresos del Mes',
            value: '$0',
            change: '0%',
            trend: 'up' as 'up' | 'down',
            icon: DollarSign,
            color: '#f59e0b',
            bgGradient: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)'
        },
        {
            title: 'Usuarios Totales',
            value: '0',
            change: '0%',
            trend: 'up' as 'up' | 'down',
            icon: Users,
            color: '#8b5cf6',
            bgGradient: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)'
        }
    ]);
    const [recentActivities, setRecentActivities] = useState<Array<{
        id: number;
        action: string;
        user: string;
        time: string;
        type: string;
    }>>([]);
    const router = useRouter();
    const supabase = createClient();

    useEffect(() => {
        const checkAuth = async () => {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) {
                router.push('/login');
                return;
            }
            
            // Verificar que el usuario tenga rol de Administrador
            const { data: usuarioData, error: usuarioError } = await supabase
                .from('usuario')
                .select('rol, estado')
                .eq('auth_user_id', user.id)
                .single();
            
            if (usuarioError || !usuarioData || (usuarioData as any).rol !== 'Administrador' || (usuarioData as any).estado !== 'Activo') {
                console.error('Usuario no es administrador o no tiene registro en tabla usuario:', {
                    error: usuarioError,
                    usuarioData,
                    userId: user.id,
                    userEmail: user.email
                });
                alert('No tienes permisos de administrador. Por favor, contacta al administrador del sistema.');
                router.push('/login');
                return;
            }
            
            setUserEmail(user.email || '');
            await loadDashboardData();
        };
        checkAuth();
    }, [router, supabase]);

    const formatCurrency = (amount: number): string => {
        return new Intl.NumberFormat('es-CL', {
            style: 'currency',
            currency: 'CLP',
            minimumFractionDigits: 0,
        }).format(amount);
    };

    const formatTimeAgo = (date: string): string => {
        const now = new Date();
        const past = new Date(date);
        const diffInSeconds = Math.floor((now.getTime() - past.getTime()) / 1000);
        
        if (diffInSeconds < 60) return 'Hace unos segundos';
        if (diffInSeconds < 3600) return `Hace ${Math.floor(diffInSeconds / 60)} min`;
        if (diffInSeconds < 86400) return `Hace ${Math.floor(diffInSeconds / 3600)} hora${Math.floor(diffInSeconds / 3600) > 1 ? 's' : ''}`;
        if (diffInSeconds < 604800) return `Hace ${Math.floor(diffInSeconds / 86400)} día${Math.floor(diffInSeconds / 86400) > 1 ? 's' : ''}`;
        return `Hace ${Math.floor(diffInSeconds / 604800)} semana${Math.floor(diffInSeconds / 604800) > 1 ? 's' : ''}`;
    };

    const loadDashboardData = async () => {
        setLoading(true);
        try {
            const now = new Date();
            const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
            const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
            const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);

            // 1. Total Reservas
            const { count: totalReservas } = await supabase
                .from('reserva')
                .select('*', { count: 'exact', head: true });

            // Reservas del mes actual
            const { count: reservasMesActual } = await supabase
                .from('reserva')
                .select('*', { count: 'exact', head: true })
                .gte('fecha_registro', startOfMonth.toISOString())
                .lt('fecha_registro', new Date(now.getFullYear(), now.getMonth() + 1, 1).toISOString());

            // Reservas del mes anterior (para comparación)
            const { count: reservasMesAnteriorCount } = await supabase
                .from('reserva')
                .select('*', { count: 'exact', head: true })
                .gte('fecha_registro', startOfLastMonth.toISOString())
                .lte('fecha_registro', endOfLastMonth.toISOString());

            // Calcular cambio porcentual comparando mes actual vs mes anterior
            const reservasChange = reservasMesAnteriorCount && reservasMesAnteriorCount > 0
                ? (((reservasMesActual || 0) - reservasMesAnteriorCount) / reservasMesAnteriorCount * 100).toFixed(0)
                : reservasMesActual && reservasMesActual > 0 ? '100' : '0';

            // 2. Cabañas Activas
            const { count: cabanasActivas } = await supabase
                .from('cabana')
                .select('*', { count: 'exact', head: true })
                .eq('estado', 'Disponible');

            const { count: totalCabanas } = await supabase
                .from('cabana')
                .select('*', { count: 'exact', head: true });

            const cabanasChange = totalCabanas && totalCabanas > 0
                ? `+${cabanasActivas || 0}`
                : '0';

            // 3. Ingresos del Mes
            // Obtener reservas del mes con monto_pagado y monto_total
            const { data: reservasMes } = await supabase
                .from('reserva')
                .select('monto_pagado, monto_total, estado_reserva')
                .gte('fecha_registro', startOfMonth.toISOString())
                .neq('estado_reserva', 'Cancelada');

            // Ingresos recibidos (monto_pagado)
            const ingresosMes = reservasMes?.reduce((sum, r: any) => sum + (r.monto_pagado || 0), 0) || 0;
            
            // Ingresos pendientes (monto_total - monto_pagado) para reservas pendientes/confirmadas
            const ingresosPendientes = reservasMes?.reduce((sum, r: any) => {
                if (r.estado_reserva === 'Pendiente' || r.estado_reserva === 'Confirmada') {
                    return sum + ((r.monto_total || 0) - (r.monto_pagado || 0));
                }
                return sum;
            }, 0) || 0;

            // Reservas del mes anterior
            const { data: reservasMesAnterior } = await supabase
                .from('reserva')
                .select('monto_pagado')
                .gte('fecha_registro', startOfLastMonth.toISOString())
                .lte('fecha_registro', endOfLastMonth.toISOString())
                .neq('estado_reserva', 'Cancelada');

            const ingresosMesAnterior = reservasMesAnterior?.reduce((sum, r: any) => sum + (r.monto_pagado || 0), 0) || 0;
            const ingresosChange = ingresosMesAnterior > 0
                ? ((ingresosMes - ingresosMesAnterior) / ingresosMesAnterior * 100).toFixed(0)
                : '0';

            // 4. Usuarios Totales
            // Verificar la sesión antes de hacer la consulta
            const { data: { session }, error: sessionError } = await supabase.auth.getSession();
            console.log('Sesión actual:', {
                hasSession: !!session,
                userId: session?.user?.id,
                userEmail: session?.user?.email,
                accessToken: session?.access_token ? 'Presente' : 'Ausente'
            });

            // Verificar si el usuario tiene registro en tabla usuario
            if (session?.user?.id) {
                const { data: usuarioCheck, error: usuarioCheckError } = await supabase
                    .from('usuario')
                    .select('id_usuario, auth_user_id, email, rol, estado')
                    .eq('auth_user_id', session.user.id)
                    .single();
                
                const usuarioData = usuarioCheck as any;
                console.log('Verificación de usuario en tabla usuario:', {
                    encontrado: !!usuarioCheck,
                    datos: usuarioCheck,
                    error: usuarioCheckError,
                    userId: session.user.id,
                    usuarioAuthId: usuarioData?.auth_user_id,
                    coincide: usuarioData?.auth_user_id === session.user.id,
                    rol: usuarioData?.rol,
                    estado: usuarioData?.estado
                });
            }

            const { count: totalUsuarios, error: errorUsuarios } = await supabase
                .from('cliente')
                .select('*', { count: 'exact', head: true });

            if (errorUsuarios) {
                console.error('Error al obtener usuarios:', errorUsuarios);
                console.error('Detalles del error:', {
                    code: errorUsuarios.code,
                    message: errorUsuarios.message,
                    details: errorUsuarios.details,
                    hint: errorUsuarios.hint
                });
            } else {
                console.log('Total usuarios obtenido:', totalUsuarios);
            }

            const { count: usuariosMesAnterior, error: errorUsuariosAnterior } = await supabase
                .from('cliente')
                .select('*', { count: 'exact', head: true })
                .lte('fecha_registro', endOfLastMonth.toISOString());

            if (errorUsuariosAnterior) {
                console.error('Error al obtener usuarios mes anterior:', errorUsuariosAnterior);
            }

            const usuariosChange = usuariosMesAnterior && usuariosMesAnterior > 0
                ? ((totalUsuarios! - usuariosMesAnterior) / usuariosMesAnterior * 100).toFixed(0)
                : totalUsuarios && totalUsuarios > 0 ? '100' : '0';

            // Actualizar estadísticas
            setStats([
                {
                    title: 'Total Reservas',
                    value: totalReservas?.toString() || '0',
                    change: `${parseFloat(reservasChange) >= 0 ? '+' : ''}${reservasChange}%`,
                    trend: parseFloat(reservasChange) >= 0 ? 'up' : 'down',
                    icon: Calendar,
                    color: '#22c55e',
                    bgGradient: 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)'
                },
                {
                    title: 'Cabañas Activas',
                    value: cabanasActivas?.toString() || '0',
                    change: cabanasChange,
                    trend: 'up',
                    icon: Home,
                    color: '#3b82f6',
                    bgGradient: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)'
                },
                {
                    title: 'Ingresos del Mes',
                    value: formatCurrency(ingresosMes),
                    subtitle: ingresosPendientes > 0 ? `Pendiente: ${formatCurrency(ingresosPendientes)}` : undefined,
                    change: `${parseFloat(ingresosChange) >= 0 ? '+' : ''}${ingresosChange}%`,
                    trend: parseFloat(ingresosChange) >= 0 ? 'up' : 'down',
                    icon: DollarSign,
                    color: '#f59e0b',
                    bgGradient: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)'
                },
                {
                    title: 'Usuarios Totales',
                    value: totalUsuarios?.toString() || '0',
                    change: `${parseFloat(usuariosChange) >= 0 ? '+' : ''}${usuariosChange}%`,
                    trend: parseFloat(usuariosChange) >= 0 ? 'up' : 'down',
                    icon: Users,
                    color: '#8b5cf6',
                    bgGradient: 'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)'
                }
            ]);

            // 5. Actividad Reciente
            const { data: reservasRecientes } = await supabase
                .from('reserva')
                .select('id_reserva, fecha_registro, estado_reserva, id_cliente')
                .order('fecha_registro', { ascending: false })
                .limit(5);

            // Obtener nombres de clientes
            const clienteIds = reservasRecientes?.map((r: any) => r.id_cliente) || [];
            const { data: clientes } = await supabase
                .from('cliente')
                .select('id_cliente, nombre')
                .in('id_cliente', clienteIds);

            const clientesMap = new Map(clientes?.map((c: any) => [c.id_cliente, c.nombre]) || []);

            const actividades = reservasRecientes?.map((reserva: any) => {
                let action = 'Nueva reserva';
                if (reserva.estado_reserva === 'Cancelada') {
                    action = 'Reserva cancelada';
                } else if (reserva.estado_reserva === 'Confirmada') {
                    action = 'Reserva confirmada';
                }

                return {
                    id: reserva.id_reserva,
                    action,
                    user: clientesMap.get(reserva.id_cliente) || 'Cliente',
                    time: formatTimeAgo(reserva.fecha_registro),
                    type: reserva.estado_reserva === 'Cancelada' ? 'cancellation' : 'reservation'
                };
            }) || [];

            setRecentActivities(actividades);
        } catch (error) {
            console.error('Error loading dashboard data:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleLogout = async () => {
        await supabase.auth.signOut();
        router.push('/login');
    };


    const navItems = [
        { name: 'Dashboard', icon: LayoutDashboard, href: '/admin/dashboard', active: true },
        { name: 'Reservas', icon: Calendar, href: '/admin/reservas', active: false },
        { name: 'Cabañas', icon: Home, href: '/admin/cabanas', active: false },
        { name: 'Usuarios', icon: Users, href: '/admin/usuarios', active: false },
        { name: 'Configuración', icon: Settings, href: '/admin/configuracion', active: false }
    ];

    return (
        <div style={{
            minHeight: '100vh',
            background: 'linear-gradient(135deg, #f8fafc 0%, #f1f5f9 50%, #e2e8f0 100%)',
            position: 'relative',
            overflow: 'hidden'
        }}>
            {/* Gradient Orbs */}
            <div style={{
                position: 'absolute',
                width: '500px',
                height: '500px',
                background: 'radial-gradient(circle, rgba(148, 163, 184, 0.15) 0%, transparent 70%)',
                borderRadius: '50%',
                filter: 'blur(80px)',
                top: '-100px',
                left: '-100px',
                animation: 'float 8s ease-in-out infinite'
            }} />
            <div style={{
                position: 'absolute',
                width: '600px',
                height: '600px',
                background: 'radial-gradient(circle, rgba(203, 213, 225, 0.15) 0%, transparent 70%)',
                borderRadius: '50%',
                filter: 'blur(80px)',
                bottom: '-150px',
                right: '-150px',
                animation: 'float 10s ease-in-out infinite',
                animationDelay: '2s'
            }} />

            <div style={{ display: 'flex', minHeight: '100vh', position: 'relative', zIndex: 1 }}>
                {/* Sidebar */}
                <aside style={{
                    width: sidebarOpen ? '280px' : '0',
                    background: 'rgba(255, 255, 255, 0.95)',
                    backdropFilter: 'blur(20px)',
                    borderRight: '1px solid rgba(226, 232, 240, 0.8)',
                    boxShadow: '2px 0 10px rgba(0, 0, 0, 0.05)',
                    transition: 'all 0.3s ease',
                    overflow: 'hidden',
                    display: 'flex',
                    flexDirection: 'column'
                }}>
                    {/* Logo */}
                    <div style={{
                        padding: '24px',
                        borderBottom: '1px solid rgba(226, 232, 240, 0.8)'
                    }}>
                        <h1 style={{
                            fontSize: '1.5rem',
                            fontWeight: 800,
                            color: '#1e293b',
                            margin: 0,
                            whiteSpace: 'nowrap'
                        }}>
                            Las Cabañitas
                        </h1>
                        <p style={{
                            fontSize: '0.85rem',
                            color: '#64748b',
                            margin: '4px 0 0 0'
                        }}>
                            Panel de Administración
                        </p>
                    </div>

                    {/* Navigation */}
                    <nav style={{ flex: 1, padding: '24px 16px' }}>
                        {navItems.map((item) => (
                            <Link
                                key={item.name}
                                href={item.href}
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '12px',
                                    padding: '12px 16px',
                                    marginBottom: '8px',
                                    borderRadius: '12px',
                                    color: item.active ? '#1e293b' : '#64748b',
                                    background: item.active ? 'rgba(34, 197, 94, 0.1)' : 'transparent',
                                    textDecoration: 'none',
                                    transition: 'all 0.3s ease',
                                    fontWeight: item.active ? 600 : 500,
                                    fontSize: '0.95rem'
                                }}
                                onMouseEnter={(e) => {
                                    if (!item.active) {
                                        e.currentTarget.style.background = 'rgba(34, 197, 94, 0.05)';
                                        e.currentTarget.style.color = '#1e293b';
                                    }
                                }}
                                onMouseLeave={(e) => {
                                    if (!item.active) {
                                        e.currentTarget.style.background = 'transparent';
                                        e.currentTarget.style.color = '#64748b';
                                    }
                                }}
                            >
                                <item.icon size={20} />
                                {item.name}
                            </Link>
                        ))}
                    </nav>

                    {/* Logout Button */}
                    <div style={{ padding: '16px', borderTop: '1px solid rgba(255, 255, 255, 0.2)' }}>
                        <button
                            onClick={handleLogout}
                            style={{
                                width: '100%',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '12px',
                                padding: '12px 16px',
                                borderRadius: '12px',
                                color: '#64748b',
                                background: 'transparent',
                                border: '1px solid rgba(226, 232, 240, 0.8)',
                                cursor: 'pointer',
                                transition: 'all 0.3s ease',
                                fontSize: '0.95rem',
                                fontWeight: 500
                            }}
                            onMouseEnter={(e) => {
                                e.currentTarget.style.background = 'rgba(239, 68, 68, 0.1)';
                                e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.3)';
                                e.currentTarget.style.color = '#dc2626';
                            }}
                            onMouseLeave={(e) => {
                                e.currentTarget.style.background = 'transparent';
                                e.currentTarget.style.borderColor = 'rgba(226, 232, 240, 0.8)';
                                e.currentTarget.style.color = '#64748b';
                            }}
                        >
                            <LogOut size={20} />
                            Cerrar Sesión
                        </button>
                    </div>
                </aside>

                {/* Main Content */}
                <main style={{ flex: 1, overflow: 'auto' }}>
                    {/* Header */}
                    <header style={{
                        background: 'rgba(255, 255, 255, 0.95)',
                        backdropFilter: 'blur(20px)',
                        borderBottom: '1px solid rgba(226, 232, 240, 0.8)',
                        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)',
                        padding: '20px 32px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '20px',
                        flexWrap: 'wrap'
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                            <button
                                onClick={() => setSidebarOpen(!sidebarOpen)}
                                style={{
                                    background: 'rgba(241, 245, 249, 0.8)',
                                    border: 'none',
                                    borderRadius: '8px',
                                    padding: '8px',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    transition: 'all 0.3s ease'
                                }}
                                onMouseEnter={(e) => {
                                    e.currentTarget.style.background = 'rgba(226, 232, 240, 0.8)';
                                }}
                                onMouseLeave={(e) => {
                                    e.currentTarget.style.background = 'rgba(241, 245, 249, 0.8)';
                                }}
                            >
                                {sidebarOpen ? <X size={24} color="#1e293b" /> : <Menu size={24} color="#1e293b" />}
                            </button>
                            <div>
                                <h2 style={{
                                    fontSize: '1.75rem',
                                    fontWeight: 800,
                                    color: '#1e293b',
                                    margin: 0
                                }}>
                                    Dashboard
                                </h2>
                                <p style={{
                                    fontSize: '0.9rem',
                                    color: '#64748b',
                                    margin: '4px 0 0 0'
                                }}>
                                    Bienvenido, {userEmail.split('@')[0]}
                                </p>
                            </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <button style={{
                                background: 'rgba(241, 245, 249, 0.8)',
                                border: 'none',
                                borderRadius: '8px',
                                padding: '10px',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                transition: 'all 0.3s ease',
                                position: 'relative'
                            }}>
                                <Bell size={20} color="#1e293b" />
                                <span style={{
                                    position: 'absolute',
                                    top: '6px',
                                    right: '6px',
                                    width: '8px',
                                    height: '8px',
                                    background: '#ef4444',
                                    borderRadius: '50%',
                                    border: '2px solid white'
                                }} />
                            </button>
                        </div>
                    </header>

                    {/* Dashboard Content */}
                    <div style={{ padding: '32px' }}>
                        {loading ? (
                            <div style={{ 
                                display: 'flex', 
                                justifyContent: 'center', 
                                alignItems: 'center', 
                                minHeight: '400px',
                                color: '#64748b'
                            }}>
                                <div style={{ textAlign: 'center' }}>
                                    <div style={{
                                        width: '50px',
                                        height: '50px',
                                        border: '4px solid rgba(226, 232, 240, 0.8)',
                                        borderTopColor: '#3b82f6',
                                        borderRadius: '50%',
                                        animation: 'spin 0.8s linear infinite',
                                        margin: '0 auto 16px'
                                    }}></div>
                                    <p>Cargando datos...</p>
                                </div>
                            </div>
                        ) : (
                            <>
                        {/* Stats Grid */}
                        <div style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
                            gap: '24px',
                            marginBottom: '32px'
                        }}>
                            {stats.map((stat, index) => (
                                <div
                                    key={index}
                                    style={{
                                        background: 'rgba(255, 255, 255, 0.95)',
                                        backdropFilter: 'blur(20px)',
                                        border: '1px solid rgba(226, 232, 240, 0.8)',
                                        boxShadow: '0 4px 6px rgba(0, 0, 0, 0.05)',
                                        borderRadius: '20px',
                                        padding: '24px',
                                        transition: 'all 0.3s ease',
                                        cursor: 'pointer',
                                        animation: `fadeInUp 0.6s ease-out ${index * 0.1}s backwards`
                                    }}
                                    onMouseEnter={(e) => {
                                        e.currentTarget.style.transform = 'translateY(-8px)';
                                        e.currentTarget.style.boxShadow = '0 20px 40px rgba(0, 0, 0, 0.15)';
                                    }}
                                    onMouseLeave={(e) => {
                                        e.currentTarget.style.transform = 'translateY(0)';
                                        e.currentTarget.style.boxShadow = 'none';
                                    }}
                                >
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '16px' }}>
                                        <div style={{
                                            width: '48px',
                                            height: '48px',
                                            borderRadius: '12px',
                                            background: stat.bgGradient,
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            boxShadow: `0 8px 16px ${stat.color}40`
                                        }}>
                                            <stat.icon size={24} color="white" />
                                        </div>
                                        <div style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '4px',
                                            padding: '4px 12px',
                                            borderRadius: '20px',
                                            background: stat.trend === 'up' ? 'rgba(34, 197, 94, 0.2)' : 'rgba(239, 68, 68, 0.2)',
                                            color: stat.trend === 'up' ? '#22c55e' : '#ef4444',
                                            fontSize: '0.85rem',
                                            fontWeight: 600
                                        }}>
                                            {stat.trend === 'up' ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                                            {stat.change}
                                        </div>
                                    </div>
                                    <h3 style={{
                                        fontSize: '0.9rem',
                                        fontWeight: 500,
                                        color: '#64748b',
                                        margin: '0 0 8px 0',
                                        fontFamily: 'Inter, sans-serif'
                                    }}>
                                        {stat.title}
                                    </h3>
                                    <p style={{
                                        fontSize: '2rem',
                                        fontWeight: 800,
                                        color: '#1e293b',
                                        margin: 0
                                    }}>
                                        {stat.value}
                                    </p>
                                    {stat.subtitle && (
                                        <p style={{
                                            fontSize: '0.85rem',
                                            fontWeight: 500,
                                            color: '#94a3b8',
                                            margin: '4px 0 0 0'
                                        }}>
                                            {stat.subtitle}
                                        </p>
                                    )}
                                </div>
                            ))}
                        </div>

                        {/* Recent Activity */}
                        <div style={{
                            background: 'rgba(255, 255, 255, 0.95)',
                            backdropFilter: 'blur(20px)',
                            border: '1px solid rgba(226, 232, 240, 0.8)',
                            boxShadow: '0 4px 6px rgba(0, 0, 0, 0.05)',
                            borderRadius: '20px',
                            padding: '28px',
                            animation: 'fadeInUp 0.8s ease-out 0.4s backwards'
                        }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                                <h3 style={{
                                    fontSize: '1.25rem',
                                    fontWeight: 700,
                                    color: '#1e293b',
                                    margin: 0,
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '10px'
                                }}>
                                    <Activity size={24} />
                                    Actividad Reciente
                                </h3>
                                <Link
                                    href="/admin/actividad"
                                    style={{
                                        color: '#3b82f6',
                                        fontSize: '0.9rem',
                                        fontWeight: 500,
                                        textDecoration: 'none',
                                        transition: 'all 0.3s ease'
                                    }}
                                    onMouseEnter={(e) => {
                                        e.currentTarget.style.textDecoration = 'underline';
                                    }}
                                    onMouseLeave={(e) => {
                                        e.currentTarget.style.textDecoration = 'none';
                                    }}
                                >
                                    Ver todo →
                                </Link>
                            </div>

                            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                {recentActivities.map((activity) => (
                                    <div
                                        key={activity.id}
                                        style={{
                                            display: 'flex',
                                            justifyContent: 'space-between',
                                            alignItems: 'center',
                                            padding: '16px',
                                            background: 'rgba(241, 245, 249, 0.5)',
                                            borderRadius: '12px',
                                            transition: 'all 0.3s ease',
                                            cursor: 'pointer'
                                        }}
                                        onMouseEnter={(e) => {
                                            e.currentTarget.style.background = 'rgba(241, 245, 249, 0.8)';
                                            e.currentTarget.style.transform = 'translateX(4px)';
                                        }}
                                        onMouseLeave={(e) => {
                                            e.currentTarget.style.background = 'rgba(241, 245, 249, 0.5)';
                                            e.currentTarget.style.transform = 'translateX(0)';
                                        }}
                                    >
                                        <div>
                                            <p style={{
                                                fontSize: '0.95rem',
                                                fontWeight: 600,
                                                color: '#1e293b',
                                                margin: '0 0 4px 0'
                                            }}>
                                                {activity.action}
                                            </p>
                                            <p style={{
                                                fontSize: '0.85rem',
                                                color: '#64748b',
                                                margin: 0
                                            }}>
                                                {activity.user}
                                            </p>
                                        </div>
                                        <span style={{
                                            fontSize: '0.85rem',
                                            color: '#94a3b8',
                                            fontWeight: 500
                                        }}>
                                            {activity.time}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>
                            </>
                        )}
                    </div>
                </main>
            </div>
        </div>
    );
}
