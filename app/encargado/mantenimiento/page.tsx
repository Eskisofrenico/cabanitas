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
    LogOut,
    Menu,
    Search,
    Edit,
    Save,
    X,
    Plus,
    AlertTriangle,
    CheckCircle,
    Clock,
    Filter,
    Eye,
    Play,
    CheckCircle2,
    XCircle
} from 'lucide-react'

interface Mantenimiento {
    id_mantenimiento: number
    id_cabana: number
    tipo_mantenimiento: 'Preventivo' | 'Correctivo'
    fecha_programada: string
    fecha_ejecucion: string | null
    descripcion_problema: string | null
    descripcion_solucion: string | null
    area_afectada: string | null
    nivel_urgencia: 'Baja' | 'Media' | 'Alta' | 'Critica'
    requiere_tecnico_externo: boolean
    nombre_tecnico: string | null
    costo_mano_obra: number
    costo_materiales: number
    costo_total: number
    estado: 'Programado' | 'En_Proceso' | 'Completado' | 'Cancelado'
    id_usuario_registro: number
    fecha_creacion: string
    updated_at: string
    cabana?: {
        id_cabana: number
        nombre: string
        codigo_cabana: string
    }
}

interface Cabana {
    id_cabana: number
    nombre: string
    codigo_cabana: string
    estado: 'Disponible' | 'Mantenimiento' | 'Fuera_Servicio'
}

