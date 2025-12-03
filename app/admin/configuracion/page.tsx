'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { formatCurrency } from '@/lib/utils'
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
    Plus,
    Save,
    Trash2,
    AlertCircle,
    CheckCircle,
    XCircle,
    Clock,
    Users as UsersIcon,
    DollarSign,
    Info
} from 'lucide-react'

interface ActividadRecreativa {
    id_actividad: number
    nombre_actividad: string
    descripcion: string | null
    costo_por_persona: number
    duracion_horas: number | null
    capacidad_minima: number | null
    capacidad_maxima: number | null
    requiere_equipo_especial: boolean
    observaciones: string | null
    estado: 'Activa' | 'Inactiva' | 'Temporal'
}

export default function AdminConfiguracionPage() {
    const router = useRouter()
    const supabase = createClient()
    
    const [sidebarOpen, setSidebarOpen] = useState(true)
    const [userEmail, setUserEmail] = useState<string>('')
    const [loading, setLoading] = useState(true)
    
    // Actividades
    const [actividades, setActividades] = useState<ActividadRecreativa[]>([])
    const [busquedaActividad, setBusquedaActividad] = useState('')
    const [filtroEstadoActividad, setFiltroEstadoActividad] = useState<string>('Todos')
    
    // Modal
    const [actividadSeleccionada, setActividadSeleccionada] = useState<ActividadRecreativa | null>(null)
    const [mostrarModal, setMostrarModal] = useState(false)
    const [modoEdicion, setModoEdicion] = useState(false)
    const [modoNuevo, setModoNuevo] = useState(false)
    const [formData, setFormData] = useState<Partial<ActividadRecreativa>>({})
    const [guardando, setGuardando] = useState(false)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        checkAuth()
    }, [])

    useEffect(() => {
        if (userEmail) {
            loadActividades()
        }
    }, [userEmail, filtroEstadoActividad, busquedaActividad])

    const checkAuth = async () => {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) {
            router.push('/login')
            return
        }
        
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

    const loadActividades = async () => {
        try {
            setLoading(true)
            
            let query = supabase
                .from('actividad_recreativa')
                .select('*')
                .order('nombre_actividad')
            
            if (filtroEstadoActividad !== 'Todos') {
                query = query.eq('estado', filtroEstadoActividad)
            }
            
            const { data: actividadesData, error: actividadesError } = await query
            
            if (actividadesError) throw actividadesError
            
            let actividadesFiltradas = actividadesData || []
            
            if (busquedaActividad) {
                const busquedaLower = busquedaActividad.toLowerCase()
                actividadesFiltradas = actividadesFiltradas.filter((a: any) => 
                    a.nombre_actividad.toLowerCase().includes(busquedaLower) ||
                    (a.descripcion && a.descripcion.toLowerCase().includes(busquedaLower))
                )
            }
            
            setActividades(actividadesFiltradas as ActividadRecreativa[])
            
        } catch (error) {
            console.error('Error al cargar actividades:', error)
        } finally {
            setLoading(false)
        }
    }

    const handleAbrirModal = (actividad: ActividadRecreativa | null, editar: boolean = false, nuevo: boolean = false) => {
        setActividadSeleccionada(actividad)
        setModoEdicion(editar)
        setModoNuevo(nuevo)
        if (nuevo) {
            setFormData({
                nombre_actividad: '',
                descripcion: '',
                costo_por_persona: 0,
                duracion_horas: null,
                capacidad_minima: null,
                capacidad_maxima: null,
                requiere_equipo_especial: false,
                observaciones: '',
                estado: 'Activa'
            })
        } else if (editar && actividad) {
            setFormData({
                nombre_actividad: actividad.nombre_actividad,
                descripcion: actividad.descripcion,
                costo_por_persona: actividad.costo_por_persona,
                duracion_horas: actividad.duracion_horas,
                capacidad_minima: actividad.capacidad_minima,
                capacidad_maxima: actividad.capacidad_maxima,
                requiere_equipo_especial: actividad.requiere_equipo_especial,
                observaciones: actividad.observaciones,
                estado: actividad.estado
            })
        }
        setMostrarModal(true)
        setError(null)
    }

    const handleCerrarModal = () => {
        setMostrarModal(false)
        setActividadSeleccionada(null)
        setModoEdicion(false)
        setModoNuevo(false)
        setFormData({})
        setError(null)
    }

    const handleGuardar = async () => {
        try {
            setGuardando(true)
            setError(null)

            // Validaciones
            if (!formData.nombre_actividad || formData.nombre_actividad.trim() === '') {
                setError('El nombre de la actividad es requerido')
                return
            }

            if (!formData.costo_por_persona || formData.costo_por_persona < 0) {
                setError('El costo por persona debe ser mayor o igual a 0')
                return
            }

            if (formData.duracion_horas !== null && formData.duracion_horas !== undefined && formData.duracion_horas <= 0) {
                setError('La duración debe ser mayor a 0')
                return
            }

            if (formData.capacidad_minima !== null && formData.capacidad_minima !== undefined && 
                formData.capacidad_maxima !== null && formData.capacidad_maxima !== undefined) {
                if (formData.capacidad_maxima <= formData.capacidad_minima) {
                    setError('La capacidad máxima debe ser mayor que la mínima')
                    return
                }
            }

            if (modoNuevo) {
                // Crear nueva actividad
                const insertData: any = {
                    nombre_actividad: formData.nombre_actividad,
                    descripcion: formData.descripcion || null,
                    costo_por_persona: formData.costo_por_persona,
                    duracion_horas: formData.duracion_horas || null,
                    capacidad_minima: formData.capacidad_minima || null,
                    capacidad_maxima: formData.capacidad_maxima || null,
                    requiere_equipo_especial: formData.requiere_equipo_especial || false,
                    observaciones: formData.observaciones || null,
                    estado: formData.estado || 'Activa'
                }

                const { error: insertError } = await (supabase
                    .from('actividad_recreativa') as any)
                    .insert(insertData)

                if (insertError) throw insertError
            } else if (actividadSeleccionada) {
                // Actualizar actividad existente
                const updateData: any = {
                    nombre_actividad: formData.nombre_actividad,
                    descripcion: formData.descripcion || null,
                    costo_por_persona: formData.costo_por_persona,
                    duracion_horas: formData.duracion_horas || null,
                    capacidad_minima: formData.capacidad_minima || null,
                    capacidad_maxima: formData.capacidad_maxima || null,
                    requiere_equipo_especial: formData.requiere_equipo_especial || false,
                    observaciones: formData.observaciones || null,
                    estado: formData.estado
                }

                const { error: updateError } = await (supabase
                    .from('actividad_recreativa') as any)
                    .update(updateData)
                    .eq('id_actividad', actividadSeleccionada.id_actividad)

                if (updateError) throw updateError
            }

            await loadActividades()
            handleCerrarModal()
        } catch (err: any) {
            console.error('Error al guardar:', err)
            setError(err.message || 'Error al guardar los cambios')
        } finally {
            setGuardando(false)
        }
    }

    const handleEliminar = async (idActividad: number) => {
        if (!confirm('¿Estás seguro de que deseas eliminar esta actividad? Esta acción no se puede deshacer.')) {
            return
        }

        try {
            const { error } = await (supabase
                .from('actividad_recreativa') as any)
                .delete()
                .eq('id_actividad', idActividad)

            if (error) throw error

            await loadActividades()
        } catch (err: any) {
            console.error('Error al eliminar:', err)
            alert('Error al eliminar la actividad: ' + (err.message || 'Error desconocido'))
        }
    }

    const getEstadoColor = (estado: string): React.CSSProperties => {
        switch (estado) {
            case 'Activa':
                return { background: '#d1fae5', color: '#065f46' }
            case 'Inactiva':
                return { background: '#f3f4f6', color: '#4b5563' }
            case 'Temporal':
                return { background: '#fef3c7', color: '#92400e' }
            default:
                return { background: '#f3f4f6', color: '#1f2937' }
        }
    }

    const handleLogout = async () => {
        await supabase.auth.signOut()
        router.push('/login')
    }

    const navItems = [
        { name: 'Dashboard', icon: LayoutDashboard, href: '/admin/dashboard', active: false },
        { name: 'Reservas', icon: Calendar, href: '/admin/reservas', active: false },
        { name: 'Cabañas', icon: Home, href: '/admin/cabanas', active: false },
        { name: 'Usuarios', icon: Users, href: '/admin/usuarios', active: false },
        { name: 'Configuración', icon: Settings, href: '/admin/configuracion', active: true }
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
                                    Configuración
                                </h1>
                                <p style={{
                                    fontSize: '0.9rem',
                                    color: '#64748b',
                                    margin: '4px 0 0 0'
                                }}>
                                    Gestiona actividades recreativas y configuraciones del sistema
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
                        {/* Sección: Actividades Recreativas */}
                        <div style={{
                            background: 'rgba(255, 255, 255, 0.95)',
                            borderRadius: '16px',
                            padding: '32px',
                            marginBottom: '24px',
                            boxShadow: '0 2px 10px rgba(0, 0, 0, 0.05)'
                        }}>
                            <div style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                marginBottom: '24px'
                            }}>
                                <div>
                                    <h2 style={{
                                        fontSize: '1.5rem',
                                        fontWeight: 700,
                                        color: '#1e293b',
                                        margin: 0
                                    }}>
                                        Actividades Recreativas
                                    </h2>
                                    <p style={{
                                        fontSize: '0.9rem',
                                        color: '#64748b',
                                        margin: '8px 0 0 0'
                                    }}>
                                        Gestiona las actividades disponibles para los huéspedes
                                    </p>
                                </div>
                                <button
                                    onClick={() => handleAbrirModal(null, false, true)}
                                    style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '8px',
                                        padding: '12px 24px',
                                        background: '#22c55e',
                                        color: 'white',
                                        border: 'none',
                                        borderRadius: '8px',
                                        cursor: 'pointer',
                                        fontSize: '0.95rem',
                                        fontWeight: 600,
                                        transition: 'all 0.2s ease'
                                    }}
                                    onMouseOver={(e) => {
                                        e.currentTarget.style.background = '#16a34a'
                                    }}
                                    onMouseOut={(e) => {
                                        e.currentTarget.style.background = '#22c55e'
                                    }}
                                >
                                    <Plus size={18} />
                                    <span>Nueva Actividad</span>
                                </button>
                            </div>

                            {/* Filtros */}
                            <div style={{
                                display: 'grid',
                                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                                gap: '16px',
                                marginBottom: '24px'
                            }}>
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
                                        placeholder="Buscar actividad..."
                                        value={busquedaActividad}
                                        onChange={(e) => setBusquedaActividad(e.target.value)}
                                        style={{
                                            width: '100%',
                                            padding: '10px 12px 10px 40px',
                                            border: '1px solid #e2e8f0',
                                            borderRadius: '8px',
                                            fontSize: '0.9rem',
                                            outline: 'none'
                                        }}
                                    />
                                </div>
                                <select
                                    value={filtroEstadoActividad}
                                    onChange={(e) => setFiltroEstadoActividad(e.target.value)}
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
                                    <option value="Activa">Activa</option>
                                    <option value="Inactiva">Inactiva</option>
                                    <option value="Temporal">Temporal</option>
                                </select>
                            </div>

                            {/* Tabla de Actividades */}
                            {loading ? (
                                <div style={{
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
                                    <p style={{ marginTop: '16px', color: '#64748b' }}>Cargando actividades...</p>
                                </div>
                            ) : (
                                <div style={{
                                    overflow: 'hidden',
                                    borderRadius: '12px',
                                    border: '1px solid #e2e8f0'
                                }}>
                                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                        <thead>
                                            <tr style={{ background: '#f8fafc', borderBottom: '2px solid #e2e8f0' }}>
                                                <th style={{ padding: '16px', textAlign: 'left', fontSize: '0.85rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Actividad</th>
                                                <th style={{ padding: '16px', textAlign: 'left', fontSize: '0.85rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Costo</th>
                                                <th style={{ padding: '16px', textAlign: 'left', fontSize: '0.85rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Duración</th>
                                                <th style={{ padding: '16px', textAlign: 'left', fontSize: '0.85rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Capacidad</th>
                                                <th style={{ padding: '16px', textAlign: 'left', fontSize: '0.85rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Equipo</th>
                                                <th style={{ padding: '16px', textAlign: 'left', fontSize: '0.85rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Estado</th>
                                                <th style={{ padding: '16px', textAlign: 'center', fontSize: '0.85rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Acciones</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {actividades.length === 0 ? (
                                                <tr>
                                                    <td colSpan={7} style={{ padding: '48px', textAlign: 'center', color: '#94a3b8' }}>
                                                        No se encontraron actividades
                                                    </td>
                                                </tr>
                                            ) : (
                                                actividades.map((actividad) => (
                                                    <tr key={actividad.id_actividad} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                                        <td style={{ padding: '16px' }}>
                                                            <div>
                                                                <p style={{ margin: 0, fontWeight: 600, color: '#1e293b' }}>
                                                                    {actividad.nombre_actividad}
                                                                </p>
                                                                {actividad.descripcion && (
                                                                    <p style={{ margin: '4px 0 0 0', fontSize: '0.85rem', color: '#64748b' }}>
                                                                        {actividad.descripcion.length > 50 
                                                                            ? actividad.descripcion.substring(0, 50) + '...'
                                                                            : actividad.descripcion
                                                                        }
                                                                    </p>
                                                                )}
                                                            </div>
                                                        </td>
                                                        <td style={{ padding: '16px', color: '#1e293b', fontWeight: 600 }}>
                                                            {formatCurrency(actividad.costo_por_persona)}
                                                        </td>
                                                        <td style={{ padding: '16px', color: '#64748b' }}>
                                                            {actividad.duracion_horas ? `${actividad.duracion_horas}h` : '-'}
                                                        </td>
                                                        <td style={{ padding: '16px', color: '#64748b' }}>
                                                            {actividad.capacidad_minima && actividad.capacidad_maxima
                                                                ? `${actividad.capacidad_minima}-${actividad.capacidad_maxima} pers.`
                                                                : '-'
                                                            }
                                                        </td>
                                                        <td style={{ padding: '16px', textAlign: 'center' }}>
                                                            {actividad.requiere_equipo_especial ? (
                                                                <span style={{
                                                                    display: 'inline-block',
                                                                    padding: '4px 8px',
                                                                    background: '#fef3c7',
                                                                    color: '#92400e',
                                                                    borderRadius: '6px',
                                                                    fontSize: '0.8rem',
                                                                    fontWeight: 500
                                                                }}>
                                                                    Sí
                                                                </span>
                                                            ) : (
                                                                <span style={{ color: '#94a3b8' }}>-</span>
                                                            )}
                                                        </td>
                                                        <td style={{ padding: '16px' }}>
                                                            <span style={{
                                                                display: 'inline-block',
                                                                padding: '4px 12px',
                                                                borderRadius: '6px',
                                                                fontSize: '0.85rem',
                                                                fontWeight: 500,
                                                                ...getEstadoColor(actividad.estado)
                                                            }}>
                                                                {actividad.estado}
                                                            </span>
                                                        </td>
                                                        <td style={{ padding: '16px' }}>
                                                            <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
                                                                <button
                                                                    onClick={() => handleAbrirModal(actividad, false)}
                                                                    style={{
                                                                        padding: '6px 12px',
                                                                        background: 'rgba(59, 130, 246, 0.1)',
                                                                        color: '#3b82f6',
                                                                        border: 'none',
                                                                        borderRadius: '6px',
                                                                        cursor: 'pointer',
                                                                        fontSize: '0.85rem',
                                                                        display: 'flex',
                                                                        alignItems: 'center',
                                                                        gap: '4px'
                                                                    }}
                                                                >
                                                                    <Eye size={14} />
                                                                    <span>Ver</span>
                                                                </button>
                                                                <button
                                                                    onClick={() => handleAbrirModal(actividad, true)}
                                                                    style={{
                                                                        padding: '6px 12px',
                                                                        background: 'rgba(34, 197, 94, 0.1)',
                                                                        color: '#22c55e',
                                                                        border: 'none',
                                                                        borderRadius: '6px',
                                                                        cursor: 'pointer',
                                                                        fontSize: '0.85rem',
                                                                        display: 'flex',
                                                                        alignItems: 'center',
                                                                        gap: '4px'
                                                                    }}
                                                                >
                                                                    <Edit size={14} />
                                                                    <span>Editar</span>
                                                                </button>
                                                                <button
                                                                    onClick={() => handleEliminar(actividad.id_actividad)}
                                                                    style={{
                                                                        padding: '6px 12px',
                                                                        background: 'rgba(239, 68, 68, 0.1)',
                                                                        color: '#ef4444',
                                                                        border: 'none',
                                                                        borderRadius: '6px',
                                                                        cursor: 'pointer',
                                                                        fontSize: '0.85rem',
                                                                        display: 'flex',
                                                                        alignItems: 'center',
                                                                        gap: '4px'
                                                                    }}
                                                                >
                                                                    <Trash2 size={14} />
                                                                    <span>Eliminar</span>
                                                                </button>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                ))
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>

                        {/* Sección: Información de Temporadas */}
                        <div style={{
                            background: 'rgba(255, 255, 255, 0.95)',
                            borderRadius: '16px',
                            padding: '32px',
                            marginBottom: '24px',
                            boxShadow: '0 2px 10px rgba(0, 0, 0, 0.05)'
                        }}>
                            <div style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '12px',
                                marginBottom: '24px'
                            }}>
                                <Info size={24} color="#64748b" />
                                <div>
                                    <h2 style={{
                                        fontSize: '1.5rem',
                                        fontWeight: 700,
                                        color: '#1e293b',
                                        margin: 0
                                    }}>
                                        Temporadas
                                    </h2>
                                    <p style={{
                                        fontSize: '0.9rem',
                                        color: '#64748b',
                                        margin: '8px 0 0 0'
                                    }}>
                                        Configuración de temporadas para cálculo de tarifas
                                    </p>
                                </div>
                            </div>

                            <div style={{
                                display: 'grid',
                                gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
                                gap: '16px'
                            }}>
                                <div style={{
                                    padding: '20px',
                                    background: '#f8fafc',
                                    borderRadius: '12px',
                                    border: '1px solid #e2e8f0'
                                }}>
                                    <div style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '8px',
                                        marginBottom: '12px'
                                    }}>
                                        <div style={{
                                            width: '12px',
                                            height: '12px',
                                            borderRadius: '50%',
                                            background: '#22c55e'
                                        }} />
                                        <h3 style={{
                                            fontSize: '1.1rem',
                                            fontWeight: 600,
                                            color: '#1e293b',
                                            margin: 0
                                        }}>
                                            Temporada Alta
                                        </h3>
                                    </div>
                                    <p style={{
                                        fontSize: '0.9rem',
                                        color: '#64748b',
                                        margin: '8px 0 0 0'
                                    }}>
                                        Diciembre, Enero, Febrero
                                    </p>
                                    <p style={{
                                        fontSize: '0.85rem',
                                        color: '#94a3b8',
                                        margin: '4px 0 0 0',
                                        fontStyle: 'italic'
                                    }}>
                                        Tarifas más altas aplicadas
                                    </p>
                                </div>

                                <div style={{
                                    padding: '20px',
                                    background: '#f8fafc',
                                    borderRadius: '12px',
                                    border: '1px solid #e2e8f0'
                                }}>
                                    <div style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '8px',
                                        marginBottom: '12px'
                                    }}>
                                        <div style={{
                                            width: '12px',
                                            height: '12px',
                                            borderRadius: '50%',
                                            background: '#f59e0b'
                                        }} />
                                        <h3 style={{
                                            fontSize: '1.1rem',
                                            fontWeight: 600,
                                            color: '#1e293b',
                                            margin: 0
                                        }}>
                                            Temporada Media
                                        </h3>
                                    </div>
                                    <p style={{
                                        fontSize: '0.9rem',
                                        color: '#64748b',
                                        margin: '8px 0 0 0'
                                    }}>
                                        Marzo, Julio
                                    </p>
                                    <p style={{
                                        fontSize: '0.85rem',
                                        color: '#94a3b8',
                                        margin: '4px 0 0 0',
                                        fontStyle: 'italic'
                                    }}>
                                        Tarifas intermedias aplicadas
                                    </p>
                                </div>

                                <div style={{
                                    padding: '20px',
                                    background: '#f8fafc',
                                    borderRadius: '12px',
                                    border: '1px solid #e2e8f0'
                                }}>
                                    <div style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '8px',
                                        marginBottom: '12px'
                                    }}>
                                        <div style={{
                                            width: '12px',
                                            height: '12px',
                                            borderRadius: '50%',
                                            background: '#64748b'
                                        }} />
                                        <h3 style={{
                                            fontSize: '1.1rem',
                                            fontWeight: 600,
                                            color: '#1e293b',
                                            margin: 0
                                        }}>
                                            Temporada Baja
                                        </h3>
                                    </div>
                                    <p style={{
                                        fontSize: '0.9rem',
                                        color: '#64748b',
                                        margin: '8px 0 0 0'
                                    }}>
                                        Abril, Mayo, Junio, Agosto, Septiembre, Octubre, Noviembre
                                    </p>
                                    <p style={{
                                        fontSize: '0.85rem',
                                        color: '#94a3b8',
                                        margin: '4px 0 0 0',
                                        fontStyle: 'italic'
                                    }}>
                                        Tarifas más bajas aplicadas
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </main>
            </div>

            {/* Modal de Actividad */}
            {mostrarModal && (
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
                                {modoNuevo ? 'Nueva Actividad' : modoEdicion ? 'Editar Actividad' : 'Detalles de Actividad'}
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

                        {modoEdicion || modoNuevo ? (
                            /* Formulario */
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
                                    }}>Nombre de la Actividad *</label>
                                    <input
                                        type="text"
                                        value={formData.nombre_actividad || ''}
                                        onChange={(e) => setFormData({ ...formData, nombre_actividad: e.target.value })}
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
                                        rows={3}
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
                                    gridTemplateColumns: '1fr 1fr',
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
                                        }}>Costo por Persona *</label>
                                        <input
                                            type="number"
                                            min={0}
                                            step={1000}
                                            value={formData.costo_por_persona || 0}
                                            onChange={(e) => setFormData({ ...formData, costo_por_persona: parseFloat(e.target.value) || 0 })}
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
                                        }}>Duración (horas)</label>
                                        <input
                                            type="number"
                                            min={0}
                                            step={0.5}
                                            value={formData.duracion_horas || ''}
                                            onChange={(e) => setFormData({ ...formData, duracion_horas: e.target.value ? parseFloat(e.target.value) : null })}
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

                                <div style={{
                                    display: 'grid',
                                    gridTemplateColumns: '1fr 1fr',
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
                                        }}>Capacidad Mínima</label>
                                        <input
                                            type="number"
                                            min={1}
                                            value={formData.capacidad_minima || ''}
                                            onChange={(e) => setFormData({ ...formData, capacidad_minima: e.target.value ? parseInt(e.target.value) : null })}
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
                                        }}>Capacidad Máxima</label>
                                        <input
                                            type="number"
                                            min={1}
                                            value={formData.capacidad_maxima || ''}
                                            onChange={(e) => setFormData({ ...formData, capacidad_maxima: e.target.value ? parseInt(e.target.value) : null })}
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
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '8px',
                                        fontSize: '0.95rem',
                                        color: '#1e293b',
                                        cursor: 'pointer'
                                    }}>
                                        <input
                                            type="checkbox"
                                            checked={formData.requiere_equipo_especial || false}
                                            onChange={(e) => setFormData({ ...formData, requiere_equipo_especial: e.target.checked })}
                                            style={{
                                                width: '18px',
                                                height: '18px',
                                                cursor: 'pointer'
                                            }}
                                        />
                                        <span>Requiere equipo especial</span>
                                    </label>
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
                                    }}>Observaciones</label>
                                    <textarea
                                        value={formData.observaciones || ''}
                                        onChange={(e) => setFormData({ ...formData, observaciones: e.target.value })}
                                        rows={3}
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

                                <div>
                                    <label style={{
                                        display: 'block',
                                        fontSize: '0.85rem',
                                        fontWeight: 600,
                                        color: '#64748b',
                                        marginBottom: '8px',
                                        textTransform: 'uppercase',
                                        letterSpacing: '0.05em'
                                    }}>Estado *</label>
                                    <select
                                        value={formData.estado || 'Activa'}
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
                                        <option value="Activa">Activa</option>
                                        <option value="Inactiva">Inactiva</option>
                                        <option value="Temporal">Temporal</option>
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
                                            opacity: guardando ? 0.6 : 1
                                        }}
                                    >
                                        <Save size={18} />
                                        <span>{guardando ? 'Guardando...' : (modoNuevo ? 'Crear Actividad' : 'Guardar Cambios')}</span>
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
                        ) : actividadSeleccionada ? (
                            /* Vista de Detalles */
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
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
                                        {actividadSeleccionada.nombre_actividad}
                                    </p>
                                </div>

                                {actividadSeleccionada.descripcion && (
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
                                            {actividadSeleccionada.descripcion}
                                        </p>
                                    </div>
                                )}

                                <div style={{
                                    display: 'grid',
                                    gridTemplateColumns: '1fr 1fr',
                                    gap: '16px'
                                }}>
                                    <div>
                                        <label style={{
                                            fontSize: '0.85rem',
                                            fontWeight: 600,
                                            color: '#64748b',
                                            textTransform: 'uppercase',
                                            letterSpacing: '0.05em'
                                        }}>Costo por Persona</label>
                                        <p style={{
                                            marginTop: '4px',
                                            fontSize: '1rem',
                                            color: '#1e293b',
                                            fontWeight: 600
                                        }}>
                                            {formatCurrency(actividadSeleccionada.costo_por_persona)}
                                        </p>
                                    </div>
                                    <div>
                                        <label style={{
                                            fontSize: '0.85rem',
                                            fontWeight: 600,
                                            color: '#64748b',
                                            textTransform: 'uppercase',
                                            letterSpacing: '0.05em'
                                        }}>Duración</label>
                                        <p style={{
                                            marginTop: '4px',
                                            fontSize: '1rem',
                                            color: '#1e293b'
                                        }}>
                                            {actividadSeleccionada.duracion_horas ? `${actividadSeleccionada.duracion_horas} horas` : 'No especificada'}
                                        </p>
                                    </div>
                                </div>

                                <div style={{
                                    display: 'grid',
                                    gridTemplateColumns: '1fr 1fr',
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
                                            color: '#1e293b'
                                        }}>
                                            {actividadSeleccionada.capacidad_minima && actividadSeleccionada.capacidad_maxima
                                                ? `${actividadSeleccionada.capacidad_minima} - ${actividadSeleccionada.capacidad_maxima} personas`
                                                : 'No especificada'
                                            }
                                        </p>
                                    </div>
                                    <div>
                                        <label style={{
                                            fontSize: '0.85rem',
                                            fontWeight: 600,
                                            color: '#64748b',
                                            textTransform: 'uppercase',
                                            letterSpacing: '0.05em'
                                        }}>Requiere Equipo</label>
                                        <p style={{
                                            marginTop: '4px',
                                            fontSize: '1rem',
                                            color: '#1e293b'
                                        }}>
                                            {actividadSeleccionada.requiere_equipo_especial ? 'Sí' : 'No'}
                                        </p>
                                    </div>
                                </div>

                                {actividadSeleccionada.observaciones && (
                                    <div>
                                        <label style={{
                                            fontSize: '0.85rem',
                                            fontWeight: 600,
                                            color: '#64748b',
                                            textTransform: 'uppercase',
                                            letterSpacing: '0.05em'
                                        }}>Observaciones</label>
                                        <p style={{
                                            marginTop: '4px',
                                            fontSize: '0.95rem',
                                            color: '#1e293b',
                                            lineHeight: '1.6'
                                        }}>
                                            {actividadSeleccionada.observaciones}
                                        </p>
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
                                            ...getEstadoColor(actividadSeleccionada.estado)
                                        }}>
                                            {actividadSeleccionada.estado}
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
                                                nombre_actividad: actividadSeleccionada.nombre_actividad,
                                                descripcion: actividadSeleccionada.descripcion,
                                                costo_por_persona: actividadSeleccionada.costo_por_persona,
                                                duracion_horas: actividadSeleccionada.duracion_horas,
                                                capacidad_minima: actividadSeleccionada.capacidad_minima,
                                                capacidad_maxima: actividadSeleccionada.capacidad_maxima,
                                                requiere_equipo_especial: actividadSeleccionada.requiere_equipo_especial,
                                                observaciones: actividadSeleccionada.observaciones,
                                                estado: actividadSeleccionada.estado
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
                        ) : null}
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

