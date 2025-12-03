'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { createClient } from '@/lib/supabase/client'
import { formatCurrency, formatDate } from '@/lib/utils'
import {
    LayoutDashboard,
    Calendar,
    Home,
    Users,
    Settings,
    LogOut,
    Menu,
    X,
    Search,
    Edit,
    Eye,
    CheckCircle,
    XCircle,
    Plus,
    Save,
    AlertCircle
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

export default function AdminCabanasPage() {
    const router = useRouter()
    const supabase = createClient()
    
    const [sidebarOpen, setSidebarOpen] = useState(true)
    const [userEmail, setUserEmail] = useState<string>('')
    const [loading, setLoading] = useState(true)
    const [cabanas, setCabanas] = useState<Cabana[]>([])
    
    // Filtros
    const [filtroEstado, setFiltroEstado] = useState<string>('Todos')
    const [busqueda, setBusqueda] = useState('')
    
    // Modal y edición
    const [cabanaSeleccionada, setCabanaSeleccionada] = useState<Cabana | null>(null)
    const [mostrarModal, setMostrarModal] = useState(false)
    const [modoEdicion, setModoEdicion] = useState(false)
    const [formData, setFormData] = useState<Partial<Cabana>>({})
    const [guardando, setGuardando] = useState(false)
    const [error, setError] = useState<string | null>(null)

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
        
        // Verificar que el usuario tenga rol de Administrador
        const { data: usuarioData, error: usuarioError } = await supabase
            .from('usuario')
            .select('rol, estado')
            .eq('auth_user_id', user.id)
            .single()
        
        if (usuarioError || !usuarioData || (usuarioData as any).rol !== 'Administrador' || (usuarioData as any).estado !== 'Activo') {
            alert('No tienes permisos de administrador.')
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
            
            if (cabanasError) throw cabanasError
            
            // Aplicar búsqueda en memoria
            let cabanasFiltradas = cabanasData || []
            
            if (busqueda) {
                const busquedaLower = busqueda.toLowerCase()
                cabanasFiltradas = cabanasFiltradas.filter((c: any) => 
                    c.nombre.toLowerCase().includes(busquedaLower) ||
                    c.codigo_cabana.toLowerCase().includes(busquedaLower) ||
                    (c.descripcion && c.descripcion.toLowerCase().includes(busquedaLower))
                )
            }
            
            setCabanas(cabanasFiltradas as Cabana[])
            
        } catch (error) {
            console.error('Error al cargar datos:', error)
        } finally {
            setLoading(false)
        }
    }

    const handleAbrirModal = (cabana: Cabana, editar: boolean = false) => {
        setCabanaSeleccionada(cabana)
        setModoEdicion(editar)
        if (editar) {
            setFormData({
                nombre: cabana.nombre,
                descripcion: cabana.descripcion,
                capacidad_personas: cabana.capacidad_personas,
                numero_dormitorios: cabana.numero_dormitorios,
                numero_banos: cabana.numero_banos,
                tarifa_base_temporada_baja: cabana.tarifa_base_temporada_baja,
                tarifa_base_temporada_media: cabana.tarifa_base_temporada_media,
                tarifa_base_temporada_alta: cabana.tarifa_base_temporada_alta,
                servicios: cabana.servicios,
                estado: cabana.estado
            })
        }
        setMostrarModal(true)
        setError(null)
    }

    const handleCerrarModal = () => {
        setMostrarModal(false)
        setCabanaSeleccionada(null)
        setModoEdicion(false)
        setFormData({})
        setError(null)
    }

    const handleGuardar = async () => {
        if (!cabanaSeleccionada) return

        try {
            setGuardando(true)
            setError(null)

            // Validaciones
            if (!formData.nombre || formData.nombre.trim() === '') {
                setError('El nombre es requerido')
                return
            }

            if (!formData.capacidad_personas || formData.capacidad_personas < 1 || formData.capacidad_personas > 12) {
                setError('La capacidad debe estar entre 1 y 12 personas')
                return
            }

            if (!formData.numero_dormitorios || formData.numero_dormitorios < 1 || formData.numero_dormitorios > 4) {
                setError('El número de dormitorios debe estar entre 1 y 4')
                return
            }

            if (!formData.numero_banos || formData.numero_banos < 1 || formData.numero_banos > 3) {
                setError('El número de baños debe estar entre 1 y 3')
                return
            }

            if (!formData.tarifa_base_temporada_baja || formData.tarifa_base_temporada_baja <= 0) {
                setError('La tarifa de temporada baja debe ser mayor a 0')
                return
            }

            if (!formData.tarifa_base_temporada_media || formData.tarifa_base_temporada_media <= 0) {
                setError('La tarifa de temporada media debe ser mayor a 0')
                return
            }

            if (!formData.tarifa_base_temporada_alta || formData.tarifa_base_temporada_alta <= 0) {
                setError('La tarifa de temporada alta debe ser mayor a 0')
                return
            }

            if (formData.tarifa_base_temporada_alta < formData.tarifa_base_temporada_media) {
                setError('La tarifa de temporada alta debe ser mayor o igual a la de temporada media')
                return
            }

            if (formData.tarifa_base_temporada_media < formData.tarifa_base_temporada_baja) {
                setError('La tarifa de temporada media debe ser mayor o igual a la de temporada baja')
                return
            }

            const updateData: any = {
                ...formData,
                updated_at: new Date().toISOString()
            }

            const { error: updateError } = await (supabase
                .from('cabana') as any)
                .update(updateData)
                .eq('id_cabana', cabanaSeleccionada.id_cabana)

            if (updateError) throw updateError

            // Recargar datos
            await loadData()
            handleCerrarModal()
        } catch (err: any) {
            console.error('Error al guardar:', err)
            setError(err.message || 'Error al guardar los cambios')
        } finally {
            setGuardando(false)
        }
    }

    const handleCambiarEstado = async (idCabana: number, nuevoEstado: string) => {
        try {
            const { error } = await (supabase
                .from('cabana') as any)
                .update({
                    estado: nuevoEstado,
                    updated_at: new Date().toISOString()
                })
                .eq('id_cabana', idCabana)

            if (error) throw error

            await loadData()
        } catch (error) {
            console.error('Error al cambiar estado:', error)
            alert('Error al cambiar el estado de la cabaña')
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

    const getImagenCabana = (nombre: string): string => {
        const nombreLower = nombre.toLowerCase()
        if (nombreLower.includes('roble')) return '/cabanas/EL_ROBLE.jpg'
        if (nombreLower.includes('coihue')) return '/cabanas/LOS_COIHUES.jpg'
        if (nombreLower.includes('pinar')) return '/cabanas/ALTO_PINAR.jpg'
        return '/cabanas/EL_ROBLE.jpg' // Default
    }

    const handleLogout = async () => {
        await supabase.auth.signOut()
        router.push('/login')
    }

    const navItems = [
        { name: 'Dashboard', icon: LayoutDashboard, href: '/admin/dashboard', active: false },
        { name: 'Reservas', icon: Calendar, href: '/admin/reservas', active: false },
        { name: 'Cabañas', icon: Home, href: '/admin/cabanas', active: true },
        { name: 'Usuarios', icon: Users, href: '/admin/usuarios', active: false },
        { name: 'Configuración', icon: Settings, href: '/admin/configuracion', active: false }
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
                background: 'radial-gradient(circle, rgba(148, 163, 184, 0.15) 0%, transparent 70%)',
                borderRadius: '50%',
                filter: 'blur(80px)',
                top: '-100px',
                left: '-100px',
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
                                    Administra todas las cabañas del sistema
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
                        {/* Filtros y Búsqueda */}
                        <div style={{
                            background: 'rgba(255, 255, 255, 0.95)',
                            borderRadius: '16px',
                            padding: '24px',
                            marginBottom: '24px',
                            boxShadow: '0 2px 10px rgba(0, 0, 0, 0.05)'
                        }}>
                            <div style={{
                                display: 'grid',
                                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                                gap: '16px',
                                marginBottom: '16px'
                            }}>
                                {/* Búsqueda */}
                                <div style={{ position: 'relative' }}>
                                    <Search size={20} style={{
                                        position: 'absolute',
                                        left: '12px',
                                        top: '50%',
                                        transform: 'translateY(-50%)',
                                        color: '#94a3b8'
                                    }} />
                                    <input
                                        type="text"
                                        placeholder="Buscar por nombre o código..."
                                        value={busqueda}
                                        onChange={(e) => setBusqueda(e.target.value)}
                                        style={{
                                            width: '100%',
                                            padding: '10px 12px 10px 40px',
                                            border: '1px solid #e2e8f0',
                                            borderRadius: '8px',
                                            fontSize: '0.9rem',
                                            outline: 'none',
                                            transition: 'all 0.2s ease'
                                        }}
                                        onFocus={(e) => {
                                            e.currentTarget.style.borderColor = '#22c55e'
                                        }}
                                        onBlur={(e) => {
                                            e.currentTarget.style.borderColor = '#e2e8f0'
                                        }}
                                    />
                                </div>

                                {/* Filtro Estado */}
                                <select
                                    value={filtroEstado}
                                    onChange={(e) => setFiltroEstado(e.target.value)}
                                    style={{
                                        width: '100%',
                                        padding: '10px 12px',
                                        border: '1px solid #e2e8f0',
                                        borderRadius: '8px',
                                        fontSize: '0.9rem',
                                        outline: 'none',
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

                            <p style={{
                                fontSize: '0.9rem',
                                color: '#64748b',
                                margin: 0
                            }}>
                                {cabanas.length} cabaña{cabanas.length !== 1 ? 's' : ''} encontrada{cabanas.length !== 1 ? 's' : ''}
                            </p>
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
                                        No se encontraron cabañas
                                    </div>
                                ) : (
                                    cabanas.map((cabana) => (
                                        <div
                                            key={cabana.id_cabana}
                                            style={{
                                                background: 'rgba(255, 255, 255, 0.95)',
                                                borderRadius: '16px',
                                                overflow: 'hidden',
                                                boxShadow: '0 2px 10px rgba(0, 0, 0, 0.05)',
                                                transition: 'all 0.3s ease'
                                            }}
                                            onMouseEnter={(e) => {
                                                e.currentTarget.style.boxShadow = '0 8px 20px rgba(0, 0, 0, 0.1)'
                                                e.currentTarget.style.transform = 'translateY(-4px)'
                                            }}
                                            onMouseLeave={(e) => {
                                                e.currentTarget.style.boxShadow = '0 2px 10px rgba(0, 0, 0, 0.05)'
                                                e.currentTarget.style.transform = 'translateY(0)'
                                            }}
                                        >
                                            {/* Imagen */}
                                            <div style={{
                                                position: 'relative',
                                                width: '100%',
                                                height: '200px',
                                                background: '#e2e8f0',
                                                overflow: 'hidden'
                                            }}>
                                                <Image
                                                    src={getImagenCabana(cabana.nombre)}
                                                    alt={cabana.nombre}
                                                    fill
                                                    style={{ objectFit: 'cover' }}
                                                />
                                                <div style={{
                                                    position: 'absolute',
                                                    top: '12px',
                                                    right: '12px'
                                                }}>
                                                    <span style={{
                                                        display: 'inline-block',
                                                        padding: '6px 12px',
                                                        borderRadius: '6px',
                                                        fontSize: '0.85rem',
                                                        fontWeight: 500,
                                                        ...getEstadoColor(cabana.estado)
                                                    }}>
                                                        {cabana.estado.replace('_', ' ')}
                                                    </span>
                                                </div>
                                            </div>

                                            {/* Contenido */}
                                            <div style={{ padding: '24px' }}>
                                                <div style={{
                                                    display: 'flex',
                                                    justifyContent: 'space-between',
                                                    alignItems: 'flex-start',
                                                    marginBottom: '12px'
                                                }}>
                                                    <div>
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
                                                </div>

                                                {cabana.descripcion && (
                                                    <p style={{
                                                        fontSize: '0.9rem',
                                                        color: '#64748b',
                                                        margin: '0 0 16px 0',
                                                        lineHeight: '1.6'
                                                    }}>
                                                        {cabana.descripcion}
                                                    </p>
                                                )}

                                                {/* Características */}
                                                <div style={{
                                                    display: 'flex',
                                                    gap: '16px',
                                                    marginBottom: '16px',
                                                    paddingBottom: '16px',
                                                    borderBottom: '1px solid #f1f5f9'
                                                }}>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                        <Users size={16} color="#64748b" />
                                                        <span style={{ fontSize: '0.85rem', color: '#64748b' }}>
                                                            {cabana.capacidad_personas} pers.
                                                        </span>
                                                    </div>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                        <Home size={16} color="#64748b" />
                                                        <span style={{ fontSize: '0.85rem', color: '#64748b' }}>
                                                            {cabana.numero_dormitorios} dorm.
                                                        </span>
                                                    </div>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                        <span style={{ fontSize: '0.85rem', color: '#64748b' }}>
                                                            {cabana.numero_banos} baños
                                                        </span>
                                                    </div>
                                                </div>

                                                {/* Tarifas */}
                                                <div style={{ marginBottom: '16px' }}>
                                                    <p style={{
                                                        fontSize: '0.85rem',
                                                        fontWeight: 600,
                                                        color: '#64748b',
                                                        margin: '0 0 8px 0',
                                                        textTransform: 'uppercase',
                                                        letterSpacing: '0.05em'
                                                    }}>
                                                        Tarifas por Noche
                                                    </p>
                                                    <div style={{
                                                        display: 'flex',
                                                        flexDirection: 'column',
                                                        gap: '4px'
                                                    }}>
                                                        <div style={{
                                                            display: 'flex',
                                                            justifyContent: 'space-between',
                                                            fontSize: '0.9rem'
                                                        }}>
                                                            <span style={{ color: '#64748b' }}>Temporada Baja:</span>
                                                            <span style={{ fontWeight: 600, color: '#1e293b' }}>
                                                                {formatCurrency(cabana.tarifa_base_temporada_baja)}
                                                            </span>
                                                        </div>
                                                        <div style={{
                                                            display: 'flex',
                                                            justifyContent: 'space-between',
                                                            fontSize: '0.9rem'
                                                        }}>
                                                            <span style={{ color: '#64748b' }}>Temporada Media:</span>
                                                            <span style={{ fontWeight: 600, color: '#1e293b' }}>
                                                                {formatCurrency(cabana.tarifa_base_temporada_media)}
                                                            </span>
                                                        </div>
                                                        <div style={{
                                                            display: 'flex',
                                                            justifyContent: 'space-between',
                                                            fontSize: '0.9rem'
                                                        }}>
                                                            <span style={{ color: '#64748b' }}>Temporada Alta:</span>
                                                            <span style={{ fontWeight: 600, color: '#1e293b' }}>
                                                                {formatCurrency(cabana.tarifa_base_temporada_alta)}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Servicios */}
                                                {cabana.servicios && cabana.servicios.length > 0 && (
                                                    <div style={{ marginBottom: '16px' }}>
                                                        <p style={{
                                                            fontSize: '0.85rem',
                                                            fontWeight: 600,
                                                            color: '#64748b',
                                                            margin: '0 0 8px 0',
                                                            textTransform: 'uppercase',
                                                            letterSpacing: '0.05em'
                                                        }}>
                                                            Servicios
                                                        </p>
                                                        <div style={{
                                                            display: 'flex',
                                                            flexWrap: 'wrap',
                                                            gap: '6px'
                                                        }}>
                                                            {cabana.servicios.map((servicio, idx) => (
                                                                <span
                                                                    key={idx}
                                                                    style={{
                                                                        display: 'inline-block',
                                                                        padding: '4px 8px',
                                                                        background: '#f1f5f9',
                                                                        borderRadius: '6px',
                                                                        fontSize: '0.8rem',
                                                                        color: '#64748b'
                                                                    }}
                                                                >
                                                                    {servicio}
                                                                </span>
                                                            ))}
                                                        </div>
                                                    </div>
                                                )}

                                                {/* Acciones */}
                                                <div style={{
                                                    display: 'flex',
                                                    gap: '8px',
                                                    paddingTop: '16px',
                                                    borderTop: '1px solid #f1f5f9'
                                                }}>
                                                    <button
                                                        onClick={() => handleAbrirModal(cabana, false)}
                                                        style={{
                                                            flex: 1,
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            justifyContent: 'center',
                                                            gap: '6px',
                                                            padding: '10px 16px',
                                                            background: 'rgba(59, 130, 246, 0.1)',
                                                            color: '#3b82f6',
                                                            border: 'none',
                                                            borderRadius: '8px',
                                                            cursor: 'pointer',
                                                            fontSize: '0.9rem',
                                                            fontWeight: 500,
                                                            transition: 'all 0.2s ease'
                                                        }}
                                                        onMouseOver={(e) => {
                                                            e.currentTarget.style.background = 'rgba(59, 130, 246, 0.2)'
                                                        }}
                                                        onMouseOut={(e) => {
                                                            e.currentTarget.style.background = 'rgba(59, 130, 246, 0.1)'
                                                        }}
                                                    >
                                                        <Eye size={16} />
                                                        <span>Ver</span>
                                                    </button>
                                                    <button
                                                        onClick={() => handleAbrirModal(cabana, true)}
                                                        style={{
                                                            flex: 1,
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            justifyContent: 'center',
                                                            gap: '6px',
                                                            padding: '10px 16px',
                                                            background: 'rgba(34, 197, 94, 0.1)',
                                                            color: '#22c55e',
                                                            border: 'none',
                                                            borderRadius: '8px',
                                                            cursor: 'pointer',
                                                            fontSize: '0.9rem',
                                                            fontWeight: 500,
                                                            transition: 'all 0.2s ease'
                                                        }}
                                                        onMouseOver={(e) => {
                                                            e.currentTarget.style.background = 'rgba(34, 197, 94, 0.2)'
                                                        }}
                                                        onMouseOut={(e) => {
                                                            e.currentTarget.style.background = 'rgba(34, 197, 94, 0.1)'
                                                        }}
                                                    >
                                                        <Edit size={16} />
                                                        <span>Editar</span>
                                                    </button>
                                                </div>

                                                {/* Cambiar Estado */}
                                                <div style={{
                                                    marginTop: '12px',
                                                    display: 'flex',
                                                    gap: '8px'
                                                }}>
                                                    {cabana.estado !== 'Disponible' && (
                                                        <button
                                                            onClick={() => {
                                                                if (confirm('¿Marcar esta cabaña como Disponible?')) {
                                                                    handleCambiarEstado(cabana.id_cabana, 'Disponible')
                                                                }
                                                            }}
                                                            style={{
                                                                flex: 1,
                                                                display: 'flex',
                                                                alignItems: 'center',
                                                                justifyContent: 'center',
                                                                gap: '6px',
                                                                padding: '8px 12px',
                                                                background: 'rgba(34, 197, 94, 0.1)',
                                                                color: '#22c55e',
                                                                border: 'none',
                                                                borderRadius: '6px',
                                                                cursor: 'pointer',
                                                                fontSize: '0.85rem',
                                                                fontWeight: 500
                                                            }}
                                                        >
                                                            <CheckCircle size={14} />
                                                            <span>Disponible</span>
                                                        </button>
                                                    )}
                                                    {cabana.estado !== 'Mantenimiento' && (
                                                        <button
                                                            onClick={() => {
                                                                if (confirm('¿Marcar esta cabaña como en Mantenimiento?')) {
                                                                    handleCambiarEstado(cabana.id_cabana, 'Mantenimiento')
                                                                }
                                                            }}
                                                            style={{
                                                                flex: 1,
                                                                display: 'flex',
                                                                alignItems: 'center',
                                                                justifyContent: 'center',
                                                                gap: '6px',
                                                                padding: '8px 12px',
                                                                background: 'rgba(251, 191, 36, 0.1)',
                                                                color: '#f59e0b',
                                                                border: 'none',
                                                                borderRadius: '6px',
                                                                cursor: 'pointer',
                                                                fontSize: '0.85rem',
                                                                fontWeight: 500
                                                            }}
                                                        >
                                                            <AlertCircle size={14} />
                                                            <span>Mantenimiento</span>
                                                        </button>
                                                    )}
                                                    {cabana.estado !== 'Fuera_Servicio' && (
                                                        <button
                                                            onClick={() => {
                                                                if (confirm('¿Marcar esta cabaña como Fuera de Servicio?')) {
                                                                    handleCambiarEstado(cabana.id_cabana, 'Fuera_Servicio')
                                                                }
                                                            }}
                                                            style={{
                                                                flex: 1,
                                                                display: 'flex',
                                                                alignItems: 'center',
                                                                justifyContent: 'center',
                                                                gap: '6px',
                                                                padding: '8px 12px',
                                                                background: 'rgba(239, 68, 68, 0.1)',
                                                                color: '#ef4444',
                                                                border: 'none',
                                                                borderRadius: '6px',
                                                                cursor: 'pointer',
                                                                fontSize: '0.85rem',
                                                                fontWeight: 500
                                                            }}
                                                        >
                                                            <XCircle size={14} />
                                                            <span>Fuera Servicio</span>
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        )}
                    </div>
                </main>
            </div>

            {/* Modal de Detalles/Edición */}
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
                onClick={handleCerrarModal}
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
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            marginBottom: '24px'
                        }}>
                            <h2 style={{
                                fontSize: '1.5rem',
                                fontWeight: 700,
                                color: '#1e293b',
                                margin: 0
                            }}>
                                {modoEdicion ? 'Editar Cabaña' : 'Detalles de Cabaña'}
                            </h2>
                            <button
                                onClick={handleCerrarModal}
                                style={{
                                    background: 'transparent',
                                    border: 'none',
                                    cursor: 'pointer',
                                    padding: '8px',
                                    borderRadius: '8px',
                                    color: '#64748b'
                                }}
                            >
                                <X size={24} />
                            </button>
                        </div>

                        {error && (
                            <div style={{
                                background: '#fee2e2',
                                border: '1px solid #fecaca',
                                color: '#991b1b',
                                padding: '12px 16px',
                                borderRadius: '8px',
                                marginBottom: '20px',
                                fontSize: '0.9rem'
                            }}>
                                {error}
                            </div>
                        )}

                        {modoEdicion ? (
                            /* Formulario de Edición */
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                                <div>
                                    <label style={{
                                        display: 'block',
                                        fontSize: '0.85rem',
                                        fontWeight: 600,
                                        color: '#64748b',
                                        marginBottom: '8px',
                                        textTransform: 'uppercase',
                                        letterSpacing: '0.05em'
                                    }}>Nombre *</label>
                                    <input
                                        type="text"
                                        value={formData.nombre || ''}
                                        onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                                        style={{
                                            width: '100%',
                                            padding: '10px 12px',
                                            border: '1px solid #e2e8f0',
                                            borderRadius: '8px',
                                            fontSize: '0.95rem',
                                            outline: 'none'
                                        }}
                                    />
                                </div>

                                <div>
                                    <label style={{
                                        display: 'block',
                                        fontSize: '0.85rem',
                                        fontWeight: 600,
                                        color: '#64748b',
                                        marginBottom: '8px',
                                        textTransform: 'uppercase',
                                        letterSpacing: '0.05em'
                                    }}>Descripción</label>
                                    <textarea
                                        value={formData.descripcion || ''}
                                        onChange={(e) => setFormData({ ...formData, descripcion: e.target.value })}
                                        rows={4}
                                        style={{
                                            width: '100%',
                                            padding: '10px 12px',
                                            border: '1px solid #e2e8f0',
                                            borderRadius: '8px',
                                            fontSize: '0.95rem',
                                            outline: 'none',
                                            resize: 'vertical'
                                        }}
                                    />
                                </div>

                                <div style={{
                                    display: 'grid',
                                    gridTemplateColumns: '1fr 1fr 1fr',
                                    gap: '16px'
                                }}>
                                    <div>
                                        <label style={{
                                            display: 'block',
                                            fontSize: '0.85rem',
                                            fontWeight: 600,
                                            color: '#64748b',
                                            marginBottom: '8px',
                                            textTransform: 'uppercase',
                                            letterSpacing: '0.05em'
                                        }}>Capacidad *</label>
                                        <input
                                            type="number"
                                            min={1}
                                            max={12}
                                            value={formData.capacidad_personas || ''}
                                            onChange={(e) => setFormData({ ...formData, capacidad_personas: parseInt(e.target.value) || 0 })}
                                            style={{
                                                width: '100%',
                                                padding: '10px 12px',
                                                border: '1px solid #e2e8f0',
                                                borderRadius: '8px',
                                                fontSize: '0.95rem',
                                                outline: 'none'
                                            }}
                                        />
                                    </div>
                                    <div>
                                        <label style={{
                                            display: 'block',
                                            fontSize: '0.85rem',
                                            fontWeight: 600,
                                            color: '#64748b',
                                            marginBottom: '8px',
                                            textTransform: 'uppercase',
                                            letterSpacing: '0.05em'
                                        }}>Dormitorios *</label>
                                        <input
                                            type="number"
                                            min={1}
                                            max={4}
                                            value={formData.numero_dormitorios || ''}
                                            onChange={(e) => setFormData({ ...formData, numero_dormitorios: parseInt(e.target.value) || 0 })}
                                            style={{
                                                width: '100%',
                                                padding: '10px 12px',
                                                border: '1px solid #e2e8f0',
                                                borderRadius: '8px',
                                                fontSize: '0.95rem',
                                                outline: 'none'
                                            }}
                                        />
                                    </div>
                                    <div>
                                        <label style={{
                                            display: 'block',
                                            fontSize: '0.85rem',
                                            fontWeight: 600,
                                            color: '#64748b',
                                            marginBottom: '8px',
                                            textTransform: 'uppercase',
                                            letterSpacing: '0.05em'
                                        }}>Baños *</label>
                                        <input
                                            type="number"
                                            min={1}
                                            max={3}
                                            value={formData.numero_banos || ''}
                                            onChange={(e) => setFormData({ ...formData, numero_banos: parseInt(e.target.value) || 0 })}
                                            style={{
                                                width: '100%',
                                                padding: '10px 12px',
                                                border: '1px solid #e2e8f0',
                                                borderRadius: '8px',
                                                fontSize: '0.95rem',
                                                outline: 'none'
                                            }}
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label style={{
                                        display: 'block',
                                        fontSize: '0.85rem',
                                        fontWeight: 600,
                                        color: '#64748b',
                                        marginBottom: '8px',
                                        textTransform: 'uppercase',
                                        letterSpacing: '0.05em'
                                    }}>Tarifas por Noche *</label>
                                    <div style={{
                                        display: 'grid',
                                        gridTemplateColumns: '1fr 1fr 1fr',
                                        gap: '12px'
                                    }}>
                                        <div>
                                            <label style={{
                                                fontSize: '0.8rem',
                                                color: '#64748b',
                                                marginBottom: '4px',
                                                display: 'block'
                                            }}>Temporada Baja</label>
                                            <input
                                                type="number"
                                                min={0}
                                                step={1000}
                                                value={formData.tarifa_base_temporada_baja || ''}
                                                onChange={(e) => setFormData({ ...formData, tarifa_base_temporada_baja: parseFloat(e.target.value) || 0 })}
                                                style={{
                                                    width: '100%',
                                                    padding: '8px 10px',
                                                    border: '1px solid #e2e8f0',
                                                    borderRadius: '6px',
                                                    fontSize: '0.9rem',
                                                    outline: 'none'
                                                }}
                                            />
                                        </div>
                                        <div>
                                            <label style={{
                                                fontSize: '0.8rem',
                                                color: '#64748b',
                                                marginBottom: '4px',
                                                display: 'block'
                                            }}>Temporada Media</label>
                                            <input
                                                type="number"
                                                min={0}
                                                step={1000}
                                                value={formData.tarifa_base_temporada_media || ''}
                                                onChange={(e) => setFormData({ ...formData, tarifa_base_temporada_media: parseFloat(e.target.value) || 0 })}
                                                style={{
                                                    width: '100%',
                                                    padding: '8px 10px',
                                                    border: '1px solid #e2e8f0',
                                                    borderRadius: '6px',
                                                    fontSize: '0.9rem',
                                                    outline: 'none'
                                                }}
                                            />
                                        </div>
                                        <div>
                                            <label style={{
                                                fontSize: '0.8rem',
                                                color: '#64748b',
                                                marginBottom: '4px',
                                                display: 'block'
                                            }}>Temporada Alta</label>
                                            <input
                                                type="number"
                                                min={0}
                                                step={1000}
                                                value={formData.tarifa_base_temporada_alta || ''}
                                                onChange={(e) => setFormData({ ...formData, tarifa_base_temporada_alta: parseFloat(e.target.value) || 0 })}
                                                style={{
                                                    width: '100%',
                                                    padding: '8px 10px',
                                                    border: '1px solid #e2e8f0',
                                                    borderRadius: '6px',
                                                    fontSize: '0.9rem',
                                                    outline: 'none'
                                                }}
                                            />
                                        </div>
                                    </div>
                                </div>

                                <div>
                                    <label style={{
                                        display: 'block',
                                        fontSize: '0.85rem',
                                        fontWeight: 600,
                                        color: '#64748b',
                                        marginBottom: '8px',
                                        textTransform: 'uppercase',
                                        letterSpacing: '0.05em'
                                    }}>Estado</label>
                                    <select
                                        value={formData.estado || 'Disponible'}
                                        onChange={(e) => setFormData({ ...formData, estado: e.target.value as any })}
                                        style={{
                                            width: '100%',
                                            padding: '10px 12px',
                                            border: '1px solid #e2e8f0',
                                            borderRadius: '8px',
                                            fontSize: '0.95rem',
                                            outline: 'none',
                                            background: 'white',
                                            cursor: 'pointer'
                                        }}
                                    >
                                        <option value="Disponible">Disponible</option>
                                        <option value="Mantenimiento">Mantenimiento</option>
                                        <option value="Fuera_Servicio">Fuera de Servicio</option>
                                    </select>
                                </div>

                                <div style={{
                                    display: 'flex',
                                    gap: '12px',
                                    marginTop: '8px'
                                }}>
                                    <button
                                        onClick={handleGuardar}
                                        disabled={guardando}
                                        style={{
                                            flex: 1,
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            gap: '8px',
                                            padding: '12px 24px',
                                            background: '#22c55e',
                                            color: 'white',
                                            border: 'none',
                                            borderRadius: '8px',
                                            cursor: guardando ? 'not-allowed' : 'pointer',
                                            fontSize: '0.95rem',
                                            fontWeight: 600,
                                            opacity: guardando ? 0.6 : 1,
                                            transition: 'all 0.2s ease'
                                        }}
                                    >
                                        <Save size={18} />
                                        <span>{guardando ? 'Guardando...' : 'Guardar Cambios'}</span>
                                    </button>
                                    <button
                                        onClick={handleCerrarModal}
                                        style={{
                                            padding: '12px 24px',
                                            background: '#f1f5f9',
                                            color: '#64748b',
                                            border: 'none',
                                            borderRadius: '8px',
                                            cursor: 'pointer',
                                            fontSize: '0.95rem',
                                            fontWeight: 500
                                        }}
                                    >
                                        Cancelar
                                    </button>
                                </div>
                            </div>
                        ) : (
                            /* Vista de Detalles */
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                                <div>
                                    <label style={{
                                        fontSize: '0.85rem',
                                        fontWeight: 600,
                                        color: '#64748b',
                                        textTransform: 'uppercase',
                                        letterSpacing: '0.05em'
                                    }}>Código</label>
                                    <p style={{
                                        marginTop: '4px',
                                        fontSize: '1rem',
                                        color: '#1e293b',
                                        fontFamily: 'monospace',
                                        fontWeight: 600
                                    }}>
                                        {cabanaSeleccionada.codigo_cabana}
                                    </p>
                                </div>

                                <div>
                                    <label style={{
                                        fontSize: '0.85rem',
                                        fontWeight: 600,
                                        color: '#64748b',
                                        textTransform: 'uppercase',
                                        letterSpacing: '0.05em'
                                    }}>Nombre</label>
                                    <p style={{
                                        marginTop: '4px',
                                        fontSize: '1.1rem',
                                        color: '#1e293b',
                                        fontWeight: 600
                                    }}>
                                        {cabanaSeleccionada.nombre}
                                    </p>
                                </div>

                                {cabanaSeleccionada.descripcion && (
                                    <div>
                                        <label style={{
                                            fontSize: '0.85rem',
                                            fontWeight: 600,
                                            color: '#64748b',
                                            textTransform: 'uppercase',
                                            letterSpacing: '0.05em'
                                        }}>Descripción</label>
                                        <p style={{
                                            marginTop: '4px',
                                            fontSize: '0.95rem',
                                            color: '#1e293b',
                                            lineHeight: '1.6'
                                        }}>
                                            {cabanaSeleccionada.descripcion}
                                        </p>
                                    </div>
                                )}

                                <div style={{
                                    display: 'grid',
                                    gridTemplateColumns: '1fr 1fr 1fr',
                                    gap: '16px'
                                }}>
                                    <div>
                                        <label style={{
                                            fontSize: '0.85rem',
                                            fontWeight: 600,
                                            color: '#64748b',
                                            textTransform: 'uppercase',
                                            letterSpacing: '0.05em'
                                        }}>Capacidad</label>
                                        <p style={{
                                            marginTop: '4px',
                                            fontSize: '1rem',
                                            color: '#1e293b',
                                            fontWeight: 500
                                        }}>
                                            {cabanaSeleccionada.capacidad_personas} personas
                                        </p>
                                    </div>
                                    <div>
                                        <label style={{
                                            fontSize: '0.85rem',
                                            fontWeight: 600,
                                            color: '#64748b',
                                            textTransform: 'uppercase',
                                            letterSpacing: '0.05em'
                                        }}>Dormitorios</label>
                                        <p style={{
                                            marginTop: '4px',
                                            fontSize: '1rem',
                                            color: '#1e293b',
                                            fontWeight: 500
                                        }}>
                                            {cabanaSeleccionada.numero_dormitorios}
                                        </p>
                                    </div>
                                    <div>
                                        <label style={{
                                            fontSize: '0.85rem',
                                            fontWeight: 600,
                                            color: '#64748b',
                                            textTransform: 'uppercase',
                                            letterSpacing: '0.05em'
                                        }}>Baños</label>
                                        <p style={{
                                            marginTop: '4px',
                                            fontSize: '1rem',
                                            color: '#1e293b',
                                            fontWeight: 500
                                        }}>
                                            {cabanaSeleccionada.numero_banos}
                                        </p>
                                    </div>
                                </div>

                                <div>
                                    <label style={{
                                        fontSize: '0.85rem',
                                        fontWeight: 600,
                                        color: '#64748b',
                                        textTransform: 'uppercase',
                                        letterSpacing: '0.05em'
                                    }}>Tarifas por Noche</label>
                                    <div style={{
                                        marginTop: '8px',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        gap: '8px'
                                    }}>
                                        <div style={{
                                            display: 'flex',
                                            justifyContent: 'space-between',
                                            padding: '12px',
                                            background: '#f8fafc',
                                            borderRadius: '8px'
                                        }}>
                                            <span style={{ color: '#64748b' }}>Temporada Baja:</span>
                                            <span style={{ fontWeight: 600, color: '#1e293b' }}>
                                                {formatCurrency(cabanaSeleccionada.tarifa_base_temporada_baja)}
                                            </span>
                                        </div>
                                        <div style={{
                                            display: 'flex',
                                            justifyContent: 'space-between',
                                            padding: '12px',
                                            background: '#f8fafc',
                                            borderRadius: '8px'
                                        }}>
                                            <span style={{ color: '#64748b' }}>Temporada Media:</span>
                                            <span style={{ fontWeight: 600, color: '#1e293b' }}>
                                                {formatCurrency(cabanaSeleccionada.tarifa_base_temporada_media)}
                                            </span>
                                        </div>
                                        <div style={{
                                            display: 'flex',
                                            justifyContent: 'space-between',
                                            padding: '12px',
                                            background: '#f8fafc',
                                            borderRadius: '8px'
                                        }}>
                                            <span style={{ color: '#64748b' }}>Temporada Alta:</span>
                                            <span style={{ fontWeight: 600, color: '#1e293b' }}>
                                                {formatCurrency(cabanaSeleccionada.tarifa_base_temporada_alta)}
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                {cabanaSeleccionada.servicios && cabanaSeleccionada.servicios.length > 0 && (
                                    <div>
                                        <label style={{
                                            fontSize: '0.85rem',
                                            fontWeight: 600,
                                            color: '#64748b',
                                            textTransform: 'uppercase',
                                            letterSpacing: '0.05em'
                                        }}>Servicios</label>
                                        <div style={{
                                            marginTop: '8px',
                                            display: 'flex',
                                            flexWrap: 'wrap',
                                            gap: '8px'
                                        }}>
                                            {cabanaSeleccionada.servicios.map((servicio, idx) => (
                                                <span
                                                    key={idx}
                                                    style={{
                                                        display: 'inline-block',
                                                        padding: '6px 12px',
                                                        background: '#f1f5f9',
                                                        borderRadius: '6px',
                                                        fontSize: '0.9rem',
                                                        color: '#64748b'
                                                    }}
                                                >
                                                    {servicio}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                <div>
                                    <label style={{
                                        fontSize: '0.85rem',
                                        fontWeight: 600,
                                        color: '#64748b',
                                        textTransform: 'uppercase',
                                        letterSpacing: '0.05em'
                                    }}>Estado</label>
                                    <p style={{ marginTop: '4px' }}>
                                        <span style={{
                                            display: 'inline-block',
                                            padding: '6px 12px',
                                            borderRadius: '6px',
                                            fontSize: '0.9rem',
                                            fontWeight: 500,
                                            ...getEstadoColor(cabanaSeleccionada.estado)
                                        }}>
                                            {cabanaSeleccionada.estado.replace('_', ' ')}
                                        </span>
                                    </p>
                                </div>

                                <div style={{
                                    display: 'flex',
                                    gap: '12px',
                                    marginTop: '8px'
                                }}>
                                    <button
                                        onClick={() => {
                                            setModoEdicion(true)
                                            setFormData({
                                                nombre: cabanaSeleccionada.nombre,
                                                descripcion: cabanaSeleccionada.descripcion,
                                                capacidad_personas: cabanaSeleccionada.capacidad_personas,
                                                numero_dormitorios: cabanaSeleccionada.numero_dormitorios,
                                                numero_banos: cabanaSeleccionada.numero_banos,
                                                tarifa_base_temporada_baja: cabanaSeleccionada.tarifa_base_temporada_baja,
                                                tarifa_base_temporada_media: cabanaSeleccionada.tarifa_base_temporada_media,
                                                tarifa_base_temporada_alta: cabanaSeleccionada.tarifa_base_temporada_alta,
                                                servicios: cabanaSeleccionada.servicios,
                                                estado: cabanaSeleccionada.estado
                                            })
                                        }}
                                        style={{
                                            flex: 1,
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            gap: '8px',
                                            padding: '12px 24px',
                                            background: '#22c55e',
                                            color: 'white',
                                            border: 'none',
                                            borderRadius: '8px',
                                            cursor: 'pointer',
                                            fontSize: '0.95rem',
                                            fontWeight: 600
                                        }}
                                    >
                                        <Edit size={18} />
                                        <span>Editar</span>
                                    </button>
                                    <button
                                        onClick={handleCerrarModal}
                                        style={{
                                            padding: '12px 24px',
                                            background: '#f1f5f9',
                                            color: '#64748b',
                                            border: 'none',
                                            borderRadius: '8px',
                                            cursor: 'pointer',
                                            fontSize: '0.95rem',
                                            fontWeight: 500
                                        }}
                                    >
                                        Cerrar
                                    </button>
                                </div>
                            </div>
                        )}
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