export default function EncargadoMantenimientoPage() {
    const router = useRouter()
    const supabase = createClient()
    
    const [sidebarOpen, setSidebarOpen] = useState(true)
    const [userEmail, setUserEmail] = useState<string>('')
    const [userId, setUserId] = useState<number | null>(null)
    const [loading, setLoading] = useState(true)
    const [mantenimientos, setMantenimientos] = useState<Mantenimiento[]>([])
    const [cabanas, setCabanas] = useState<Cabana[]>([])
    
    // Filtros
    const [filtroEstado, setFiltroEstado] = useState<string>('Todos')
    const [filtroUrgencia, setFiltroUrgencia] = useState<string>('Todas')
    const [filtroCabana, setFiltroCabana] = useState<string>('Todas')
    const [filtroTipo, setFiltroTipo] = useState<string>('Todos')
    const [busqueda, setBusqueda] = useState('')
    
    // Modal y edición
    const [mantenimientoSeleccionado, setMantenimientoSeleccionado] = useState<Mantenimiento | null>(null)
    const [mostrarModal, setMostrarModal] = useState(false)
    const [modoEdicion, setModoEdicion] = useState(false)
    const [mostrarModalCrear, setMostrarModalCrear] = useState(false)
    const [formData, setFormData] = useState<Partial<Mantenimiento>>({
        id_cabana: undefined,
        tipo_mantenimiento: 'Preventivo',
        fecha_programada: '',
        descripcion_problema: '',
        area_afectada: '',
        nivel_urgencia: 'Media',
        requiere_tecnico_externo: false,
        nombre_tecnico: '',
        costo_mano_obra: 0,
        costo_materiales: 0,
        estado: 'Programado'
    })
    const [guardando, setGuardando] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [successMessage, setSuccessMessage] = useState<string | null>(null)

    useEffect(() => {
        checkAuth()
    }, [])

    useEffect(() => {
        if (userEmail) {
            loadData()
        }
    }, [userEmail, filtroEstado, filtroUrgencia, filtroCabana, filtroTipo, busqueda])

    const checkAuth = async () => {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) {
            router.push('/login')
            return
        }
        
        // Verificar que el usuario tenga rol de Encargado_Cabanas
        const { data: usuarioData, error: usuarioError } = await supabase
            .from('usuario')
            .select('id_usuario, rol, estado')
            .eq('auth_user_id', user.id)
            .single()
        
        if (usuarioError || !usuarioData || (usuarioData as any).rol !== 'Encargado_Cabanas' || (usuarioData as any).estado !== 'Activo') {
            alert('No tienes permisos de encargado.')
            router.push('/login')
            return
        }
        
        setUserEmail(user.email || '')
        setUserId((usuarioData as any).id_usuario)
    }

    const loadData = async () => {
        try {
            setLoading(true)
            
            // Cargar cabañas
            const { data: cabanasData, error: cabanasError } = await supabase
                .from('cabana')
                .select('id_cabana, nombre, codigo_cabana, estado')
                .order('nombre')
            
            if (cabanasError) {
                console.error('Error al cargar cabañas:', cabanasError)
            } else if (cabanasData) {
                setCabanas(cabanasData as Cabana[])
            }
            
            // Cargar mantenimientos
            let query = supabase
                .from('mantenimiento')
                .select('*')
                .order('nivel_urgencia', { ascending: false })
                .order('fecha_programada', { ascending: true })
            
            // Aplicar filtros
            if (filtroEstado !== 'Todos') {
                query = query.eq('estado', filtroEstado)
            }
            
            if (filtroUrgencia !== 'Todas') {
                query = query.eq('nivel_urgencia', filtroUrgencia)
            }
            
            if (filtroCabana !== 'Todas') {
                query = query.eq('id_cabana', parseInt(filtroCabana))
            }
            
            if (filtroTipo !== 'Todos') {
                query = query.eq('tipo_mantenimiento', filtroTipo)
            }
            
            const { data: mantenimientosData, error: mantenimientosError } = await query
            
            if (mantenimientosError) {
                console.error('Error al cargar mantenimientos:', mantenimientosError)
                throw mantenimientosError
            }
            
            let mantenimientosFiltrados: any[] = (mantenimientosData || []) as any[]
            
            // Aplicar búsqueda
            if (busqueda.trim()) {
                const busquedaLower = busqueda.toLowerCase()
                mantenimientosFiltrados = mantenimientosFiltrados.filter((mant: any) => {
                    const cabana = cabanasData?.find((c: any) => c.id_cabana === mant.id_cabana) as any
                    return (
                        mant.descripcion_problema?.toLowerCase().includes(busquedaLower) ||
                        mant.descripcion_solucion?.toLowerCase().includes(busquedaLower) ||
                        mant.area_afectada?.toLowerCase().includes(busquedaLower) ||
                        mant.nombre_tecnico?.toLowerCase().includes(busquedaLower) ||
                        cabana?.nombre?.toLowerCase().includes(busquedaLower) ||
                        cabana?.codigo_cabana?.toLowerCase().includes(busquedaLower) ||
                        mant.id_mantenimiento.toString().includes(busquedaLower)
                    )
                })
            }
            
            // Cargar datos de cabañas y combinarlos
            const idsCabanas = [...new Set(mantenimientosFiltrados.map((mant: any) => mant.id_cabana))]
            
            const cabanasMap = new Map<number, any>()
            if (idsCabanas.length > 0 && cabanasData) {
                cabanasData.forEach((c: any) => {
                    if (idsCabanas.includes(c.id_cabana)) {
                        cabanasMap.set(c.id_cabana, c)
                    }
                })
            }
            
            // Combinar datos
            mantenimientosFiltrados = mantenimientosFiltrados.map((mant: any) => ({
                ...mant,
                cabana: cabanasMap.get(mant.id_cabana) || null
            }))
            
            setMantenimientos(mantenimientosFiltrados as Mantenimiento[])
            
        } catch (error) {
            console.error('Error al cargar datos:', error)
            setError('Error al cargar los datos. Por favor, recarga la página.')
        } finally {
            setLoading(false)
        }
    }

    const handleVerDetalles = (mantenimiento: Mantenimiento) => {
        setMantenimientoSeleccionado(mantenimiento)
        setModoEdicion(false)
        setMostrarModal(true)
    }

    const handleEditar = (mantenimiento: Mantenimiento) => {
        setMantenimientoSeleccionado(mantenimiento)
        setFormData({
            id_cabana: mantenimiento.id_cabana,
            tipo_mantenimiento: mantenimiento.tipo_mantenimiento,
            fecha_programada: mantenimiento.fecha_programada.split('T')[0],
            fecha_ejecucion: mantenimiento.fecha_ejecucion ? mantenimiento.fecha_ejecucion.split('T')[0] : '',
            descripcion_problema: mantenimiento.descripcion_problema || '',
            descripcion_solucion: mantenimiento.descripcion_solucion || '',
            area_afectada: mantenimiento.area_afectada || '',
            nivel_urgencia: mantenimiento.nivel_urgencia,
            requiere_tecnico_externo: mantenimiento.requiere_tecnico_externo,
            nombre_tecnico: mantenimiento.nombre_tecnico || '',
            costo_mano_obra: mantenimiento.costo_mano_obra,
            costo_materiales: mantenimiento.costo_materiales,
            estado: mantenimiento.estado
        })
        setModoEdicion(true)
        setMostrarModal(true)
    }

    const handleCrear = () => {
        setFormData({
            id_cabana: undefined,
            tipo_mantenimiento: 'Preventivo',
            fecha_programada: new Date().toISOString().split('T')[0],
            fecha_ejecucion: '',
            descripcion_problema: '',
            descripcion_solucion: '',
            area_afectada: '',
            nivel_urgencia: 'Media',
            requiere_tecnico_externo: false,
            nombre_tecnico: '',
            costo_mano_obra: 0,
            costo_materiales: 0,
            estado: 'Programado'
        })
        setMantenimientoSeleccionado(null)
        setModoEdicion(false)
        setError(null)
        setSuccessMessage(null)
        setMostrarModalCrear(true)
    }

    const handleGuardar = async () => {
        try {
            setGuardando(true)
            setError(null)
            setSuccessMessage(null)
            
            if (!formData.id_cabana) {
                setError('Debes seleccionar una cabaña')
                return
            }
            
            if (!formData.fecha_programada) {
                setError('Debes ingresar una fecha programada')
                return
            }
            
            if (!userId) {
                setError('No se pudo obtener tu ID de usuario')
                return
            }
            
            const datosInsert: any = {
                id_cabana: formData.id_cabana,
                tipo_mantenimiento: formData.tipo_mantenimiento,
                fecha_programada: formData.fecha_programada,
                descripcion_problema: formData.descripcion_problema || null,
                area_afectada: formData.area_afectada || null,
                nivel_urgencia: formData.nivel_urgencia,
                requiere_tecnico_externo: formData.requiere_tecnico_externo || false,
                nombre_tecnico: formData.nombre_tecnico || null,
                costo_mano_obra: formData.costo_mano_obra || 0,
                costo_materiales: formData.costo_materiales || 0,
                estado: formData.estado || 'Programado',
                id_usuario_registro: userId
            }
            
            if (modoEdicion && mantenimientoSeleccionado) {
                // Actualizar
                const datosUpdate = { ...datosInsert } as any
                if (formData.fecha_ejecucion) {
                    datosUpdate.fecha_ejecucion = formData.fecha_ejecucion
                }
                if (formData.descripcion_solucion) {
                    datosUpdate.descripcion_solucion = formData.descripcion_solucion
                }
                
                const { error: updateError } = await (supabase
                    .from('mantenimiento') as any)
                    .update(datosUpdate)
                    .eq('id_mantenimiento', mantenimientoSeleccionado.id_mantenimiento)
                
                if (updateError) {
                    throw updateError
                }
                
                setSuccessMessage('Mantenimiento actualizado correctamente')
            } else {
                // Crear
                const { error: insertError } = await supabase
                    .from('mantenimiento')
                    .insert(datosInsert)
                
                if (insertError) {
                    throw insertError
                }
                
                setSuccessMessage('Mantenimiento creado correctamente')
            }
            
            setTimeout(() => {
                setMostrarModal(false)
                setMostrarModalCrear(false)
                setModoEdicion(false)
                setMantenimientoSeleccionado(null)
                loadData()
            }, 1500)
            
        } catch (error: any) {
            console.error('Error al guardar:', error)
            setError(error.message || 'Error al guardar el mantenimiento')
        } finally {
            setGuardando(false)
        }
    }

    const handleCambiarEstado = async (id: number, nuevoEstado: string) => {
        try {
            const datosUpdate = {
                estado: nuevoEstado,
                ...(nuevoEstado === 'Completado' && {
                    fecha_ejecucion: new Date().toISOString().split('T')[0]
                })
            } as any
            
            const { error } = await (supabase
                .from('mantenimiento') as any)
                .update(datosUpdate)
                .eq('id_mantenimiento', id)
            
            if (error) {
                throw error
            }
            
            setSuccessMessage(`Estado cambiado a ${nuevoEstado}`)
            setTimeout(() => {
                setSuccessMessage(null)
                loadData()
            }, 1500)
            
        } catch (error: any) {
            console.error('Error al cambiar estado:', error)
            setError(error.message || 'Error al cambiar el estado')
            setTimeout(() => setError(null), 3000)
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
            case 'Completado':
                return { background: '#d1fae5', color: '#065f46' }
            case 'En_Proceso':
                return { background: '#fef3c7', color: '#92400e' }
            case 'Programado':
                return { background: '#dbeafe', color: '#1e40af' }
            case 'Cancelado':
                return { background: '#fee2e2', color: '#991b1b' }
            default:
                return { background: '#f3f4f6', color: '#1f2937' }
        }
    }

    const navItems = [
        { name: 'Dashboard', icon: LayoutDashboard, href: '/encargado/dashboard', active: false },
        { name: 'Inventario', icon: Package, href: '/encargado/inventario', active: false },
        { name: 'Mantenimiento', icon: Wrench, href: '/encargado/mantenimiento', active: true },
        { name: 'Cabañas', icon: Home, href: '/encargado/cabanas', active: false }
    ]

    const mantenimientosFiltrados = mantenimientos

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
                                    Gestión de Mantenimiento
                                </h1>
                                <p style={{
                                    fontSize: '0.9rem',
                                    color: '#64748b',
                                    margin: '4px 0 0 0'
                                }}>
                                    Administra los mantenimientos de las cabañas
                                </p>
                            </div>
                        </div>
                        <button
                            onClick={handleCrear}
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px',
                                padding: '10px 20px',
                                background: '#22c55e',
                                color: 'white',
                                border: 'none',
                                borderRadius: '8px',
                                cursor: 'pointer',
                                fontSize: '0.9rem',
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
                            <span>Nuevo Mantenimiento</span>
                        </button>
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
                                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                                gap: '16px',
                                marginBottom: '16px'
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
                                        <option value="Programado">Programado</option>
                                        <option value="En_Proceso">En Proceso</option>
                                        <option value="Completado">Completado</option>
                                        <option value="Cancelado">Cancelado</option>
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
                                        Urgencia
                                    </label>
                                    <select
                                        value={filtroUrgencia}
                                        onChange={(e) => setFiltroUrgencia(e.target.value)}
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
                                        <option value="Todas">Todas las urgencias</option>
                                        <option value="Critica">Crítica</option>
                                        <option value="Alta">Alta</option>
                                        <option value="Media">Media</option>
                                        <option value="Baja">Baja</option>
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
                                        Cabaña
                                    </label>
                                    <select
                                        value={filtroCabana}
                                        onChange={(e) => setFiltroCabana(e.target.value)}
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
                                        <option value="Todas">Todas las cabañas</option>
                                        {cabanas.map((cabana) => (
                                            <option key={cabana.id_cabana} value={cabana.id_cabana.toString()}>
                                                {cabana.nombre}
                                            </option>
                                        ))}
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
                                        Tipo
                                    </label>
                                    <select
                                        value={filtroTipo}
                                        onChange={(e) => setFiltroTipo(e.target.value)}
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
                                        <option value="Todos">Todos los tipos</option>
                                        <option value="Preventivo">Preventivo</option>
                                        <option value="Correctivo">Correctivo</option>
                                    </select>
                                </div>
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
                                        placeholder="Buscar por descripción, área, técnico, cabaña..."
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

                        {/* Tabla de Mantenimientos */}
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
                                <p style={{ marginTop: '16px', color: '#64748b' }}>Cargando mantenimientos...</p>
                            </div>
                        ) : (
                            <div style={{
                                background: 'rgba(255, 255, 255, 0.95)',
                                borderRadius: '16px',
                                padding: '24px',
                                boxShadow: '0 2px 10px rgba(0, 0, 0, 0.05)',
                                overflowX: 'auto'
                            }}>
                                {mantenimientosFiltrados.length === 0 ? (
                                    <div style={{
                                        padding: '48px',
                                        textAlign: 'center',
                                        color: '#94a3b8'
                                    }}>
                                        <Wrench size={48} style={{ marginBottom: '16px', opacity: 0.5 }} />
                                        <p style={{ margin: 0, fontSize: '1.1rem' }}>No se encontraron mantenimientos</p>
                                        <p style={{ margin: '8px 0 0 0', fontSize: '0.9rem' }}>Intenta ajustar los filtros o crear un nuevo mantenimiento</p>
                                    </div>
                                ) : (
                                    <table style={{
                                        width: '100%',
                                        borderCollapse: 'collapse'
                                    }}>
                                        <thead>
                                            <tr style={{
                                                borderBottom: '2px solid #e2e8f0'
                                            }}>
                                                <th style={{ padding: '12px', textAlign: 'left', fontSize: '0.85rem', fontWeight: 600, color: '#64748b' }}>ID</th>
                                                <th style={{ padding: '12px', textAlign: 'left', fontSize: '0.85rem', fontWeight: 600, color: '#64748b' }}>Cabaña</th>
                                                <th style={{ padding: '12px', textAlign: 'left', fontSize: '0.85rem', fontWeight: 600, color: '#64748b' }}>Tipo</th>
                                                <th style={{ padding: '12px', textAlign: 'left', fontSize: '0.85rem', fontWeight: 600, color: '#64748b' }}>Urgencia</th>
                                                <th style={{ padding: '12px', textAlign: 'left', fontSize: '0.85rem', fontWeight: 600, color: '#64748b' }}>Estado</th>
                                                <th style={{ padding: '12px', textAlign: 'left', fontSize: '0.85rem', fontWeight: 600, color: '#64748b' }}>Fecha Programada</th>
                                                <th style={{ padding: '12px', textAlign: 'left', fontSize: '0.85rem', fontWeight: 600, color: '#64748b' }}>Descripción</th>
                                                <th style={{ padding: '12px', textAlign: 'left', fontSize: '0.85rem', fontWeight: 600, color: '#64748b' }}>Costo Total</th>
                                                <th style={{ padding: '12px', textAlign: 'center', fontSize: '0.85rem', fontWeight: 600, color: '#64748b' }}>Acciones</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {mantenimientosFiltrados.map((mant, index) => (
                                                <tr
                                                    key={mant.id_mantenimiento || `mantenimiento-${index}`}
                                                    style={{
                                                        borderBottom: '1px solid #f1f5f9',
                                                        transition: 'background 0.2s ease'
                                                    }}
                                                    onMouseEnter={(e) => {
                                                        e.currentTarget.style.background = '#f8fafc'
                                                    }}
                                                    onMouseLeave={(e) => {
                                                        e.currentTarget.style.background = 'transparent'
                                                    }}
                                                >
                                                    <td style={{ padding: '16px', fontSize: '0.9rem', color: '#1e293b', fontFamily: 'monospace' }}>
                                                        #{mant.id_mantenimiento}
                                                    </td>
                                                    <td style={{ padding: '16px' }}>
                                                        <div>
                                                            <p style={{ margin: 0, fontWeight: 600, color: '#1e293b' }}>
                                                                {mant.cabana?.nombre || `Cabaña ${mant.id_cabana}`}
                                                            </p>
                                                            <p style={{ margin: '4px 0 0 0', fontSize: '0.85rem', color: '#64748b', fontFamily: 'monospace' }}>
                                                                {mant.cabana?.codigo_cabana}
                                                            </p>
                                                        </div>
                                                    </td>
                                                    <td style={{ padding: '16px', color: '#64748b' }}>
                                                        {mant.tipo_mantenimiento}
                                                    </td>
                                                    <td style={{ padding: '16px' }}>
                                                        <span style={{
                                                            display: 'inline-block',
                                                            padding: '4px 12px',
                                                            borderRadius: '6px',
                                                            fontSize: '0.85rem',
                                                            fontWeight: 500,
                                                            ...getUrgenciaColor(mant.nivel_urgencia)
                                                        }}>
                                                            {mant.nivel_urgencia}
                                                        </span>
                                                    </td>
                                                    <td style={{ padding: '16px' }}>
                                                        <span style={{
                                                            display: 'inline-block',
                                                            padding: '4px 12px',
                                                            borderRadius: '6px',
                                                            fontSize: '0.85rem',
                                                            fontWeight: 500,
                                                            ...getEstadoColor(mant.estado)
                                                        }}>
                                                            {mant.estado.replace('_', ' ')}
                                                        </span>
                                                    </td>
                                                    <td style={{ padding: '16px', color: '#64748b', fontSize: '0.9rem' }}>
                                                        {formatDate(mant.fecha_programada)}
                                                    </td>
                                                    <td style={{ padding: '16px', color: '#64748b', fontSize: '0.9rem', maxWidth: '300px' }}>
                                                        <p style={{ margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                            {mant.descripcion_problema || '-'}
                                                        </p>
                                                    </td>
                                                    <td style={{ padding: '16px', fontWeight: 600, color: '#1e293b' }}>
                                                        {formatCurrency(mant.costo_total)}
                                                    </td>
                                                    <td style={{ padding: '16px' }}>
                                                        <div style={{
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            justifyContent: 'center',
                                                            gap: '8px'
                                                        }}>
                                                            <button
                                                                onClick={() => handleVerDetalles(mant)}
                                                                style={{
                                                                    padding: '6px 12px',
                                                                    background: 'rgba(59, 130, 246, 0.1)',
                                                                    color: '#3b82f6',
                                                                    border: 'none',
                                                                    borderRadius: '6px',
                                                                    cursor: 'pointer',
                                                                    fontSize: '0.85rem',
                                                                    fontWeight: 500,
                                                                    display: 'flex',
                                                                    alignItems: 'center',
                                                                    gap: '4px'
                                                                }}
                                                            >
                                                                <Eye size={14} />
                                                                <span>Ver</span>
                                                            </button>
                                                            <button
                                                                onClick={() => handleEditar(mant)}
                                                                style={{
                                                                    padding: '6px 12px',
                                                                    background: 'rgba(34, 197, 94, 0.1)',
                                                                    color: '#22c55e',
                                                                    border: 'none',
                                                                    borderRadius: '6px',
                                                                    cursor: 'pointer',
                                                                    fontSize: '0.85rem',
                                                                    fontWeight: 500,
                                                                    display: 'flex',
                                                                    alignItems: 'center',
                                                                    gap: '4px'
                                                                }}
                                                            >
                                                                <Edit size={14} />
                                                                <span>Editar</span>
                                                            </button>
                                                            {mant.estado === 'Programado' && (
                                                                <button
                                                                    onClick={() => handleCambiarEstado(mant.id_mantenimiento, 'En_Proceso')}
                                                                    style={{
                                                                        padding: '6px 12px',
                                                                        background: 'rgba(245, 158, 11, 0.1)',
                                                                        color: '#f59e0b',
                                                                        border: 'none',
                                                                        borderRadius: '6px',
                                                                        cursor: 'pointer',
                                                                        fontSize: '0.85rem',
                                                                        fontWeight: 500,
                                                                        display: 'flex',
                                                                        alignItems: 'center',
                                                                        gap: '4px'
                                                                    }}
                                                                    title="Iniciar"
                                                                >
                                                                    <Play size={14} />
                                                                </button>
                                                            )}
                                                            {mant.estado === 'En_Proceso' && (
                                                                <button
                                                                    onClick={() => handleCambiarEstado(mant.id_mantenimiento, 'Completado')}
                                                                    style={{
                                                                        padding: '6px 12px',
                                                                        background: 'rgba(34, 197, 94, 0.1)',
                                                                        color: '#22c55e',
                                                                        border: 'none',
                                                                        borderRadius: '6px',
                                                                        cursor: 'pointer',
                                                                        fontSize: '0.85rem',
                                                                        fontWeight: 500,
                                                                        display: 'flex',
                                                                        alignItems: 'center',
                                                                        gap: '4px'
                                                                    }}
                                                                    title="Completar"
                                                                >
                                                                    <CheckCircle2 size={14} />
                                                                </button>
                                                            )}
                                                            {(mant.estado === 'Programado' || mant.estado === 'En_Proceso') && (
                                                                <button
                                                                    onClick={() => handleCambiarEstado(mant.id_mantenimiento, 'Cancelado')}
                                                                    style={{
                                                                        padding: '6px 12px',
                                                                        background: 'rgba(239, 68, 68, 0.1)',
                                                                        color: '#dc2626',
                                                                        border: 'none',
                                                                        borderRadius: '6px',
                                                                        cursor: 'pointer',
                                                                        fontSize: '0.85rem',
                                                                        fontWeight: 500,
                                                                        display: 'flex',
                                                                        alignItems: 'center',
                                                                        gap: '4px'
                                                                    }}
                                                                    title="Cancelar"
                                                                >
                                                                    <XCircle size={14} />
                                                                </button>
                                                            )}
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                )}
                            </div>
                        )}
                    </div>
                </main>
            </div>

            {/* Modal de Detalles/Edición */}
            {(mostrarModal || mostrarModalCrear) && (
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
                    if (!guardando) {
                        setMostrarModal(false)
                        setMostrarModalCrear(false)
                        setModoEdicion(false)
                        setMantenimientoSeleccionado(null)
                        setError(null)
                        setSuccessMessage(null)
                    }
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
                            <h2 style={{
                                fontSize: '1.5rem',
                                fontWeight: 700,
                                color: '#1e293b',
                                margin: 0
                            }}>
                                {mostrarModalCrear ? 'Nuevo Mantenimiento' : (modoEdicion ? 'Editar Mantenimiento' : 'Detalles del Mantenimiento')}
                            </h2>
                            <button
                                onClick={() => {
                                    setMostrarModal(false)
                                    setMostrarModalCrear(false)
                                    setModoEdicion(false)
                                    setMantenimientoSeleccionado(null)
                                    setError(null)
                                    setSuccessMessage(null)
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

                        {modoEdicion || mostrarModalCrear ? (
                            <form onSubmit={(e) => {
                                e.preventDefault()
                                handleGuardar()
                            }}>
                                <div style={{
                                    display: 'grid',
                                    gridTemplateColumns: 'repeat(2, 1fr)',
                                    gap: '16px',
                                    marginBottom: '16px'
                                }}>
                                    <div>
                                        <label style={{
                                            display: 'block',
                                            fontSize: '0.85rem',
                                            fontWeight: 600,
                                            color: '#64748b',
                                            marginBottom: '8px'
                                        }}>
                                            Cabaña *
                                        </label>
                                        <select
                                            value={formData.id_cabana || ''}
                                            onChange={(e) => setFormData({ ...formData, id_cabana: parseInt(e.target.value) })}
                                            required
                                            disabled={guardando}
                                            style={{
                                                width: '100%',
                                                padding: '10px 12px',
                                                border: '1px solid #e2e8f0',
                                                borderRadius: '8px',
                                                fontSize: '0.9rem',
                                                background: guardando ? '#f1f5f9' : 'white',
                                                cursor: guardando ? 'not-allowed' : 'pointer'
                                            }}
                                        >
                                            <option value="">Selecciona una cabaña</option>
                                            {cabanas.map((cabana) => (
                                                <option key={cabana.id_cabana} value={cabana.id_cabana}>
                                                    {cabana.nombre} ({cabana.codigo_cabana})
                                                </option>
                                            ))}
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
                                            Tipo *
                                        </label>
                                        <select
                                            value={formData.tipo_mantenimiento || 'Preventivo'}
                                            onChange={(e) => setFormData({ ...formData, tipo_mantenimiento: e.target.value as 'Preventivo' | 'Correctivo' })}
                                            required
                                            disabled={guardando}
                                            style={{
                                                width: '100%',
                                                padding: '10px 12px',
                                                border: '1px solid #e2e8f0',
                                                borderRadius: '8px',
                                                fontSize: '0.9rem',
                                                background: guardando ? '#f1f5f9' : 'white',
                                                cursor: guardando ? 'not-allowed' : 'pointer'
                                            }}
                                        >
                                            <option value="Preventivo">Preventivo</option>
                                            <option value="Correctivo">Correctivo</option>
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
                                            Fecha Programada *
                                        </label>
                                        <input
                                            type="date"
                                            value={formData.fecha_programada || ''}
                                            onChange={(e) => setFormData({ ...formData, fecha_programada: e.target.value })}
                                            required
                                            disabled={guardando}
                                            style={{
                                                width: '100%',
                                                padding: '10px 12px',
                                                border: '1px solid #e2e8f0',
                                                borderRadius: '8px',
                                                fontSize: '0.9rem',
                                                background: guardando ? '#f1f5f9' : 'white'
                                            }}
                                        />
                                    </div>

                                    <div>
                                        <label style={{
                                            display: 'block',
                                            fontSize: '0.85rem',
                                            fontWeight: 600,
                                            color: '#64748b',
                                            marginBottom: '8px'
                                        }}>
                                            Nivel de Urgencia *
                                        </label>
                                        <select
                                            value={formData.nivel_urgencia || 'Media'}
                                            onChange={(e) => setFormData({ ...formData, nivel_urgencia: e.target.value as 'Baja' | 'Media' | 'Alta' | 'Critica' })}
                                            required
                                            disabled={guardando}
                                            style={{
                                                width: '100%',
                                                padding: '10px 12px',
                                                border: '1px solid #e2e8f0',
                                                borderRadius: '8px',
                                                fontSize: '0.9rem',
                                                background: guardando ? '#f1f5f9' : 'white',
                                                cursor: guardando ? 'not-allowed' : 'pointer'
                                            }}
                                        >
                                            <option value="Baja">Baja</option>
                                            <option value="Media">Media</option>
                                            <option value="Alta">Alta</option>
                                            <option value="Critica">Crítica</option>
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
                                            Estado
                                        </label>
                                        <select
                                            value={formData.estado || 'Programado'}
                                            onChange={(e) => setFormData({ ...formData, estado: e.target.value as 'Programado' | 'En_Proceso' | 'Completado' | 'Cancelado' })}
                                            disabled={guardando}
                                            style={{
                                                width: '100%',
                                                padding: '10px 12px',
                                                border: '1px solid #e2e8f0',
                                                borderRadius: '8px',
                                                fontSize: '0.9rem',
                                                background: guardando ? '#f1f5f9' : 'white',
                                                cursor: guardando ? 'not-allowed' : 'pointer'
                                            }}
                                        >
                                            <option value="Programado">Programado</option>
                                            <option value="En_Proceso">En Proceso</option>
                                            <option value="Completado">Completado</option>
                                            <option value="Cancelado">Cancelado</option>
                                        </select>
                                    </div>

                                    {formData.estado === 'Completado' && (
                                        <div>
                                            <label style={{
                                                display: 'block',
                                                fontSize: '0.85rem',
                                                fontWeight: 600,
                                                color: '#64748b',
                                                marginBottom: '8px'
                                            }}>
                                                Fecha de Ejecución
                                            </label>
                                            <input
                                                type="date"
                                                value={formData.fecha_ejecucion || ''}
                                                onChange={(e) => setFormData({ ...formData, fecha_ejecucion: e.target.value })}
                                                disabled={guardando}
                                                style={{
                                                    width: '100%',
                                                    padding: '10px 12px',
                                                    border: '1px solid #e2e8f0',
                                                    borderRadius: '8px',
                                                    fontSize: '0.9rem',
                                                    background: guardando ? '#f1f5f9' : 'white'
                                                }}
                                            />
                                        </div>
                                    )}

                                    <div>
                                        <label style={{
                                            display: 'block',
                                            fontSize: '0.85rem',
                                            fontWeight: 600,
                                            color: '#64748b',
                                            marginBottom: '8px'
                                        }}>
                                            Área Afectada
                                        </label>
                                        <input
                                            type="text"
                                            value={formData.area_afectada || ''}
                                            onChange={(e) => setFormData({ ...formData, area_afectada: e.target.value })}
                                            placeholder="Ej: Cocina, Baño, Sala..."
                                            disabled={guardando}
                                            style={{
                                                width: '100%',
                                                padding: '10px 12px',
                                                border: '1px solid #e2e8f0',
                                                borderRadius: '8px',
                                                fontSize: '0.9rem',
                                                background: guardando ? '#f1f5f9' : 'white'
                                            }}
                                        />
                                    </div>

                                    <div style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '8px',
                                        marginTop: '24px'
                                    }}>
                                        <input
                                            type="checkbox"
                                            checked={formData.requiere_tecnico_externo || false}
                                            onChange={(e) => setFormData({ ...formData, requiere_tecnico_externo: e.target.checked })}
                                            disabled={guardando}
                                            style={{
                                                width: '18px',
                                                height: '18px',
                                                cursor: guardando ? 'not-allowed' : 'pointer'
                                            }}
                                        />
                                        <label style={{
                                            fontSize: '0.9rem',
                                            color: '#1e293b',
                                            cursor: guardando ? 'not-allowed' : 'pointer'
                                        }}>
                                            Requiere técnico externo
                                        </label>
                                    </div>

                                    {formData.requiere_tecnico_externo && (
                                        <div>
                                            <label style={{
                                                display: 'block',
                                                fontSize: '0.85rem',
                                                fontWeight: 600,
                                                color: '#64748b',
                                                marginBottom: '8px'
                                            }}>
                                                Nombre del Técnico
                                            </label>
                                            <input
                                                type="text"
                                                value={formData.nombre_tecnico || ''}
                                                onChange={(e) => setFormData({ ...formData, nombre_tecnico: e.target.value })}
                                                placeholder="Nombre del técnico"
                                                disabled={guardando}
                                                style={{
                                                    width: '100%',
                                                    padding: '10px 12px',
                                                    border: '1px solid #e2e8f0',
                                                    borderRadius: '8px',
                                                    fontSize: '0.9rem',
                                                    background: guardando ? '#f1f5f9' : 'white'
                                                }}
                                            />
                                        </div>
                                    )}

                                    <div>
                                        <label style={{
                                            display: 'block',
                                            fontSize: '0.85rem',
                                            fontWeight: 600,
                                            color: '#64748b',
                                            marginBottom: '8px'
                                        }}>
                                            Costo Mano de Obra
                                        </label>
                                        <input
                                            type="number"
                                            min="0"
                                            step="0.01"
                                            value={formData.costo_mano_obra || 0}
                                            onChange={(e) => setFormData({ ...formData, costo_mano_obra: parseFloat(e.target.value) || 0 })}
                                            disabled={guardando}
                                            style={{
                                                width: '100%',
                                                padding: '10px 12px',
                                                border: '1px solid #e2e8f0',
                                                borderRadius: '8px',
                                                fontSize: '0.9rem',
                                                background: guardando ? '#f1f5f9' : 'white'
                                            }}
                                        />
                                    </div>

                                    <div>
                                        <label style={{
                                            display: 'block',
                                            fontSize: '0.85rem',
                                            fontWeight: 600,
                                            color: '#64748b',
                                            marginBottom: '8px'
                                        }}>
                                            Costo Materiales
                                        </label>
                                        <input
                                            type="number"
                                            min="0"
                                            step="0.01"
                                            value={formData.costo_materiales || 0}
                                            onChange={(e) => setFormData({ ...formData, costo_materiales: parseFloat(e.target.value) || 0 })}
                                            disabled={guardando}
                                            style={{
                                                width: '100%',
                                                padding: '10px 12px',
                                                border: '1px solid #e2e8f0',
                                                borderRadius: '8px',
                                                fontSize: '0.9rem',
                                                background: guardando ? '#f1f5f9' : 'white'
                                            }}
                                        />
                                    </div>
                                </div>

                                <div style={{ marginBottom: '16px' }}>
                                    <label style={{
                                        display: 'block',
                                        fontSize: '0.85rem',
                                        fontWeight: 600,
                                        color: '#64748b',
                                        marginBottom: '8px'
                                    }}>
                                        Descripción del Problema
                                    </label>
                                    <textarea
                                        value={formData.descripcion_problema || ''}
                                        onChange={(e) => setFormData({ ...formData, descripcion_problema: e.target.value })}
                                        placeholder="Describe el problema o la tarea de mantenimiento..."
                                        rows={4}
                                        disabled={guardando}
                                        style={{
                                            width: '100%',
                                            padding: '10px 12px',
                                            border: '1px solid #e2e8f0',
                                            borderRadius: '8px',
                                            fontSize: '0.9rem',
                                            background: guardando ? '#f1f5f9' : 'white',
                                            resize: 'vertical',
                                            fontFamily: 'inherit'
                                        }}
                                    />
                                </div>

                                {formData.estado === 'Completado' && (
                                    <div style={{ marginBottom: '16px' }}>
                                        <label style={{
                                            display: 'block',
                                            fontSize: '0.85rem',
                                            fontWeight: 600,
                                            color: '#64748b',
                                            marginBottom: '8px'
                                        }}>
                                            Descripción de la Solución
                                        </label>
                                        <textarea
                                            value={formData.descripcion_solucion || ''}
                                            onChange={(e) => setFormData({ ...formData, descripcion_solucion: e.target.value })}
                                            placeholder="Describe la solución aplicada..."
                                            rows={4}
                                            disabled={guardando}
                                            style={{
                                                width: '100%',
                                                padding: '10px 12px',
                                                border: '1px solid #e2e8f0',
                                                borderRadius: '8px',
                                                fontSize: '0.9rem',
                                                background: guardando ? '#f1f5f9' : 'white',
                                                resize: 'vertical',
                                                fontFamily: 'inherit'
                                            }}
                                        />
                                    </div>
                                )}

                                <div style={{
                                    display: 'flex',
                                    gap: '12px',
                                    justifyContent: 'flex-end',
                                    marginTop: '24px'
                                }}>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setMostrarModal(false)
                                            setMostrarModalCrear(false)
                                            setModoEdicion(false)
                                            setMantenimientoSeleccionado(null)
                                            setError(null)
                                            setSuccessMessage(null)
                                        }}
                                        disabled={guardando}
                                        style={{
                                            padding: '10px 20px',
                                            background: '#f1f5f9',
                                            color: '#64748b',
                                            border: 'none',
                                            borderRadius: '8px',
                                            cursor: guardando ? 'not-allowed' : 'pointer',
                                            fontSize: '0.9rem',
                                            fontWeight: 500
                                        }}
                                    >
                                        Cancelar
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={guardando}
                                        style={{
                                            padding: '10px 20px',
                                            background: guardando ? '#94a3b8' : '#22c55e',
                                            color: 'white',
                                            border: 'none',
                                            borderRadius: '8px',
                                            cursor: guardando ? 'not-allowed' : 'pointer',
                                            fontSize: '0.9rem',
                                            fontWeight: 600,
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '8px'
                                        }}
                                    >
                                        {guardando ? (
                                            <>
                                                <div style={{
                                                    width: '16px',
                                                    height: '16px',
                                                    border: '2px solid white',
                                                    borderTopColor: 'transparent',
                                                    borderRadius: '50%',
                                                    animation: 'spin 1s linear infinite'
                                                }} />
                                                <span>Guardando...</span>
                                            </>
                                        ) : (
                                            <>
                                                <Save size={18} />
                                                <span>Guardar</span>
                                            </>
                                        )}
                                    </button>
                                </div>
                            </form>
                        ) : (
                            <div>
                                {mantenimientoSeleccionado && (
                                    <>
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
                                                    ID
                                                </p>
                                                <p style={{
                                                    fontSize: '1rem',
                                                    fontWeight: 600,
                                                    color: '#1e293b',
                                                    margin: 0,
                                                    fontFamily: 'monospace'
                                                }}>
                                                    #{mantenimientoSeleccionado.id_mantenimiento}
                                                </p>
                                            </div>

                                            <div>
                                                <p style={{
                                                    fontSize: '0.85rem',
                                                    color: '#64748b',
                                                    margin: '0 0 4px 0'
                                                }}>
                                                    Cabaña
                                                </p>
                                                <p style={{
                                                    fontSize: '1rem',
                                                    fontWeight: 600,
                                                    color: '#1e293b',
                                                    margin: 0
                                                }}>
                                                    {mantenimientoSeleccionado.cabana?.nombre || `Cabaña ${mantenimientoSeleccionado.id_cabana}`}
                                                </p>
                                                <p style={{
                                                    fontSize: '0.85rem',
                                                    color: '#64748b',
                                                    margin: '4px 0 0 0',
                                                    fontFamily: 'monospace'
                                                }}>
                                                    {mantenimientoSeleccionado.cabana?.codigo_cabana}
                                                </p>
                                            </div>

                                            <div>
                                                <p style={{
                                                    fontSize: '0.85rem',
                                                    color: '#64748b',
                                                    margin: '0 0 4px 0'
                                                }}>
                                                    Tipo
                                                </p>
                                                <p style={{
                                                    fontSize: '1rem',
                                                    fontWeight: 600,
                                                    color: '#1e293b',
                                                    margin: 0
                                                }}>
                                                    {mantenimientoSeleccionado.tipo_mantenimiento}
                                                </p>
                                            </div>

                                            <div>
                                                <p style={{
                                                    fontSize: '0.85rem',
                                                    color: '#64748b',
                                                    margin: '0 0 4px 0'
                                                }}>
                                                    Urgencia
                                                </p>
                                                <span style={{
                                                    display: 'inline-block',
                                                    padding: '4px 12px',
                                                    borderRadius: '6px',
                                                    fontSize: '0.9rem',
                                                    fontWeight: 500,
                                                    ...getUrgenciaColor(mantenimientoSeleccionado.nivel_urgencia)
                                                }}>
                                                    {mantenimientoSeleccionado.nivel_urgencia}
                                                </span>
                                            </div>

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
                                                    ...getEstadoColor(mantenimientoSeleccionado.estado)
                                                }}>
                                                    {mantenimientoSeleccionado.estado.replace('_', ' ')}
                                                </span>
                                            </div>

                                            <div>
                                                <p style={{
                                                    fontSize: '0.85rem',
                                                    color: '#64748b',
                                                    margin: '0 0 4px 0'
                                                }}>
                                                    Fecha Programada
                                                </p>
                                                <p style={{
                                                    fontSize: '1rem',
                                                    fontWeight: 600,
                                                    color: '#1e293b',
                                                    margin: 0
                                                }}>
                                                    {formatDate(mantenimientoSeleccionado.fecha_programada)}
                                                </p>
                                            </div>

                                            {mantenimientoSeleccionado.fecha_ejecucion && (
                                                <div>
                                                    <p style={{
                                                        fontSize: '0.85rem',
                                                        color: '#64748b',
                                                        margin: '0 0 4px 0'
                                                    }}>
                                                        Fecha de Ejecución
                                                    </p>
                                                    <p style={{
                                                        fontSize: '1rem',
                                                        fontWeight: 600,
                                                        color: '#1e293b',
                                                        margin: 0
                                                    }}>
                                                        {formatDate(mantenimientoSeleccionado.fecha_ejecucion)}
                                                    </p>
                                                </div>
                                            )}

                                            {mantenimientoSeleccionado.area_afectada && (
                                                <div>
                                                    <p style={{
                                                        fontSize: '0.85rem',
                                                        color: '#64748b',
                                                        margin: '0 0 4px 0'
                                                    }}>
                                                        Área Afectada
                                                    </p>
                                                    <p style={{
                                                        fontSize: '1rem',
                                                        fontWeight: 600,
                                                        color: '#1e293b',
                                                        margin: 0
                                                    }}>
                                                        {mantenimientoSeleccionado.area_afectada}
                                                    </p>
                                                </div>
                                            )}

                                            {mantenimientoSeleccionado.requiere_tecnico_externo && mantenimientoSeleccionado.nombre_tecnico && (
                                                <div>
                                                    <p style={{
                                                        fontSize: '0.85rem',
                                                        color: '#64748b',
                                                        margin: '0 0 4px 0'
                                                    }}>
                                                        Técnico
                                                    </p>
                                                    <p style={{
                                                        fontSize: '1rem',
                                                        fontWeight: 600,
                                                        color: '#1e293b',
                                                        margin: 0
                                                    }}>
                                                        {mantenimientoSeleccionado.nombre_tecnico}
                                                    </p>
                                                </div>
                                            )}

                                            <div>
                                                <p style={{
                                                    fontSize: '0.85rem',
                                                    color: '#64748b',
                                                    margin: '0 0 4px 0'
                                                }}>
                                                    Costo Total
                                                </p>
                                                <p style={{
                                                    fontSize: '1.25rem',
                                                    fontWeight: 700,
                                                    color: '#1e293b',
                                                    margin: 0
                                                }}>
                                                    {formatCurrency(mantenimientoSeleccionado.costo_total)}
                                                </p>
                                                <div style={{
                                                    display: 'flex',
                                                    gap: '16px',
                                                    marginTop: '4px',
                                                    fontSize: '0.85rem',
                                                    color: '#64748b'
                                                }}>
                                                    <span>Mano obra: {formatCurrency(mantenimientoSeleccionado.costo_mano_obra)}</span>
                                                    <span>Materiales: {formatCurrency(mantenimientoSeleccionado.costo_materiales)}</span>
                                                </div>
                                            </div>
                                        </div>

                                        {mantenimientoSeleccionado.descripcion_problema && (
                                            <div style={{ marginBottom: '16px' }}>
                                                <p style={{
                                                    fontSize: '0.85rem',
                                                    color: '#64748b',
                                                    margin: '0 0 8px 0',
                                                    fontWeight: 600
                                                }}>
                                                    Descripción del Problema
                                                </p>
                                                <p style={{
                                                    fontSize: '0.95rem',
                                                    color: '#1e293b',
                                                    margin: 0,
                                                    lineHeight: '1.6',
                                                    whiteSpace: 'pre-wrap'
                                                }}>
                                                    {mantenimientoSeleccionado.descripcion_problema}
                                                </p>
                                            </div>
                                        )}

                                        {mantenimientoSeleccionado.descripcion_solucion && (
                                            <div style={{ marginBottom: '16px' }}>
                                                <p style={{
                                                    fontSize: '0.85rem',
                                                    color: '#64748b',
                                                    margin: '0 0 8px 0',
                                                    fontWeight: 600
                                                }}>
                                                    Descripción de la Solución
                                                </p>
                                                <p style={{
                                                    fontSize: '0.95rem',
                                                    color: '#1e293b',
                                                    margin: 0,
                                                    lineHeight: '1.6',
                                                    whiteSpace: 'pre-wrap'
                                                }}>
                                                    {mantenimientoSeleccionado.descripcion_solucion}
                                                </p>
                                            </div>
                                        )}

                                        <div style={{
                                            display: 'flex',
                                            gap: '12px',
                                            justifyContent: 'flex-end',
                                            marginTop: '24px'
                                        }}>
                                            <button
                                                onClick={() => handleEditar(mantenimientoSeleccionado)}
                                                style={{
                                                    padding: '10px 20px',
                                                    background: '#22c55e',
                                                    color: 'white',
                                                    border: 'none',
                                                    borderRadius: '8px',
                                                    cursor: 'pointer',
                                                    fontSize: '0.9rem',
                                                    fontWeight: 600,
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    gap: '8px'
                                                }}
                                            >
                                                <Edit size={18} />
                                                <span>Editar</span>
                                            </button>
                                        </div>
                                    </>
                                )}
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

