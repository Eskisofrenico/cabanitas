'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { createClient } from '@/lib/supabase/client'
import { formatCurrency, formatDate, formatDateTime, calcularNoches } from '@/lib/utils'
import {
    Home,
    Calendar,
    Users,
    DollarSign,
    Eye,
    X,
    LogOut,
    Search,
    Filter,
    CheckCircle,
    Clock,
    XCircle,
    AlertCircle,
    MapPin,
    Phone,
    Mail
} from 'lucide-react'

interface Reserva {
    id_reserva: number
    codigo_reserva: string
    id_cliente: number
    id_cabana: number
    fecha_entrada: string
    fecha_salida: string
    cantidad_personas: number
    monto_total: number
    monto_pagado: number
    estado_reserva: 'Pendiente' | 'Confirmada' | 'En_Curso' | 'Finalizada' | 'Cancelada'
    fecha_registro: string
    fecha_confirmacion: string | null
    observaciones: string | null
    id_usuario_registro: number
}

interface Cabana {
    id_cabana: number
    nombre: string
    codigo_cabana: string
    descripcion: string | null
    capacidad_personas: number
    numero_dormitorios: number
    numero_banos: number
}

interface ActividadReserva {
    id_reserva_actividad: number
    id_actividad: number
    cantidad_personas: number
    fecha_programada: string
    costo_total: number
    estado: string
    actividad: {
        nombre_actividad: string
        costo_por_persona: number
    }
}

interface Cliente {
    id_cliente: number
    nombre: string
    email: string
    telefono: string
    direccion: string
}

