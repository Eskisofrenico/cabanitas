'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { formatCurrency, formatDate, formatDateTime } from '@/lib/utils'
import {
    LayoutDashboard,
    Wrench,
    Package,
    Home,
    AlertTriangle,
    CheckCircle,
    Clock,
    LogOut,
    Menu,
    TrendingUp,
    TrendingDown,
    Activity,
    AlertCircle
} from 'lucide-react'

interface Mantenimiento {
    id_mantenimiento: number
    id_cabana: number
    tipo_mantenimiento: string
    descripcion_problema: string | null
    nivel_urgencia: 'Baja' | 'Media' | 'Alta' | 'Critica'
    estado: 'Programado' | 'En_Proceso' | 'Completado' | 'Cancelado'
    fecha_programada: string
    fecha_ejecucion: string | null
    costo_mano_obra: number
    costo_materiales: number
    descripcion_solucion: string | null
    area_afectada: string | null
}

interface InventarioAlerta {
    id_inventario: number
    id_cabana: number
    id_item: number
    cantidad_esperada: number
    cantidad_actual: number
    cabana: {
        nombre: string
        codigo_cabana: string
    }
    item: {
        nombre_item: string
        codigo_item: string
    }
}

interface Cabana {
    id_cabana: number
    nombre: string
    codigo_cabana: string
    estado: 'Disponible' | 'Mantenimiento' | 'Fuera_Servicio'
}

