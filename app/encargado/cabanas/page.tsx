'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { formatCurrency, formatDate } from '@/lib/utils'
import {
    LayoutDashboard,
    Wrench,
    Package,
    Home,
    LogOut,
    Menu,
    Search,
    Eye,
    CheckCircle,
    AlertTriangle,
    Filter,
    Users,
    Bed,
    Bath,
    Calendar,
    DollarSign,
    X
} from 'lucide-react'

interface Cabana {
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

interface MantenimientoInfo {
    id_mantenimiento: number
    tipo_mantenimiento: string
    nivel_urgencia: string
    estado: string
    fecha_programada: string
    descripcion_problema: string | null
}

interface InventarioInfo {
    totalItems: number
    itemsFaltantes: number
}

export default function EncargadoCabanasPage() {
    const router = useRouter()
    const supabase = createClient()
    
    const [sidebarOpen, setSidebarOpen] = useState(true)
    const [userEmail, setUserEmail] = useState<string>('')
    const [loading, setLoading] = useState(true)
    const [cabanas, setCabanas] = useState<Cabana[]>([])
    const [mantenimientosPorCabana, setMantenimientosPorCabana] = useState<Map<number, MantenimientoInfo[]>>(new Map())
    const [inventarioPorCabana, setInventarioPorCabana] = useState<Map<number, InventarioInfo>>(new Map())
    
    // Filtros
    const [filtroEstado, setFiltroEstado] = useState<string>('Todos')
    const [busqueda, setBusqueda] = useState('')
    
    // Modal
    const [cabanaSeleccionada, setCabanaSeleccionada] = useState<Cabana | null>(null)
    const [mostrarModal, setMostrarModal] = useState(false)
    const [cambiandoEstado, setCambiandoEstado] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [successMessage, setSuccessMessage] = useState<string | null>(null)

    useEffect(() => {
        checkAuth()
    }, [])

    useEffect(() => {
        if (userEmail) {
            loadData()
        }
    }, [userEmail, filtroEstado, busqueda])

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

    const loadData = async () => {
        try {
            setLoading(true)
            
            // Cargar cabañas
            let query = supabase
                .from('cabana')
                .select('*')
                .order('nombre')
            
            // Aplicar filtro de estado
            if (filtroEstado !== 'Todos') {
                query = query.eq('estado', filtroEstado)
            }
            
            const { data: cabanasData, error: cabanasError } = await query
            
            if (cabanasError) {
                console.error('Error al cargar cabañas:', cabanasError)
                throw cabanasError
            }
            
            // Aplicar búsqueda en memoria
            let cabanasFiltradas = cabanasData || []
            
            if (busqueda.trim()) {
                const busquedaLower = busqueda.toLowerCase()
                cabanasFiltradas = cabanasFiltradas.filter((c: any) => 
                    c.nombre.toLowerCase().includes(busquedaLower) ||
                    c.codigo_cabana.toLowerCase().includes(busquedaLower) ||
                    (c.descripcion && c.descripcion.toLowerCase().includes(busquedaLower))
                )
            }
            
            setCabanas(cabanasFiltradas as Cabana[])
            
            // Cargar mantenimientos pendientes por cabaña
            const idsCabanas = cabanasFiltradas.map((c: any) => c.id_cabana)
            if (idsCabanas.length > 0) {
                const { data: mantenimientosData } = await supabase
                    .from('mantenimiento')
                    .select('id_mantenimiento, id_cabana, tipo_mantenimiento, nivel_urgencia, estado, fecha_programada, descripcion_problema')
                    .in('id_cabana', idsCabanas)
                    .in('estado', ['Programado', 'En_Proceso'])
                
                const mantenimientosMap = new Map<number, MantenimientoInfo[]>()
                if (mantenimientosData) {
                    mantenimientosData.forEach((mant: any) => {
                        if (!mantenimientosMap.has(mant.id_cabana)) {
                            mantenimientosMap.set(mant.id_cabana, [])
                        }
                        mantenimientosMap.get(mant.id_cabana)!.push(mant as MantenimientoInfo)
                    })
                }
                setMantenimientosPorCabana(mantenimientosMap)
            }
            
            // Cargar información de inventario por cabaña
            if (idsCabanas.length > 0) {
                const { data: inventarioData } = await supabase
                    .from('inventario_cabana')
                    .select('id_cabana, cantidad_esperada, cantidad_actual')
                    .in('id_cabana', idsCabanas)
                
                const inventarioMap = new Map<number, InventarioInfo>()
                if (inventarioData) {
                    const inventarioPorCabana = new Map<number, { total: number, faltantes: number }>()
                    inventarioData.forEach((inv: any) => {
                        if (!inventarioPorCabana.has(inv.id_cabana)) {
                            inventarioPorCabana.set(inv.id_cabana, { total: 0, faltantes: 0 })
                        }
                        const info = inventarioPorCabana.get(inv.id_cabana)!
                        info.total++
                        if (inv.cantidad_actual < inv.cantidad_esperada) {
                            info.faltantes++
                        }
                    })
                    
                    inventarioPorCabana.forEach((info, idCabana) => {
                        inventarioMap.set(idCabana, {
                            totalItems: info.total,
                            itemsFaltantes: info.faltantes
                        })
                    })
                }
                setInventarioPorCabana(inventarioMap)
            }
            
        } catch (error) {
            console.error('Error al cargar datos:', error)
            setError('Error al cargar los datos. Por favor, recarga la página.')
        } finally {
            setLoading(false)
        }
    }

    const handleVerDetalles = (cabana: Cabana) => {
        setCabanaSeleccionada(cabana)
        setMostrarModal(true)
    }

    const handleCambiarEstado = async (idCabana: number, nuevoEstado: string) => {
        try {
            setCambiandoEstado(true)
            setError(null)
            setSuccessMessage(null)
            
            const { error: updateError } = await (supabase
                .from('cabana') as any)
                .update({
                    estado: nuevoEstado,
                    updated_at: new Date().toISOString()
                })
                .eq('id_cabana', idCabana)
            
            if (updateError) {
                throw updateError
            }
            
            setSuccessMessage(`Estado cambiado a ${nuevoEstado.replace('_', ' ')}`)
            setTimeout(() => {
                setSuccessMessage(null)
                loadData()
            }, 1500)
            
        } catch (error: any) {
            console.error('Error al cambiar estado:', error)
            setError(error.message || 'Error al cambiar el estado')
            setTimeout(() => setError(null), 3000)
        } finally {
            setCambiandoEstado(false)
        }
    }

    const handleLogout = async () => {
        await supabase.auth.signOut()
        router.push('/login')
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

    const navItems = [
        { name: 'Dashboard', icon: LayoutDashboard, href: '/encargado/dashboard', active: false },
        { name: 'Inventario', icon: Package, href: '/encargado/inventario', active: false },
        { name: 'Mantenimiento', icon: Wrench, href: '/encargado/mantenimiento', active: false },
        { name: 'Cabañas', icon: Home, href: '/encargado/cabanas', active: true }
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
                                    Gestión de Cabañas
                                </h1>
                                <p style={{
                                    fontSize: '0.9rem',
                                    color: '#64748b',
                                    margin: '4px 0 0 0'
                                }}>
                                    Visualiza y gestiona el estado de las cabañas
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
                        {/* Mensajes */}
                        {error && (
                            <div style={{
                                background: '#fee2e2',
                                color: '#dc2626',
                                padding: '12px 16px',
                                borderRadius: '8px',
                                marginBottom: '16px',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px'
                            }}>
                                <AlertTriangle size={20} />
                                <span>{error}</span>
                            </div>
                        )}
                        
                        {successMessage && (
                            <div style={{
                                background: '#d1fae5',
                                color: '#065f46',
                                padding: '12px 16px',
                                borderRadius: '8px',
                                marginBottom: '16px',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px'
                            }}>
                                <CheckCircle size={20} />
                                <span>{successMessage}</span>
                            </div>
                        )}

                        {/* Filtros */}
                        <div style={{
                            background: 'rgba(255, 255, 255, 0.95)',
                            borderRadius: '16px',
                            padding: '24px',
                            marginBottom: '24px',
                            boxShadow: '0 2px 10px rgba(0, 0, 0, 0.05)'
                        }}>
                            <div style={{
                                display: 'grid',
                                gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
                                gap: '16px'
                            }}>
                                <div>
                                    <label style={{
                                        display: 'block',
                                        fontSize: '0.85rem',
                                        fontWeight: 600,
                                        color: '#64748b',
                                        marginBottom: '8px'
                                    }}>
                                        Estado
                                    </label>
                                    <select
                                        value={filtroEstado}
                                        onChange={(e) => setFiltroEstado(e.target.value)}
                                        style={{
                                            width: '100%',
                                            padding: '10px 12px',
                                            border: '1px solid #e2e8f0',
                                            borderRadius: '8px',
                                            fontSize: '0.9rem',
                                            background: 'white',
                                            cursor: 'pointer'
                                        }}
                                    >
                                        <option value="Todos">Todos los estados</option>
                                        <option value="Disponible">Disponible</option>
                                        <option value="Mantenimiento">Mantenimiento</option>
                                        <option value="Fuera_Servicio">Fuera de Servicio</option>
                                    </select>
                                </div>

                                <div>
                                    <label style={{
                                        display: 'block',
                                        fontSize: '0.85rem',
                                        fontWeight: 600,
                                        color: '#64748b',
                                        marginBottom: '8px'
                                    }}>
                                        Búsqueda
                                    </label>
                                    <div style={{ position: 'relative' }}>
                                        <Search size={18} style={{
                                            position: 'absolute',
                                            left: '12px',
                                            top: '50%',
                                            transform: 'translateY(-50%)',
                                            color: '#94a3b8'
                                        }} />
                                        <input
                                            type="text"
                                            placeholder="Buscar por nombre, código..."
                                            value={busqueda}
                                            onChange={(e) => setBusqueda(e.target.value)}
                                            style={{
                                                width: '100%',
                                                padding: '10px 12px 10px 40px',
                                                border: '1px solid #e2e8f0',
                                                borderRadius: '8px',
                                                fontSize: '0.9rem',
                                                background: 'white'
                                            }}
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Grid de Cabañas */}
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
                                <p style={{ marginTop: '16px', color: '#64748b' }}>Cargando cabañas...</p>
                            </div>
                        ) : (
                            <div style={{
                                display: 'grid',
                                gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))',
                                gap: '24px'
                            }}>
                                {cabanas.length === 0 ? (
                                    <div style={{
                                        gridColumn: '1 / -1',
                                        background: 'rgba(255, 255, 255, 0.95)',
                                        borderRadius: '16px',
                                        padding: '48px',
                                        textAlign: 'center',
                                        color: '#94a3b8'
                                    }}>
                                        <Home size={48} style={{ marginBottom: '16px', opacity: 0.5 }} />
                                        <p style={{ margin: 0, fontSize: '1.1rem' }}>No se encontraron cabañas</p>
                                        <p style={{ margin: '8px 0 0 0', fontSize: '0.9rem' }}>Intenta ajustar los filtros</p>
                                    </div>
                                ) : (
                                    cabanas.map((cabana, index) => {
                                        const mantenimientos = mantenimientosPorCabana.get(cabana.id_cabana) || []
                                        const inventario = inventarioPorCabana.get(cabana.id_cabana) || { totalItems: 0, itemsFaltantes: 0 }
                                        const mantenimientosCriticos = mantenimientos.filter(m => m.nivel_urgencia === 'Critica').length
                                        
                                        return (
                                            <div
                                                key={cabana.id_cabana || `cabana-${index}`}
                                                style={{
                                                    background: 'rgba(255, 255, 255, 0.95)',
                                                    borderRadius: '16px',
                                                    padding: '24px',
                                                    boxShadow: '0 2px 10px rgba(0, 0, 0, 0.05)',
                                                    border: mantenimientosCriticos > 0 ? '2px solid #dc2626' : '1px solid #e2e8f0',
                                                    transition: 'all 0.2s ease'
                                                }}
                                                onMouseEnter={(e) => {
                                                    e.currentTarget.style.boxShadow = '0 4px 20px rgba(0, 0, 0, 0.1)'
                                                }}
                                                onMouseLeave={(e) => {
                                                    e.currentTarget.style.boxShadow = '0 2px 10px rgba(0, 0, 0, 0.05)'
                                                }}
                                            >
                                                <div style={{
                                                    display: 'flex',
                                                    alignItems: 'flex-start',
                                                    justifyContent: 'space-between',
                                                    marginBottom: '16px'
                                                }}>
                                                    <div style={{ flex: 1 }}>
                                                        <h3 style={{
                                                            fontSize: '1.25rem',
                                                            fontWeight: 700,
                                                            color: '#1e293b',
                                                            margin: '0 0 4px 0'
                                                        }}>
                                                            {cabana.nombre}
                                                        </h3>
                                                        <p style={{
                                                            fontSize: '0.85rem',
                                                            color: '#64748b',
                                                            margin: 0,
                                                            fontFamily: 'monospace'
                                                        }}>
                                                            {cabana.codigo_cabana}
                                                        </p>
                                                    </div>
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

                                                <div style={{
                                                    display: 'grid',
                                                    gridTemplateColumns: 'repeat(3, 1fr)',
                                                    gap: '12px',
                                                    marginBottom: '16px',
                                                    padding: '12px',
                                                    background: '#f8fafc',
                                                    borderRadius: '8px'
                                                }}>
                                                    <div style={{ textAlign: 'center' }}>
                                                        <Users size={20} color="#64748b" style={{ marginBottom: '4px' }} />
                                                        <p style={{
                                                            fontSize: '0.75rem',
                                                            color: '#64748b',
                                                            margin: '4px 0 0 0'
                                                        }}>
                                                            {cabana.capacidad_personas} pers.
                                                        </p>
                                                    </div>
                                                    <div style={{ textAlign: 'center' }}>
                                                        <Bed size={20} color="#64748b" style={{ marginBottom: '4px' }} />
                                                        <p style={{
                                                            fontSize: '0.75rem',
                                                            color: '#64748b',
                                                            margin: '4px 0 0 0'
                                                        }}>
                                                            {cabana.numero_dormitorios} dorm.
                                                        </p>
                                                    </div>
                                                    <div style={{ textAlign: 'center' }}>
                                                        <Bath size={20} color="#64748b" style={{ marginBottom: '4px' }} />
                                                        <p style={{
                                                            fontSize: '0.75rem',
                                                            color: '#64748b',
                                                            margin: '4px 0 0 0'
                                                        }}>
                                                            {cabana.numero_banos} baños
                                                        </p>
                                                    </div>
                                                </div>

                                                {/* Alertas */}
                                                {(mantenimientos.length > 0 || inventario.itemsFaltantes > 0) && (
                                                    <div style={{
                                                        marginBottom: '16px',
                                                        padding: '12px',
                                                        background: '#fef3c7',
                                                        borderRadius: '8px',
                                                        border: '1px solid #fde68a'
                                                    }}>
                                                        {mantenimientosCriticos > 0 && (
                                                            <div style={{
                                                                display: 'flex',
                                                                alignItems: 'center',
                                                                gap: '8px',
                                                                marginBottom: mantenimientos.length > mantenimientosCriticos || inventario.itemsFaltantes > 0 ? '8px' : '0',
                                                                color: '#dc2626',
                                                                fontSize: '0.85rem',
                                                                fontWeight: 600
                                                            }}>
                                                                <AlertTriangle size={16} />
                                                                <span>{mantenimientosCriticos} mantenimiento(s) crítico(s)</span>
                                                            </div>
                                                        )}
                                                        {mantenimientos.length > mantenimientosCriticos && (
                                                            <div style={{
                                                                display: 'flex',
                                                                alignItems: 'center',
                                                                gap: '8px',
                                                                marginBottom: inventario.itemsFaltantes > 0 ? '8px' : '0',
                                                                color: '#f59e0b',
                                                                fontSize: '0.85rem'
                                                            }}>
                                                                <Wrench size={16} />
                                                                <span>{mantenimientos.length - mantenimientosCriticos} mantenimiento(s) pendiente(s)</span>
                                                            </div>
                                                        )}
                                                        {inventario.itemsFaltantes > 0 && (
                                                            <div style={{
                                                                display: 'flex',
                                                                alignItems: 'center',
                                                                gap: '8px',
                                                                color: '#3b82f6',
                                                                fontSize: '0.85rem'
                                                            }}>
                                                                <Package size={16} />
                                                                <span>{inventario.itemsFaltantes} ítem(s) faltante(s)</span>
                                                            </div>
                                                        )}
                                                    </div>
                                                )}

                                                {/* Acciones */}
                                                <div style={{
                                                    display: 'flex',
                                                    gap: '8px'
                                                }}>
                                                    <button
                                                        onClick={() => handleVerDetalles(cabana)}
                                                        style={{
                                                            flex: 1,
                                                            padding: '10px 16px',
                                                            background: 'rgba(59, 130, 246, 0.1)',
                                                            color: '#3b82f6',
                                                            border: 'none',
                                                            borderRadius: '8px',
                                                            cursor: 'pointer',
                                                            fontSize: '0.9rem',
                                                            fontWeight: 500,
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            justifyContent: 'center',
                                                            gap: '6px'
                                                        }}
                                                    >
                                                        <Eye size={16} />
                                                        <span>Ver Detalles</span>
                                                    </button>
                                                    <select
                                                        value={cabana.estado}
                                                        onChange={(e) => handleCambiarEstado(cabana.id_cabana, e.target.value)}
                                                        disabled={cambiandoEstado}
                                                        style={{
                                                            padding: '10px 12px',
                                                            border: '1px solid #e2e8f0',
                                                            borderRadius: '8px',
                                                            fontSize: '0.85rem',
                                                            background: cambiandoEstado ? '#f1f5f9' : 'white',
                                                            cursor: cambiandoEstado ? 'not-allowed' : 'pointer',
                                                            color: '#1e293b',
                                                            fontWeight: 500
                                                        }}
                                                    >
                                                        <option value="Disponible">Disponible</option>
                                                        <option value="Mantenimiento">Mantenimiento</option>
                                                        <option value="Fuera_Servicio">Fuera de Servicio</option>
                                                    </select>
                                                </div>
                                            </div>
                                        )
                                    })
                                )}
                            </div>
                        )}
                    </div>
                </main>
            </div>

            {/* Modal de Detalles */}
            {mostrarModal && cabanaSeleccionada && (
                <div style={{
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    background: 'rgba(0, 0, 0, 0.5)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    zIndex: 1000,
                    padding: '20px'
                }}
                onClick={() => {
                    setMostrarModal(false)
                    setCabanaSeleccionada(null)
                }}
                >
                    <div style={{
                        background: 'white',
                        borderRadius: '16px',
                        padding: '32px',
                        maxWidth: '700px',
                        width: '100%',
                        maxHeight: '90vh',
                        overflowY: 'auto',
                        boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3)'
                    }}
                    onClick={(e) => e.stopPropagation()}
                    >
                        <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            marginBottom: '24px'
                        }}>
                            <div>
                                <h2 style={{
                                    fontSize: '1.5rem',
                                    fontWeight: 700,
                                    color: '#1e293b',
                                    margin: '0 0 4px 0'
                                }}>
                                    {cabanaSeleccionada.nombre}
                                </h2>
                                <p style={{
                                    fontSize: '0.9rem',
                                    color: '#64748b',
                                    margin: 0,
                                    fontFamily: 'monospace'
                                }}>
                                    {cabanaSeleccionada.codigo_cabana}
                                </p>
                            </div>
                            <button
                                onClick={() => {
                                    setMostrarModal(false)
                                    setCabanaSeleccionada(null)
                                }}
                                style={{
                                    background: 'transparent',
                                    border: 'none',
                                    cursor: 'pointer',
                                    padding: '8px',
                                    borderRadius: '8px',
                                    color: '#64748b',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center'
                                }}
                            >
                                <X size={24} />
                            </button>
                        </div>

                        <div style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(2, 1fr)',
                            gap: '16px',
                            marginBottom: '24px'
                        }}>
                            <div>
                                <p style={{
                                    fontSize: '0.85rem',
                                    color: '#64748b',
                                    margin: '0 0 4px 0'
                                }}>
                                    Estado
                                </p>
                                <span style={{
                                    display: 'inline-block',
                                    padding: '4px 12px',
                                    borderRadius: '6px',
                                    fontSize: '0.9rem',
                                    fontWeight: 500,
                                    ...getEstadoColor(cabanaSeleccionada.estado)
                                }}>
                                    {cabanaSeleccionada.estado.replace('_', ' ')}
                                </span>
                            </div>

                            <div>
                                <p style={{
                                    fontSize: '0.85rem',
                                    color: '#64748b',
                                    margin: '0 0 4px 0'
                                }}>
                                    Capacidad
                                </p>
                                <p style={{
                                    fontSize: '1rem',
                                    fontWeight: 600,
                                    color: '#1e293b',
                                    margin: 0
                                }}>
                                    {cabanaSeleccionada.capacidad_personas} personas
                                </p>
                            </div>

                            <div>
                                <p style={{
                                    fontSize: '0.85rem',
                                    color: '#64748b',
                                    margin: '0 0 4px 0'
                                }}>
                                    Dormitorios
                                </p>
                                <p style={{
                                    fontSize: '1rem',
                                    fontWeight: 600,
                                    color: '#1e293b',
                                    margin: 0
                                }}>
                                    {cabanaSeleccionada.numero_dormitorios}
                                </p>
                            </div>

                            <div>
                                <p style={{
                                    fontSize: '0.85rem',
                                    color: '#64748b',
                                    margin: '0 0 4px 0'
                                }}>
                                    Baños
                                </p>
                                <p style={{
                                    fontSize: '1rem',
                                    fontWeight: 600,
                                    color: '#1e293b',
                                    margin: 0
                                }}>
                                    {cabanaSeleccionada.numero_banos}
                                </p>
                            </div>
                        </div>

                        <div style={{ marginBottom: '24px' }}>
                            <p style={{
                                fontSize: '0.85rem',
                                color: '#64748b',
                                margin: '0 0 8px 0',
                                fontWeight: 600
                            }}>
                                Tarifas por Temporada
                            </p>
                            <div style={{
                                display: 'grid',
                                gridTemplateColumns: 'repeat(3, 1fr)',
                                gap: '12px',
                                padding: '12px',
                                background: '#f8fafc',
                                borderRadius: '8px'
                            }}>
                                <div>
                                    <p style={{
                                        fontSize: '0.75rem',
                                        color: '#64748b',
                                        margin: '0 0 4px 0'
                                    }}>
                                        Temporada Baja
                                    </p>
                                    <p style={{
                                        fontSize: '1rem',
                                        fontWeight: 700,
                                        color: '#1e293b',
                                        margin: 0
                                    }}>
                                        {formatCurrency(cabanaSeleccionada.tarifa_base_temporada_baja)}
                                    </p>
                                </div>
                                <div>
                                    <p style={{
                                        fontSize: '0.75rem',
                                        color: '#64748b',
                                        margin: '0 0 4px 0'
                                    }}>
                                        Temporada Media
                                    </p>
                                    <p style={{
                                        fontSize: '1rem',
                                        fontWeight: 700,
                                        color: '#1e293b',
                                        margin: 0
                                    }}>
                                        {formatCurrency(cabanaSeleccionada.tarifa_base_temporada_media)}
                                    </p>
                                </div>
                                <div>
                                    <p style={{
                                        fontSize: '0.75rem',
                                        color: '#64748b',
                                        margin: '0 0 4px 0'
                                    }}>
                                        Temporada Alta
                                    </p>
                                    <p style={{
                                        fontSize: '1rem',
                                        fontWeight: 700,
                                        color: '#1e293b',
                                        margin: 0
                                    }}>
                                        {formatCurrency(cabanaSeleccionada.tarifa_base_temporada_alta)}
                                    </p>
                                </div>
                            </div>
                        </div>

                        {cabanaSeleccionada.descripcion && (
                            <div style={{ marginBottom: '24px' }}>
                                <p style={{
                                    fontSize: '0.85rem',
                                    color: '#64748b',
                                    margin: '0 0 8px 0',
                                    fontWeight: 600
                                }}>
                                    Descripción
                                </p>
                                <p style={{
                                    fontSize: '0.95rem',
                                    color: '#1e293b',
                                    margin: 0,
                                    lineHeight: '1.6',
                                    whiteSpace: 'pre-wrap'
                                }}>
                                    {cabanaSeleccionada.descripcion}
                                </p>
                            </div>
                        )}

                        {cabanaSeleccionada.servicios && cabanaSeleccionada.servicios.length > 0 && (
                            <div style={{ marginBottom: '24px' }}>
                                <p style={{
                                    fontSize: '0.85rem',
                                    color: '#64748b',
                                    margin: '0 0 8px 0',
                                    fontWeight: 600
                                }}>
                                    Servicios
                                </p>
                                <div style={{
                                    display: 'flex',
                                    flexWrap: 'wrap',
                                    gap: '8px'
                                }}>
                                    {cabanaSeleccionada.servicios.map((servicio, idx) => (
                                        <span
                                            key={idx}
                                            style={{
                                                padding: '6px 12px',
                                                background: '#e0e7ff',
                                                color: '#4338ca',
                                                borderRadius: '6px',
                                                fontSize: '0.85rem',
                                                fontWeight: 500
                                            }}
                                        >
                                            {servicio}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Mantenimientos Pendientes */}
                        {(() => {
                            const mantenimientos = mantenimientosPorCabana.get(cabanaSeleccionada.id_cabana) || []
                            if (mantenimientos.length > 0) {
                                return (
                                    <div style={{ marginBottom: '24px' }}>
                                        <p style={{
                                            fontSize: '0.85rem',
                                            color: '#64748b',
                                            margin: '0 0 12px 0',
                                            fontWeight: 600
                                        }}>
                                            Mantenimientos Pendientes
                                        </p>
                                        <div style={{
                                            display: 'flex',
                                            flexDirection: 'column',
                                            gap: '8px'
                                        }}>
                                            {mantenimientos.map((mant, idx) => (
                                                <div
                                                    key={mant.id_mantenimiento || idx}
                                                    style={{
                                                        padding: '12px',
                                                        background: '#f8fafc',
                                                        borderRadius: '8px',
                                                        border: '1px solid #e2e8f0'
                                                    }}
                                                >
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
                                                            {mant.tipo_mantenimiento} - {mant.estado.replace('_', ' ')}
                                                        </span>
                                                    </div>
                                                    {mant.descripcion_problema && (
                                                        <p style={{
                                                            fontSize: '0.85rem',
                                                            color: '#1e293b',
                                                            margin: '4px 0 0 0'
                                                        }}>
                                                            {mant.descripcion_problema}
                                                        </p>
                                                    )}
                                                    <p style={{
                                                        fontSize: '0.75rem',
                                                        color: '#94a3b8',
                                                        margin: '4px 0 0 0'
                                                    }}>
                                                        {formatDate(mant.fecha_programada)}
                                                    </p>
                                                </div>
                                            ))}
                                        </div>
                                        <Link
                                            href="/encargado/mantenimiento"
                                            style={{
                                                display: 'inline-block',
                                                marginTop: '8px',
                                                fontSize: '0.85rem',
                                                color: '#3b82f6',
                                                textDecoration: 'none',
                                                fontWeight: 500
                                            }}
                                        >
                                            Ver todos los mantenimientos →
                                        </Link>
                                    </div>
                                )
                            }
                            return null
                        })()}

                        {/* Información de Inventario */}
                        {(() => {
                            const inventario = inventarioPorCabana.get(cabanaSeleccionada.id_cabana)
                            if (inventario && inventario.totalItems > 0) {
                                return (
                                    <div>
                                        <p style={{
                                            fontSize: '0.85rem',
                                            color: '#64748b',
                                            margin: '0 0 8px 0',
                                            fontWeight: 600
                                        }}>
                                            Inventario
                                        </p>
                                        <div style={{
                                            padding: '12px',
                                            background: inventario.itemsFaltantes > 0 ? '#fef3c7' : '#f8fafc',
                                            borderRadius: '8px',
                                            border: inventario.itemsFaltantes > 0 ? '1px solid #fde68a' : '1px solid #e2e8f0'
                                        }}>
                                            <p style={{
                                                fontSize: '0.9rem',
                                                color: '#1e293b',
                                                margin: '0 0 4px 0'
                                            }}>
                                                Total de ítems: {inventario.totalItems}
                                            </p>
                                            {inventario.itemsFaltantes > 0 && (
                                                <p style={{
                                                    fontSize: '0.9rem',
                                                    color: '#dc2626',
                                                    margin: 0,
                                                    fontWeight: 600
                                                }}>
                                                    ⚠️ {inventario.itemsFaltantes} ítem(s) faltante(s)
                                                </p>
                                            )}
                                        </div>
                                        <Link
                                            href="/encargado/inventario"
                                            style={{
                                                display: 'inline-block',
                                                marginTop: '8px',
                                                fontSize: '0.85rem',
                                                color: '#3b82f6',
                                                textDecoration: 'none',
                                                fontWeight: 500
                                            }}
                                        >
                                            Ver inventario completo →
                                        </Link>
                                    </div>
                                )
                            }
                            return null
                        })()}
                    </div>
                </div>
            )}

            <style jsx>{`
                @keyframes spin {
                    to { transform: rotate(360deg); }
                }
            `}</style>
        </div>
    )
}