export default function ClienteReservasPage() {
    const router = useRouter()
    const supabase = createClient()
    
    const [loading, setLoading] = useState(true)
    const [cliente, setCliente] = useState<Cliente | null>(null)
    const [reservas, setReservas] = useState<Reserva[]>([])
    const [cabanas, setCabanas] = useState<Map<number, Cabana>>(new Map())
    const [actividadesPorReserva, setActividadesPorReserva] = useState<Map<number, ActividadReserva[]>>(new Map())
    
    // Filtros
    const [filtroEstado, setFiltroEstado] = useState<string>('Todos')
    const [busqueda, setBusqueda] = useState('')
    
    // Modal
    const [reservaSeleccionada, setReservaSeleccionada] = useState<Reserva | null>(null)
    const [mostrarModal, setMostrarModal] = useState(false)

    useEffect(() => {
        checkAuth()
    }, [])

    useEffect(() => {
        if (cliente) {
            loadData()
        }
    }, [cliente, filtroEstado, busqueda])

    const checkAuth = async () => {
        const { data: { user }, error: userError } = await supabase.auth.getUser()
        if (userError || !user) {
            router.push('/login')
            return
        }
        
        // Verificar que NO sea admin o encargado (manejar error silenciosamente si no existe)
        const { data: usuarioData, error: usuarioError } = await supabase
            .from('usuario')
            .select('rol, estado')
            .eq('auth_user_id', user.id)
            .maybeSingle()
        
        // Si hay datos de usuario y no es error, es admin/encargado
        if (usuarioData && !usuarioError) {
            // Es usuario del sistema, redirigir según rol
            if ((usuarioData as any).rol === 'Administrador') {
                router.push('/admin/dashboard')
                return
            } else if ((usuarioData as any).rol === 'Encargado_Cabanas') {
                router.push('/encargado/dashboard')
                return
            }
        }
        
        // Es cliente, obtener datos del cliente usando el email del JWT
        if (!user.email) {
            alert('No se pudo obtener tu email. Por favor, contacta con soporte.')
            router.push('/login')
            return
        }
        
        // Intentar obtener el cliente usando el email
        const { data: clienteData, error: clienteError } = await supabase
            .from('cliente')
            .select('id_cliente, nombre, email, telefono, direccion')
            .eq('email', user.email)
            .maybeSingle()
        
        if (clienteError) {
            console.error('Error al obtener cliente:', clienteError)
            // Si es un error 406, puede ser un problema de RLS
            if (clienteError.code === 'PGRST116' || clienteError.message?.includes('406')) {
                alert('Error de permisos. Por favor, verifica que tu cuenta esté correctamente configurada.')
            } else {
                alert('Error al cargar tu información: ' + clienteError.message)
            }
            router.push('/login')
            return
        }
        
        if (!clienteData) {
            // El usuario está autenticado pero no tiene registro en cliente
            // Redirigir al registro para completar el perfil
            console.log('Usuario autenticado pero sin registro en cliente, redirigiendo a registro...')
            router.push('/registro?completeProfile=true')
            return
        }
        
        setCliente(clienteData as Cliente)
    }

    const loadData = async () => {
        if (!cliente) return

        try {
            setLoading(true)
            
            // Cargar reservas del cliente
            let query = supabase
                .from('reserva')
                .select('*')
                .eq('id_cliente', cliente.id_cliente)
                .order('fecha_registro', { ascending: false })
            
            if (filtroEstado !== 'Todos') {
                query = query.eq('estado_reserva', filtroEstado)
            }
            
            const { data: reservasData, error: reservasError } = await query
            
            if (reservasError) throw reservasError
            
            let reservasFiltradas = reservasData || []
            
            // Aplicar búsqueda
            if (busqueda) {
                const busquedaLower = busqueda.toLowerCase()
                reservasFiltradas = reservasFiltradas.filter((r: any) => 
                    r.codigo_reserva.toLowerCase().includes(busquedaLower)
                )
            }
            
            setReservas(reservasFiltradas as Reserva[])
            
            // Cargar cabañas
            const idsCabanas = [...new Set(reservasFiltradas.map((r: any) => r.id_cabana))]
            if (idsCabanas.length > 0) {
                const { data: cabanasData, error: cabanasError } = await supabase
                    .from('cabana')
                    .select('id_cabana, nombre, codigo_cabana, descripcion, capacidad_personas, numero_dormitorios, numero_banos')
                    .in('id_cabana', idsCabanas)
                
                if (!cabanasError && cabanasData) {
                    const cabanasMap = new Map<number, Cabana>()
                    cabanasData.forEach((c: any) => {
                        cabanasMap.set(c.id_cabana, c as Cabana)
                    })
                    setCabanas(cabanasMap)
                }
            }
            
            // Cargar actividades por reserva
            const idsReservas = reservasFiltradas.map((r: any) => r.id_reserva)
            if (idsReservas.length > 0) {
                const { data: actividadesData, error: actividadesError } = await supabase
                    .from('reserva_actividad')
                    .select(`
                        id_reserva_actividad,
                        id_reserva,
                        id_actividad,
                        cantidad_personas,
                        fecha_programada,
                        costo_total,
                        estado,
                        actividad:actividad_recreativa(nombre_actividad, costo_por_persona)
                    `)
                    .in('id_reserva', idsReservas)
                
                if (!actividadesError && actividadesData) {
                    const actividadesMap = new Map<number, ActividadReserva[]>()
                    actividadesData.forEach((ra: any) => {
                        const reservaId = ra.id_reserva
                        if (!actividadesMap.has(reservaId)) {
                            actividadesMap.set(reservaId, [])
                        }
                        actividadesMap.get(reservaId)!.push({
                            id_reserva_actividad: ra.id_reserva_actividad,
                            id_actividad: ra.id_actividad,
                            cantidad_personas: ra.cantidad_personas,
                            fecha_programada: ra.fecha_programada,
                            costo_total: ra.costo_total,
                            estado: ra.estado,
                            actividad: {
                                nombre_actividad: ra.actividad?.nombre_actividad || 'Actividad',
                                costo_por_persona: ra.actividad?.costo_por_persona || 0
                            }
                        })
                    })
                    setActividadesPorReserva(actividadesMap)
                }
            }
            
        } catch (error) {
            console.error('Error al cargar datos:', error)
        } finally {
            setLoading(false)
        }
    }

    const handleAbrirModal = (reserva: Reserva) => {
        setReservaSeleccionada(reserva)
        setMostrarModal(true)
    }

    const handleCerrarModal = () => {
        setMostrarModal(false)
        setReservaSeleccionada(null)
    }

    const handleLogout = async () => {
        await supabase.auth.signOut()
        router.push('/')
    }

    const getEstadoColor = (estado: string): React.CSSProperties => {
        switch (estado) {
            case 'Pendiente':
                return { background: '#fef3c7', color: '#d97706' }
            case 'Confirmada':
                return { background: '#dcfce7', color: '#16a34a' }
            case 'En_Curso':
                return { background: '#bfdbfe', color: '#2563eb' }
            case 'Finalizada':
                return { background: '#e5e7eb', color: '#4b5563' }
            case 'Cancelada':
                return { background: '#fee2e2', color: '#dc2626' }
            default:
                return { background: '#e5e7eb', color: '#4b5563' }
        }
    }

    const getEstadoIcon = (estado: string) => {
        switch (estado) {
            case 'Pendiente':
                return <Clock size={16} />
            case 'Confirmada':
                return <CheckCircle size={16} />
            case 'En_Curso':
                return <AlertCircle size={16} />
            case 'Finalizada':
                return <CheckCircle size={16} />
            case 'Cancelada':
                return <XCircle size={16} />
            default:
                return <Clock size={16} />
        }
    }

    const getImagenCabana = (nombre: string): string => {
        const nombreLower = nombre.toLowerCase()
        if (nombreLower.includes('roble')) return '/cabanas/EL_ROBLE.jpg'
        if (nombreLower.includes('coihue')) return '/cabanas/LOS_COIHUES.jpg'
        if (nombreLower.includes('pinar')) return '/cabanas/ALTO_PINAR.jpg'
        return '/cabanas/EL_ROBLE.jpg'
    }

    if (loading || !cliente) {
        return (
            <div style={{
                minHeight: '100vh',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'linear-gradient(135deg, #f8fafc 0%, #f1f5f9 50%, #e2e8f0 100%)'
            }}>
                <div style={{ textAlign: 'center' }}>
                    <div style={{
                        display: 'inline-block',
                        width: '40px',
                        height: '40px',
                        border: '4px solid #e2e8f0',
                        borderTopColor: '#22c55e',
                        borderRadius: '50%',
                        animation: 'spin 1s linear infinite'
                    }} />
                    <p style={{ marginTop: '16px', color: '#64748b' }}>Cargando tus reservas...</p>
                </div>
            </div>
        )
    }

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
                background: 'radial-gradient(circle, rgba(34, 197, 94, 0.1) 0%, transparent 70%)',
                borderRadius: '50%',
                filter: 'blur(80px)',
                top: '-100px',
                left: '-100px',
            }} />
            <div style={{
                position: 'absolute',
                width: '600px',
                height: '600px',
                background: 'radial-gradient(circle, rgba(34, 197, 94, 0.1) 0%, transparent 70%)',
                borderRadius: '50%',
                filter: 'blur(80px)',
                bottom: '-150px',
                right: '-150px',
            }} />

            {/* Navbar */}
            <nav style={{
                background: 'rgba(255, 255, 255, 0.95)',
                backdropFilter: 'blur(20px)',
                borderBottom: '1px solid rgba(226, 232, 240, 0.8)',
                padding: '16px 32px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                boxShadow: '0 2px 10px rgba(0, 0, 0, 0.05)',
                position: 'relative',
                zIndex: 10
            }}>
                <Link href="/" style={{
                    fontSize: '1.5rem',
                    fontWeight: 800,
                    color: '#1e293b',
                    textDecoration: 'none'
                }}>
                    Las Cabañitas
                </Link>
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                    <span style={{
                        fontSize: '0.9rem',
                        color: '#64748b'
                    }}>
                        {cliente.nombre}
                    </span>
                    <button
                        onClick={handleLogout}
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            padding: '8px 16px',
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
                        <LogOut size={16} />
                        <span>Cerrar Sesión</span>
                    </button>
                </div>
            </nav>

            {/* Main Content */}
            <main style={{
                padding: '32px',
                maxWidth: '1200px',
                margin: '0 auto',
                position: 'relative',
                zIndex: 1
            }}>
                {/* Header */}
                <div style={{
                    marginBottom: '32px'
                }}>
                    <h1 style={{
                        fontSize: '2rem',
                        fontWeight: 700,
                        color: '#1e293b',
                        margin: '0 0 8px 0'
                    }}>
                        Mis Reservas
                    </h1>
                    <p style={{
                        fontSize: '1rem',
                        color: '#64748b',
                        margin: 0
                    }}>
                        Gestiona y revisa todas tus reservas
                    </p>
                </div>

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
                        gap: '16px'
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
                                placeholder="Buscar por código..."
                                value={busqueda}
                                onChange={(e) => setBusqueda(e.target.value)}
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
                            <option value="Pendiente">Pendiente</option>
                            <option value="Confirmada">Confirmada</option>
                            <option value="En_Curso">En Curso</option>
                            <option value="Finalizada">Finalizada</option>
                            <option value="Cancelada">Cancelada</option>
                        </select>
                    </div>
                    <p style={{
                        fontSize: '0.9rem',
                        color: '#64748b',
                        margin: '16px 0 0 0'
                    }}>
                        {reservas.length} reserva{reservas.length !== 1 ? 's' : ''} encontrada{reservas.length !== 1 ? 's' : ''}
                    </p>
                </div>

                {/* Lista de Reservas */}
                {reservas.length === 0 ? (
                    <div style={{
                        background: 'rgba(255, 255, 255, 0.95)',
                        borderRadius: '16px',
                        padding: '48px',
                        textAlign: 'center',
                        boxShadow: '0 2px 10px rgba(0, 0, 0, 0.05)'
                    }}>
                        <Calendar size={48} color="#94a3b8" style={{ marginBottom: '16px' }} />
                        <h3 style={{
                            fontSize: '1.25rem',
                            fontWeight: 600,
                            color: '#1e293b',
                            margin: '0 0 8px 0'
                        }}>
                            No tienes reservas
                        </h3>
                        <p style={{
                            fontSize: '0.9rem',
                            color: '#64748b',
                            margin: '0 0 24px 0'
                        }}>
                            {filtroEstado !== 'Todos' || busqueda
                                ? 'No se encontraron reservas con los filtros seleccionados'
                                : 'Comienza a explorar nuestras cabañas y realiza tu primera reserva'
                            }
                        </p>
                        {filtroEstado === 'Todos' && !busqueda && (
                            <Link href="/" style={{
                                display: 'inline-block',
                                padding: '12px 24px',
                                background: '#22c55e',
                                color: 'white',
                                borderRadius: '8px',
                                textDecoration: 'none',
                                fontSize: '0.95rem',
                                fontWeight: 600,
                                transition: 'all 0.2s ease'
                            }}>
                                Ver Cabañas Disponibles
                            </Link>
                        )}
                    </div>
                ) : (
                    <div style={{
                        display: 'grid',
                        gap: '24px'
                    }}>
                        {reservas.map((reserva) => {
                            const cabana = cabanas.get(reserva.id_cabana)
                            const actividades = actividadesPorReserva.get(reserva.id_reserva) || []
                            const noches = calcularNoches(reserva.fecha_entrada, reserva.fecha_salida)
                            
                            return (
                                <div
                                    key={reserva.id_reserva}
                                    style={{
                                        background: 'rgba(255, 255, 255, 0.95)',
                                        borderRadius: '16px',
                                        overflow: 'hidden',
                                        boxShadow: '0 2px 10px rgba(0, 0, 0, 0.05)',
                                        transition: 'all 0.3s ease',
                                        cursor: 'pointer'
                                    }}
                                    onMouseEnter={(e) => {
                                        e.currentTarget.style.boxShadow = '0 8px 20px rgba(0, 0, 0, 0.1)'
                                        e.currentTarget.style.transform = 'translateY(-4px)'
                                    }}
                                    onMouseLeave={(e) => {
                                        e.currentTarget.style.boxShadow = '0 2px 10px rgba(0, 0, 0, 0.05)'
                                        e.currentTarget.style.transform = 'translateY(0)'
                                    }}
                                    onClick={() => handleAbrirModal(reserva)}
                                >
                                    <div style={{
                                        display: 'grid',
                                        gridTemplateColumns: '200px 1fr auto',
                                        gap: '24px',
                                        padding: '24px'
                                    }}>
                                        {/* Imagen */}
                                        <div style={{
                                            position: 'relative',
                                            width: '200px',
                                            height: '150px',
                                            borderRadius: '12px',
                                            overflow: 'hidden',
                                            background: '#e2e8f0'
                                        }}>
                                            {cabana && (
                                                <Image
                                                    src={getImagenCabana(cabana.nombre)}
                                                    alt={cabana.nombre}
                                                    fill
                                                    style={{ objectFit: 'cover' }}
                                                />
                                            )}
                                        </div>

                                        {/* Información */}
                                        <div style={{ flex: 1 }}>
                                            <div style={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '12px',
                                                marginBottom: '12px'
                                            }}>
                                                <h3 style={{
                                                    fontSize: '1.25rem',
                                                    fontWeight: 700,
                                                    color: '#1e293b',
                                                    margin: 0
                                                }}>
                                                    {cabana?.nombre || 'Cabaña'}
                                                </h3>
                                                <span style={{
                                                    display: 'inline-flex',
                                                    alignItems: 'center',
                                                    gap: '6px',
                                                    padding: '4px 12px',
                                                    borderRadius: '6px',
                                                    fontSize: '0.85rem',
                                                    fontWeight: 500,
                                                    ...getEstadoColor(reserva.estado_reserva)
                                                }}>
                                                    {getEstadoIcon(reserva.estado_reserva)}
                                                    {reserva.estado_reserva.replace('_', ' ')}
                                                </span>
                                            </div>

                                            <div style={{
                                                display: 'grid',
                                                gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                                                gap: '16px',
                                                marginBottom: '12px'
                                            }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                    <Calendar size={16} color="#64748b" />
                                                    <div>
                                                        <p style={{
                                                            fontSize: '0.85rem',
                                                            color: '#94a3b8',
                                                            margin: 0
                                                        }}>Check-in</p>
                                                        <p style={{
                                                            fontSize: '0.95rem',
                                                            color: '#1e293b',
                                                            fontWeight: 500,
                                                            margin: 0
                                                        }}>{formatDate(reserva.fecha_entrada)}</p>
                                                    </div>
                                                </div>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                    <Calendar size={16} color="#64748b" />
                                                    <div>
                                                        <p style={{
                                                            fontSize: '0.85rem',
                                                            color: '#94a3b8',
                                                            margin: 0
                                                        }}>Check-out</p>
                                                        <p style={{
                                                            fontSize: '0.95rem',
                                                            color: '#1e293b',
                                                            fontWeight: 500,
                                                            margin: 0
                                                        }}>{formatDate(reserva.fecha_salida)}</p>
                                                    </div>
                                                </div>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                    <Users size={16} color="#64748b" />
                                                    <div>
                                                        <p style={{
                                                            fontSize: '0.85rem',
                                                            color: '#94a3b8',
                                                            margin: 0
                                                        }}>Huéspedes</p>
                                                        <p style={{
                                                            fontSize: '0.95rem',
                                                            color: '#1e293b',
                                                            fontWeight: 500,
                                                            margin: 0
                                                        }}>{reserva.cantidad_personas} {reserva.cantidad_personas === 1 ? 'persona' : 'personas'}</p>
                                                    </div>
                                                </div>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                    <Home size={16} color="#64748b" />
                                                    <div>
                                                        <p style={{
                                                            fontSize: '0.85rem',
                                                            color: '#94a3b8',
                                                            margin: 0
                                                        }}>Noches</p>
                                                        <p style={{
                                                            fontSize: '0.95rem',
                                                            color: '#1e293b',
                                                            fontWeight: 500,
                                                            margin: 0
                                                        }}>{noches} {noches === 1 ? 'noche' : 'noches'}</p>
                                                    </div>
                                                </div>
                                            </div>

                                            <div style={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '8px',
                                                marginTop: '8px'
                                            }}>
                                                <DollarSign size={16} color="#64748b" />
                                                <p style={{
                                                    fontSize: '0.85rem',
                                                    color: '#94a3b8',
                                                    margin: 0
                                                }}>
                                                    Código: <span style={{
                                                        fontFamily: 'monospace',
                                                        fontWeight: 600,
                                                        color: '#1e293b'
                                                    }}>{reserva.codigo_reserva}</span>
                                                </p>
                                            </div>
                                        </div>

                                        {/* Precio y Acción */}
                                        <div style={{
                                            display: 'flex',
                                            flexDirection: 'column',
                                            alignItems: 'flex-end',
                                            justifyContent: 'space-between'
                                        }}>
                                            <div style={{ textAlign: 'right' }}>
                                                <p style={{
                                                    fontSize: '0.85rem',
                                                    color: '#94a3b8',
                                                    margin: '0 0 4px 0'
                                                }}>Total</p>
                                                <p style={{
                                                    fontSize: '1.5rem',
                                                    fontWeight: 700,
                                                    color: '#1e293b',
                                                    margin: 0
                                                }}>
                                                    {formatCurrency(reserva.monto_total)}
                                                </p>
                                                {reserva.monto_pagado < reserva.monto_total && (
                                                    <p style={{
                                                        fontSize: '0.85rem',
                                                        color: '#f59e0b',
                                                        margin: '4px 0 0 0'
                                                    }}>
                                                        Pendiente: {formatCurrency(reserva.monto_total - reserva.monto_pagado)}
                                                    </p>
                                                )}
                                            </div>
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation()
                                                    handleAbrirModal(reserva)
                                                }}
                                                style={{
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    gap: '8px',
                                                    padding: '10px 20px',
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
                                                <span>Ver Detalles</span>
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                )}
            </main>

            {/* Modal de Detalles */}
            {mostrarModal && reservaSeleccionada && (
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
                        maxWidth: '800px',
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
                                Detalles de Reserva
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

                        {(() => {
                            const cabana = cabanas.get(reservaSeleccionada.id_cabana)
                            const actividades = actividadesPorReserva.get(reservaSeleccionada.id_reserva) || []
                            const noches = calcularNoches(reservaSeleccionada.fecha_entrada, reservaSeleccionada.fecha_salida)
                            
                            return (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                                    {/* Información General */}
                                    <div style={{
                                        padding: '20px',
                                        background: '#f8fafc',
                                        borderRadius: '12px'
                                    }}>
                                        <div style={{
                                            display: 'flex',
                                            justifyContent: 'space-between',
                                            alignItems: 'flex-start',
                                            marginBottom: '16px'
                                        }}>
                                            <div>
                                                <p style={{
                                                    fontSize: '0.85rem',
                                                    color: '#64748b',
                                                    margin: '0 0 4px 0',
                                                    textTransform: 'uppercase',
                                                    letterSpacing: '0.05em'
                                                }}>Código de Reserva</p>
                                                <p style={{
                                                    fontSize: '1.25rem',
                                                    fontWeight: 700,
                                                    color: '#1e293b',
                                                    fontFamily: 'monospace',
                                                    margin: 0
                                                }}>
                                                    {reservaSeleccionada.codigo_reserva}
                                                </p>
                                            </div>
                                            <span style={{
                                                display: 'inline-flex',
                                                alignItems: 'center',
                                                gap: '6px',
                                                padding: '6px 12px',
                                                borderRadius: '6px',
                                                fontSize: '0.9rem',
                                                fontWeight: 500,
                                                ...getEstadoColor(reservaSeleccionada.estado_reserva)
                                            }}>
                                                {getEstadoIcon(reservaSeleccionada.estado_reserva)}
                                                {reservaSeleccionada.estado_reserva.replace('_', ' ')}
                                            </span>
                                        </div>

                                        {cabana && (
                                            <div style={{
                                                display: 'grid',
                                                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                                                gap: '16px'
                                            }}>
                                                <div>
                                                    <p style={{
                                                        fontSize: '0.85rem',
                                                        color: '#64748b',
                                                        margin: '0 0 4px 0'
                                                    }}>Cabaña</p>
                                                    <p style={{
                                                        fontSize: '1rem',
                                                        fontWeight: 600,
                                                        color: '#1e293b',
                                                        margin: 0
                                                    }}>{cabana.nombre}</p>
                                                    <p style={{
                                                        fontSize: '0.85rem',
                                                        color: '#64748b',
                                                        margin: '4px 0 0 0'
                                                    }}>{cabana.codigo_cabana}</p>
                                                </div>
                                                <div>
                                                    <p style={{
                                                        fontSize: '0.85rem',
                                                        color: '#64748b',
                                                        margin: '0 0 4px 0'
                                                    }}>Check-in</p>
                                                    <p style={{
                                                        fontSize: '1rem',
                                                        fontWeight: 600,
                                                        color: '#1e293b',
                                                        margin: 0
                                                    }}>{formatDate(reservaSeleccionada.fecha_entrada)}</p>
                                                </div>
                                                <div>
                                                    <p style={{
                                                        fontSize: '0.85rem',
                                                        color: '#64748b',
                                                        margin: '0 0 4px 0'
                                                    }}>Check-out</p>
                                                    <p style={{
                                                        fontSize: '1rem',
                                                        fontWeight: 600,
                                                        color: '#1e293b',
                                                        margin: 0
                                                    }}>{formatDate(reservaSeleccionada.fecha_salida)}</p>
                                                </div>
                                                <div>
                                                    <p style={{
                                                        fontSize: '0.85rem',
                                                        color: '#64748b',
                                                        margin: '0 0 4px 0'
                                                    }}>Duración</p>
                                                    <p style={{
                                                        fontSize: '1rem',
                                                        fontWeight: 600,
                                                        color: '#1e293b',
                                                        margin: 0
                                                    }}>{noches} {noches === 1 ? 'noche' : 'noches'}</p>
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    {/* Actividades */}
                                    {actividades.length > 0 && (
                                        <div>
                                            <h3 style={{
                                                fontSize: '1.1rem',
                                                fontWeight: 600,
                                                color: '#1e293b',
                                                margin: '0 0 16px 0'
                                            }}>
                                                Actividades Recreativas
                                            </h3>
                                            <div style={{
                                                display: 'flex',
                                                flexDirection: 'column',
                                                gap: '12px'
                                            }}>
                                                {actividades.map((act) => (
                                                    <div key={act.id_reserva_actividad} style={{
                                                        padding: '16px',
                                                        background: '#f8fafc',
                                                        borderRadius: '12px',
                                                        display: 'flex',
                                                        justifyContent: 'space-between',
                                                        alignItems: 'center'
                                                    }}>
                                                        <div>
                                                            <p style={{
                                                                fontSize: '1rem',
                                                                fontWeight: 600,
                                                                color: '#1e293b',
                                                                margin: '0 0 4px 0'
                                                            }}>{act.actividad.nombre_actividad}</p>
                                                            <p style={{
                                                                fontSize: '0.85rem',
                                                                color: '#64748b',
                                                                margin: 0
                                                            }}>
                                                                {act.cantidad_personas} {act.cantidad_personas === 1 ? 'persona' : 'personas'} • {formatDate(act.fecha_programada)}
                                                            </p>
                                                        </div>
                                                        <p style={{
                                                            fontSize: '1rem',
                                                            fontWeight: 600,
                                                            color: '#1e293b',
                                                            margin: 0
                                                        }}>
                                                            {formatCurrency(act.costo_total)}
                                                        </p>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {/* Resumen de Pagos */}
                                    <div style={{
                                        padding: '20px',
                                        background: '#f8fafc',
                                        borderRadius: '12px'
                                    }}>
                                        <h3 style={{
                                            fontSize: '1.1rem',
                                            fontWeight: 600,
                                            color: '#1e293b',
                                            margin: '0 0 16px 0'
                                        }}>
                                            Resumen de Pago
                                        </h3>
                                        <div style={{
                                            display: 'flex',
                                            flexDirection: 'column',
                                            gap: '12px'
                                        }}>
                                            <div style={{
                                                display: 'flex',
                                                justifyContent: 'space-between',
                                                fontSize: '0.95rem'
                                            }}>
                                                <span style={{ color: '#64748b' }}>Subtotal Reserva:</span>
                                                <span style={{ fontWeight: 600, color: '#1e293b' }}>
                                                    {formatCurrency(reservaSeleccionada.monto_total - actividades.reduce((sum, a) => sum + a.costo_total, 0))}
                                                </span>
                                            </div>
                                            {actividades.length > 0 && (
                                                <div style={{
                                                    display: 'flex',
                                                    justifyContent: 'space-between',
                                                    fontSize: '0.95rem'
                                                }}>
                                                    <span style={{ color: '#64748b' }}>Actividades:</span>
                                                    <span style={{ fontWeight: 600, color: '#1e293b' }}>
                                                        {formatCurrency(actividades.reduce((sum, a) => sum + a.costo_total, 0))}
                                                    </span>
                                                </div>
                                            )}
                                            <div style={{
                                                borderTop: '2px solid #e2e8f0',
                                                paddingTop: '12px',
                                                marginTop: '4px',
                                                display: 'flex',
                                                justifyContent: 'space-between',
                                                fontSize: '1.1rem',
                                                fontWeight: 700
                                            }}>
                                                <span style={{ color: '#1e293b' }}>Total:</span>
                                                <span style={{ color: '#1e293b' }}>
                                                    {formatCurrency(reservaSeleccionada.monto_total)}
                                                </span>
                                            </div>
                                            <div style={{
                                                display: 'flex',
                                                justifyContent: 'space-between',
                                                fontSize: '0.9rem',
                                                marginTop: '8px',
                                                paddingTop: '12px',
                                                borderTop: '1px solid #e2e8f0'
                                            }}>
                                                <span style={{ color: '#64748b' }}>Pagado:</span>
                                                <span style={{ fontWeight: 600, color: '#16a34a' }}>
                                                    {formatCurrency(reservaSeleccionada.monto_pagado)}
                                                </span>
                                            </div>
                                            {reservaSeleccionada.monto_pagado < reservaSeleccionada.monto_total && (
                                                <div style={{
                                                    display: 'flex',
                                                    justifyContent: 'space-between',
                                                    fontSize: '0.9rem'
                                                }}>
                                                    <span style={{ color: '#64748b' }}>Pendiente:</span>
                                                    <span style={{ fontWeight: 600, color: '#f59e0b' }}>
                                                        {formatCurrency(reservaSeleccionada.monto_total - reservaSeleccionada.monto_pagado)}
                                                    </span>
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {/* Observaciones */}
                                    {reservaSeleccionada.observaciones && (
                                        <div>
                                            <h3 style={{
                                                fontSize: '1.1rem',
                                                fontWeight: 600,
                                                color: '#1e293b',
                                                margin: '0 0 12px 0'
                                            }}>
                                                Observaciones
                                            </h3>
                                            <p style={{
                                                fontSize: '0.95rem',
                                                color: '#64748b',
                                                lineHeight: '1.6',
                                                margin: 0,
                                                padding: '16px',
                                                background: '#f8fafc',
                                                borderRadius: '12px'
                                            }}>
                                                {reservaSeleccionada.observaciones}
                                            </p>
                                        </div>
                                    )}

                                    <button
                                        onClick={handleCerrarModal}
                                        style={{
                                            width: '100%',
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
                            )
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