export default function EncargadoDashboard() {
    const router = useRouter()
    const supabase = createClient()
    
    const [sidebarOpen, setSidebarOpen] = useState(true)
    const [userEmail, setUserEmail] = useState<string>('')
    const [loading, setLoading] = useState(true)
    
    // Datos
    const [mantenimientosPendientes, setMantenimientosPendientes] = useState<Mantenimiento[]>([])
    const [mantenimientosCriticos, setMantenimientosCriticos] = useState<Mantenimiento[]>([])
    const [alertasInventario, setAlertasInventario] = useState<InventarioAlerta[]>([])
    const [cabanas, setCabanas] = useState<Cabana[]>([])
    const [totalMantenimientos, setTotalMantenimientos] = useState(0)
    const [totalItemsFaltantes, setTotalItemsFaltantes] = useState(0)

    useEffect(() => {
        checkAuth()
    }, [])

    useEffect(() => {
        if (userEmail) {
            loadDashboardData()
        }
    }, [userEmail])

    const checkAuth = async () => {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) {
            router.push('/login')
            return
        }
        
        // Verificar que el usuario tenga rol de Encargado_Cabanas
        const { data: usuarioData, error: usuarioError } = await supabase
            .from('usuario')
            .select('rol, estado')
            .eq('auth_user_id', user.id)
            .single()
        
        if (usuarioError || !usuarioData || (usuarioData as any).rol !== 'Encargado_Cabanas' || (usuarioData as any).estado !== 'Activo') {
            alert('No tienes permisos de encargado.')
            router.push('/login')
            return
        }
        
        setUserEmail(user.email || '')
    }

    const loadDashboardData = async () => {
        try {
            setLoading(true)
            
            // Cargar mantenimientos pendientes
            const { data: mantenimientosData, error: mantenimientosError } = await supabase
                .from('mantenimiento')
                .select('*')
                .in('estado', ['Programado', 'En_Proceso'])
                .order('nivel_urgencia', { ascending: false })
                .order('fecha_programada', { ascending: true })
            
            if (!mantenimientosError && mantenimientosData) {
                const mantenimientos = mantenimientosData as Mantenimiento[]
                setMantenimientosPendientes(mantenimientos)
                setMantenimientosCriticos(mantenimientos.filter(m => m.nivel_urgencia === 'Critica'))
                setTotalMantenimientos(mantenimientos.length)
            }
            
            // Cargar alertas de inventario (cantidad_actual < cantidad_esperada)
            // Cargamos los datos por separado y los combinamos en JavaScript
            const { data: inventarioData, error: inventarioError } = await supabase
                .from('inventario_cabana')
                .select('*')
            
            if (!inventarioError && inventarioData) {
                // Filtrar solo los que tienen cantidad_actual < cantidad_esperada
                const inventarioFiltrado = inventarioData.filter((inv: any) => inv.cantidad_actual < inv.cantidad_esperada)
                
                // Extraer IDs únicos
                const idsCabanas = [...new Set(inventarioFiltrado.map((inv: any) => inv.id_cabana))]
                const idsItems = [...new Set(inventarioFiltrado.map((inv: any) => inv.id_item))]
                
                // Crear mapas para búsqueda rápida
                const cabanasMap = new Map<number, any>()
                const itemsMap = new Map<number, any>()
                
                // Cargar datos de cabañas solo si hay IDs
                if (idsCabanas.length > 0) {
                    const { data: cabanasData } = await supabase
                        .from('cabana')
                        .select('id_cabana, nombre, codigo_cabana')
                        .in('id_cabana', idsCabanas)
                    
                    cabanasData?.forEach((c: any) => cabanasMap.set(c.id_cabana, c))
                }
                
                // Cargar datos de items solo si hay IDs
                if (idsItems.length > 0) {
                    const { data: itemsData } = await supabase
                        .from('item_inventario')
                        .select('id_item, nombre_item, codigo_item')
                        .in('id_item', idsItems)
                    
                    itemsData?.forEach((i: any) => itemsMap.set(i.id_item, i))
                }
                
                // Combinar datos
                const alertas = inventarioFiltrado.map((inv: any) => ({
                    id_inventario: inv.id_inventario,
                    id_cabana: inv.id_cabana,
                    id_item: inv.id_item,
                    cantidad_esperada: inv.cantidad_esperada,
                    cantidad_actual: inv.cantidad_actual,
                    cabana: cabanasMap.get(inv.id_cabana) || null,
                    item: itemsMap.get(inv.id_item) || null
                })) as InventarioAlerta[]
                
                setAlertasInventario(alertas)
                setTotalItemsFaltantes(alertas.length)
            }
            
            // Cargar cabañas
            const { data: cabanasData, error: cabanasError } = await supabase
                .from('cabana')
                .select('id_cabana, nombre, codigo_cabana, estado')
                .order('nombre')
            
            if (cabanasError) {
                console.error('Error al cargar cabañas:', cabanasError)
            }
            
            if (!cabanasError && cabanasData) {
                setCabanas(cabanasData as Cabana[])
            } else {
                // Si hay error o no hay datos, inicializar como array vacío
                setCabanas([])
            }
            
        } catch (error) {
            console.error('Error al cargar datos:', error)
        } finally {
            setLoading(false)
        }
    }

    const handleLogout = async () => {
        await supabase.auth.signOut()
        router.push('/login')
    }

    const getUrgenciaColor = (nivelUrgencia: string): React.CSSProperties => {
        switch (nivelUrgencia) {
            case 'Critica':
                return { background: '#fee2e2', color: '#dc2626' }
            case 'Alta':
                return { background: '#fef3c7', color: '#d97706' }
            case 'Media':
                return { background: '#fef3c7', color: '#f59e0b' }
            case 'Baja':
                return { background: '#dbeafe', color: '#2563eb' }
            default:
                return { background: '#f3f4f6', color: '#1f2937' }
        }
    }

    const getEstadoColor = (estado: string): React.CSSProperties => {
        switch (estado) {
            case 'Disponible':
                return { background: '#d1fae5', color: '#065f46' }
            case 'Mantenimiento':
                return { background: '#fef3c7', color: '#92400e' }
            case 'Fuera_Servicio':
                return { background: '#fee2e2', color: '#991b1b' }
            default:
                return { background: '#f3f4f6', color: '#1f2937' }
        }
    }

    const navItems = [
        { name: 'Dashboard', icon: LayoutDashboard, href: '/encargado/dashboard', active: true },
        { name: 'Inventario', icon: Package, href: '/encargado/inventario', active: false },
        { name: 'Mantenimiento', icon: Wrench, href: '/encargado/mantenimiento', active: false },
        { name: 'Cabañas', icon: Home, href: '/encargado/cabanas', active: false }
    ]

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
                background: 'radial-gradient(circle, rgba(34, 197, 94, 0.15) 0%, transparent 70%)',
                borderRadius: '50%',
                filter: 'blur(80px)',
                top: '-100px',
                left: '-100px',
            }} />
            <div style={{
                position: 'absolute',
                width: '600px',
                height: '600px',
                background: 'radial-gradient(circle, rgba(34, 197, 94, 0.15) 0%, transparent 70%)',
                borderRadius: '50%',
                filter: 'blur(80px)',
                bottom: '-150px',
                right: '-150px',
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
                            Panel de Encargado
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
                            >
                                <item.icon size={20} />
                                <span>{item.name}</span>
                            </Link>
                        ))}
                    </nav>

                    {/* User Info & Logout */}
                    <div style={{
                        padding: '24px',
                        borderTop: '1px solid rgba(226, 232, 240, 0.8)'
                    }}>
                        <p style={{
                            fontSize: '0.85rem',
                            color: '#64748b',
                            margin: '0 0 12px 0',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis'
                        }}>
                            {userEmail}
                        </p>
                        <button
                            onClick={handleLogout}
                            style={{
                                width: '100%',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px',
                                padding: '10px 16px',
                                background: 'rgba(239, 68, 68, 0.1)',
                                color: '#dc2626',
                                border: 'none',
                                borderRadius: '8px',
                                cursor: 'pointer',
                                fontSize: '0.9rem',
                                fontWeight: 500,
                                transition: 'all 0.2s ease'
                            }}
                            onMouseOver={(e) => {
                                e.currentTarget.style.background = 'rgba(239, 68, 68, 0.2)'
                            }}
                            onMouseOut={(e) => {
                                e.currentTarget.style.background = 'rgba(239, 68, 68, 0.1)'
                            }}
                        >
                            <LogOut size={18} />
                            <span>Cerrar Sesión</span>
                        </button>
                    </div>
                </aside>

                {/* Main Content */}
                <main style={{
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    overflow: 'hidden'
                }}>
                    {/* Header */}
                    <header style={{
                        background: 'rgba(255, 255, 255, 0.95)',
                        backdropFilter: 'blur(20px)',
                        borderBottom: '1px solid rgba(226, 232, 240, 0.8)',
                        padding: '20px 32px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        boxShadow: '0 2px 10px rgba(0, 0, 0, 0.05)'
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                            <button
                                onClick={() => setSidebarOpen(!sidebarOpen)}
                                style={{
                                    background: 'transparent',
                                    border: 'none',
                                    cursor: 'pointer',
                                    padding: '8px',
                                    borderRadius: '8px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    color: '#64748b'
                                }}
                            >
                                <Menu size={24} />
                            </button>
                            <div>
                                <h1 style={{
                                    fontSize: '1.75rem',
                                    fontWeight: 700,
                                    color: '#1e293b',
                                    margin: 0
                                }}>
                                    Dashboard Operativo
                                </h1>
                                <p style={{
                                    fontSize: '0.9rem',
                                    color: '#64748b',
                                    margin: '4px 0 0 0'
                                }}>
                                    Gestión de inventario y mantenimiento
                                </p>
                            </div>
                        </div>
                    </header>

                    {/* Content */}
                    <div style={{
                        flex: 1,
                        padding: '32px',
                        overflowY: 'auto'
                    }}>
                        {loading ? (
                            <div style={{
                                background: 'rgba(255, 255, 255, 0.95)',
                                borderRadius: '16px',
                                padding: '48px',
                                textAlign: 'center'
                            }}>
                                <div style={{
                                    display: 'inline-block',
                                    width: '40px',
                                    height: '40px',
                                    border: '4px solid #e2e8f0',
                                    borderTopColor: '#22c55e',
                                    borderRadius: '50%',
                                    animation: 'spin 1s linear infinite'
                                }} />
                                <p style={{ marginTop: '16px', color: '#64748b' }}>Cargando datos...</p>
                            </div>
                        ) : (
                            <>
                                {/* Stats Cards */}
                                <div style={{
                                    display: 'grid',
                                    gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
                                    gap: '24px',
                                    marginBottom: '32px'
                                }}>
                                    <div style={{
                                        background: 'rgba(255, 255, 255, 0.95)',
                                        borderRadius: '16px',
                                        padding: '24px',
                                        boxShadow: '0 2px 10px rgba(0, 0, 0, 0.05)',
                                        borderLeft: '4px solid #dc2626'
                                    }}>
                                        <div style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'space-between',
                                            marginBottom: '12px'
                                        }}>
                                            <h3 style={{
                                                fontSize: '0.9rem',
                                                fontWeight: 600,
                                                color: '#64748b',
                                                margin: 0,
                                                textTransform: 'uppercase',
                                                letterSpacing: '0.05em'
                                            }}>
                                                Mantenimientos Críticos
                                            </h3>
                                            <AlertTriangle size={20} color="#dc2626" />
                                        </div>
                                        <p style={{
                                            fontSize: '2rem',
                                            fontWeight: 700,
                                            color: '#1e293b',
                                            margin: 0
                                        }}>
                                            {mantenimientosCriticos.length}
                                        </p>
                                        <p style={{
                                            fontSize: '0.85rem',
                                            color: '#64748b',
                                            margin: '8px 0 0 0'
                                        }}>
                                            Requieren atención inmediata
                                        </p>
                                    </div>

                                    <div style={{
                                        background: 'rgba(255, 255, 255, 0.95)',
                                        borderRadius: '16px',
                                        padding: '24px',
                                        boxShadow: '0 2px 10px rgba(0, 0, 0, 0.05)',
                                        borderLeft: '4px solid #f59e0b'
                                    }}>
                                        <div style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'space-between',
                                            marginBottom: '12px'
                                        }}>
                                            <h3 style={{
                                                fontSize: '0.9rem',
                                                fontWeight: 600,
                                                color: '#64748b',
                                                margin: 0,
                                                textTransform: 'uppercase',
                                                letterSpacing: '0.05em'
                                            }}>
                                                Mantenimientos Pendientes
                                            </h3>
                                            <Wrench size={20} color="#f59e0b" />
                                        </div>
                                        <p style={{
                                            fontSize: '2rem',
                                            fontWeight: 700,
                                            color: '#1e293b',
                                            margin: 0
                                        }}>
                                            {totalMantenimientos}
                                        </p>
                                        <p style={{
                                            fontSize: '0.85rem',
                                            color: '#64748b',
                                            margin: '8px 0 0 0'
                                        }}>
                                            En espera o en proceso
                                        </p>
                                    </div>

                                    <div style={{
                                        background: 'rgba(255, 255, 255, 0.95)',
                                        borderRadius: '16px',
                                        padding: '24px',
                                        boxShadow: '0 2px 10px rgba(0, 0, 0, 0.05)',
                                        borderLeft: '4px solid #3b82f6'
                                    }}>
                                        <div style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'space-between',
                                            marginBottom: '12px'
                                        }}>
                                            <h3 style={{
                                                fontSize: '0.9rem',
                                                fontWeight: 600,
                                                color: '#64748b',
                                                margin: 0,
                                                textTransform: 'uppercase',
                                                letterSpacing: '0.05em'
                                            }}>
                                                Ítems Faltantes
                                            </h3>
                                            <Package size={20} color="#3b82f6" />
                                        </div>
                                        <p style={{
                                            fontSize: '2rem',
                                            fontWeight: 700,
                                            color: '#1e293b',
                                            margin: 0
                                        }}>
                                            {totalItemsFaltantes}
                                        </p>
                                        <p style={{
                                            fontSize: '0.85rem',
                                            color: '#64748b',
                                            margin: '8px 0 0 0'
                                        }}>
                                            Requieren reposición
                                        </p>
                                    </div>

                                    <div style={{
                                        background: 'rgba(255, 255, 255, 0.95)',
                                        borderRadius: '16px',
                                        padding: '24px',
                                        boxShadow: '0 2px 10px rgba(0, 0, 0, 0.05)',
                                        borderLeft: '4px solid #22c55e'
                                    }}>
                                        <div style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'space-between',
                                            marginBottom: '12px'
                                        }}>
                                            <h3 style={{
                                                fontSize: '0.9rem',
                                                fontWeight: 600,
                                                color: '#64748b',
                                                margin: 0,
                                                textTransform: 'uppercase',
                                                letterSpacing: '0.05em'
                                            }}>
                                                Cabañas Totales
                                            </h3>
                                            <Home size={20} color="#22c55e" />
                                        </div>
                                        <p style={{
                                            fontSize: '2rem',
                                            fontWeight: 700,
                                            color: '#1e293b',
                                            margin: 0
                                        }}>
                                            {cabanas.length}
                                        </p>
                                        <p style={{
                                            fontSize: '0.85rem',
                                            color: '#64748b',
                                            margin: '8px 0 0 0'
                                        }}>
                                            En el sistema
                                        </p>
                                    </div>
                                </div>

                                <div style={{
                                    display: 'grid',
                                    gridTemplateColumns: 'repeat(auto-fit, minmax(500px, 1fr))',
                                    gap: '24px'
                                }}>
                                    {/* Mantenimientos Pendientes */}
                                    <div style={{
                                        background: 'rgba(255, 255, 255, 0.95)',
                                        borderRadius: '16px',
                                        padding: '24px',
                                        boxShadow: '0 2px 10px rgba(0, 0, 0, 0.05)'
                                    }}>
                                        <div style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'space-between',
                                            marginBottom: '20px'
                                        }}>
                                            <h2 style={{
                                                fontSize: '1.25rem',
                                                fontWeight: 700,
                                                color: '#1e293b',
                                                margin: 0
                                            }}>
                                                Mantenimientos Pendientes
                                            </h2>
                                            <Link href="/encargado/mantenimiento" style={{
                                                fontSize: '0.9rem',
                                                color: '#3b82f6',
                                                textDecoration: 'none',
                                                fontWeight: 500
                                            }}>
                                                Ver todos →
                                            </Link>
                                        </div>

                                        {mantenimientosPendientes.length === 0 ? (
                                            <div style={{
                                                padding: '32px',
                                                textAlign: 'center',
                                                color: '#94a3b8'
                                            }}>
                                                <CheckCircle size={32} style={{ marginBottom: '12px', opacity: 0.5 }} />
                                                <p style={{ margin: 0 }}>No hay mantenimientos pendientes</p>
                                            </div>
                                        ) : (
                                            <div style={{
                                                display: 'flex',
                                                flexDirection: 'column',
                                                gap: '12px'
                                            }}>
                                                {mantenimientosPendientes.slice(0, 5).map((mant, index) => {
                                                    const cabana = cabanas.find(c => c.id_cabana === mant.id_cabana)
                                                    return (
                                                        <div
                                                            key={mant.id_mantenimiento || `mantenimiento-${index}`}
                                                            style={{
                                                                padding: '16px',
                                                                background: '#f8fafc',
                                                                borderRadius: '12px',
                                                                border: '1px solid #e2e8f0'
                                                            }}
                                                        >
                                                            <div style={{
                                                                display: 'flex',
                                                                justifyContent: 'space-between',
                                                                alignItems: 'flex-start',
                                                                marginBottom: '8px'
                                                            }}>
                                                                <div style={{ flex: 1 }}>
                                                                    <div style={{
                                                                        display: 'flex',
                                                                        alignItems: 'center',
                                                                        gap: '8px',
                                                                        marginBottom: '4px'
                                                                    }}>
                                                                        <span style={{
                                                                            display: 'inline-block',
                                                                            padding: '4px 8px',
                                                                            borderRadius: '6px',
                                                                            fontSize: '0.75rem',
                                                                            fontWeight: 600,
                                                                            ...getUrgenciaColor(mant.nivel_urgencia)
                                                                        }}>
                                                                            {mant.nivel_urgencia}
                                                                        </span>
                                                                        <span style={{
                                                                            fontSize: '0.85rem',
                                                                            color: '#64748b'
                                                                        }}>
                                                                            {mant.estado.replace('_', ' ')}
                                                                        </span>
                                                                    </div>
                                                                    <p style={{
                                                                        fontSize: '0.95rem',
                                                                        fontWeight: 600,
                                                                        color: '#1e293b',
                                                                        margin: '0 0 4px 0'
                                                                    }}>
                                                                        {cabana?.nombre || `Cabaña ${mant.id_cabana}`} - {mant.tipo_mantenimiento}
                                                                    </p>
                                                                    {mant.descripcion_problema && (
                                                                        <p style={{
                                                                            fontSize: '0.85rem',
                                                                            color: '#64748b',
                                                                            margin: 0
                                                                        }}>
                                                                            {mant.descripcion_problema}
                                                                        </p>
                                                                    )}
                                                                    {mant.area_afectada && (
                                                                        <p style={{
                                                                            fontSize: '0.8rem',
                                                                            color: '#94a3b8',
                                                                            margin: '4px 0 0 0'
                                                                        }}>
                                                                            Área: {mant.area_afectada}
                                                                        </p>
                                                                    )}
                                                                </div>
                                                            </div>
                                                            <div style={{
                                                                display: 'flex',
                                                                alignItems: 'center',
                                                                gap: '16px',
                                                                marginTop: '8px',
                                                                fontSize: '0.85rem',
                                                                color: '#64748b'
                                                            }}>
                                                                <span>📅 {formatDate(mant.fecha_programada)}</span>
                                                                {mant.costo_mano_obra + mant.costo_materiales > 0 && (
                                                                    <span>💰 {formatCurrency(mant.costo_mano_obra + mant.costo_materiales)}</span>
                                                                )}
                                                            </div>
                                                        </div>
                                                    )
                                                })}
                                            </div>
                                        )}
                                    </div>

                                    {/* Alertas de Inventario */}
                                    <div style={{
                                        background: 'rgba(255, 255, 255, 0.95)',
                                        borderRadius: '16px',
                                        padding: '24px',
                                        boxShadow: '0 2px 10px rgba(0, 0, 0, 0.05)'
                                    }}>
                                        <div style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'space-between',
                                            marginBottom: '20px'
                                        }}>
                                            <h2 style={{
                                                fontSize: '1.25rem',
                                                fontWeight: 700,
                                                color: '#1e293b',
                                                margin: 0
                                            }}>
                                                Alertas de Inventario
                                            </h2>
                                            <Link href="/encargado/inventario" style={{
                                                fontSize: '0.9rem',
                                                color: '#3b82f6',
                                                textDecoration: 'none',
                                                fontWeight: 500
                                            }}>
                                                Ver inventario →
                                            </Link>
                                        </div>

                                        {alertasInventario.length === 0 ? (
                                            <div style={{
                                                padding: '32px',
                                                textAlign: 'center',
                                                color: '#94a3b8'
                                            }}>
                                                <CheckCircle size={32} style={{ marginBottom: '12px', opacity: 0.5 }} />
                                                <p style={{ margin: 0 }}>No hay ítems faltantes</p>
                                            </div>
                                        ) : (
                                            <div style={{
                                                display: 'flex',
                                                flexDirection: 'column',
                                                gap: '12px'
                                            }}>
                                                {alertasInventario.slice(0, 5).map((alerta, index) => (
                                                    <div
                                                        key={alerta.id_inventario || `alerta-${index}`}
                                                        style={{
                                                            padding: '16px',
                                                            background: '#fef3c7',
                                                            borderRadius: '12px',
                                                            border: '1px solid #fde68a'
                                                        }}
                                                    >
                                                        <div style={{
                                                            display: 'flex',
                                                            justifyContent: 'space-between',
                                                            alignItems: 'flex-start',
                                                            marginBottom: '8px'
                                                        }}>
                                                            <div style={{ flex: 1 }}>
                                                                <p style={{
                                                                    fontSize: '0.95rem',
                                                                    fontWeight: 600,
                                                                    color: '#1e293b',
                                                                    margin: '0 0 4px 0'
                                                                }}>
                                                                    {alerta.item?.nombre_item || 'Ítem'}
                                                                </p>
                                                                <p style={{
                                                                    fontSize: '0.85rem',
                                                                    color: '#64748b',
                                                                    margin: 0
                                                                }}>
                                                                    {alerta.cabana?.nombre || `Cabaña ${alerta.id_cabana}`} ({alerta.cabana?.codigo_cabana})
                                                                </p>
                                                            </div>
                                                        </div>
                                                        <div style={{
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            gap: '16px',
                                                            marginTop: '8px',
                                                            fontSize: '0.85rem',
                                                            color: '#92400e',
                                                            fontWeight: 500
                                                        }}>
                                                            <span>Esperado: {alerta.cantidad_esperada}</span>
                                                            <span>Actual: {alerta.cantidad_actual}</span>
                                                            <span style={{
                                                                color: '#dc2626',
                                                                fontWeight: 600
                                                            }}>
                                                                Faltan: {alerta.cantidad_esperada - alerta.cantidad_actual}
                                                            </span>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Estado de Cabañas */}
                                <div style={{
                                    background: 'rgba(255, 255, 255, 0.95)',
                                    borderRadius: '16px',
                                    padding: '24px',
                                    marginTop: '24px',
                                    boxShadow: '0 2px 10px rgba(0, 0, 0, 0.05)'
                                }}>
                                    <h2 style={{
                                        fontSize: '1.25rem',
                                        fontWeight: 700,
                                        color: '#1e293b',
                                        margin: '0 0 20px 0'
                                    }}>
                                        Estado de Cabañas
                                    </h2>
                                    <div style={{
                                        display: 'grid',
                                        gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
                                        gap: '16px'
                                    }}>
                                        {cabanas.map((cabana) => (
                                            <div
                                                key={cabana.id_cabana}
                                                style={{
                                                    padding: '16px',
                                                    background: '#f8fafc',
                                                    borderRadius: '12px',
                                                    border: '1px solid #e2e8f0'
                                                }}
                                            >
                                                <p style={{
                                                    fontSize: '0.95rem',
                                                    fontWeight: 600,
                                                    color: '#1e293b',
                                                    margin: '0 0 8px 0'
                                                }}>
                                                    {cabana.nombre}
                                                </p>
                                                <p style={{
                                                    fontSize: '0.85rem',
                                                    color: '#64748b',
                                                    margin: '0 0 8px 0',
                                                    fontFamily: 'monospace'
                                                }}>
                                                    {cabana.codigo_cabana}
                                                </p>
                                                <span style={{
                                                    display: 'inline-block',
                                                    padding: '4px 12px',
                                                    borderRadius: '6px',
                                                    fontSize: '0.85rem',
                                                    fontWeight: 500,
                                                    ...getEstadoColor(cabana.estado)
                                                }}>
                                                    {cabana.estado.replace('_', ' ')}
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

            <style jsx>{`
                @keyframes spin {
                    to { transform: rotate(360deg); }
                }
            `}</style>
        </div>
    )
}

