'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { formatCurrency, formatDate, formatDateTime, calcularNoches } from '@/lib/utils'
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
    Filter,
    Eye,
    Edit,
    CheckCircle,
    XCircle,
    MoreVertical,
    Download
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

interface Cliente {
    id_cliente: number
    nombre: string
    email: string
    rut: string
}

interface Cabana {
    id_cabana: number
    nombre: string
    codigo_cabana: string
}

export default function AdminReservasPage() {
    const router = useRouter()
    const supabase = createClient()
    
    const [sidebarOpen, setSidebarOpen] = useState(true)
    const [userEmail, setUserEmail] = useState<string>('')
    const [loading, setLoading] = useState(true)
    const [reservas, setReservas] = useState<Reserva[]>([])
    const [clientes, setClientes] = useState<Map<number, Cliente>>(new Map())
    const [cabanas, setCabanas] = useState<Map<number, Cabana>>(new Map())
    
    // Filtros
    const [filtroEstado, setFiltroEstado] = useState<string>('Todos')
    const [filtroCabana, setFiltroCabana] = useState<string>('Todas')
    const [busqueda, setBusqueda] = useState('')
    const [fechaDesde, setFechaDesde] = useState('')
    const [fechaHasta, setFechaHasta] = useState('')
    
    // Acciones
    const [reservaSeleccionada, setReservaSeleccionada] = useState<Reserva | null>(null)
    const [mostrarModal, setMostrarModal] = useState(false)
    const [accionModal, setAccionModal] = useState<'ver' | 'editar' | 'confirmar' | 'cancelar' | null>(null)

    useEffect(() => {
        checkAuth()
    }, [])

    useEffect(() => {
        if (userEmail) {
            loadData()
        }
    }, [userEmail, filtroEstado, filtroCabana, busqueda, fechaDesde, fechaHasta])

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
            
            // Cargar reservas
            let query = supabase
                .from('reserva')
                .select('*')
                .order('fecha_registro', { ascending: false })
            
            // Aplicar filtros
            if (filtroEstado !== 'Todos') {
                query = query.eq('estado_reserva', filtroEstado)
            }
            
            if (filtroCabana !== 'Todas') {
                query = query.eq('id_cabana', parseInt(filtroCabana))
            }
            
            if (fechaDesde) {
                query = query.gte('fecha_entrada', fechaDesde)
            }
            
            if (fechaHasta) {
                query = query.lte('fecha_salida', fechaHasta)
            }
            
            const { data: reservasData, error: reservasError } = await query
            
            if (reservasError) throw reservasError
            
            // Aplicar búsqueda en memoria (por código o cliente)
            let reservasFiltradas = (reservasData || []) as Reserva[]
            
            if (busqueda) {
                const busquedaLower = busqueda.toLowerCase()
                const clienteIds = Array.from(clientes.values())
                    .filter(c => 
                        c.nombre.toLowerCase().includes(busquedaLower) ||
                        c.email.toLowerCase().includes(busquedaLower) ||
                        c.rut.toLowerCase().includes(busquedaLower)
                    )
                    .map(c => c.id_cliente)
                
                reservasFiltradas = reservasFiltradas.filter((r: any) => 
                    r.codigo_reserva.toLowerCase().includes(busquedaLower) ||
                    clienteIds.includes(r.id_cliente)
                )
            }
            
            setReservas(reservasFiltradas as Reserva[])
            
            // Cargar clientes
            const clienteIds = [...new Set(reservasFiltradas.map((r: any) => r.id_cliente))]
            if (clienteIds.length > 0) {
                const { data: clientesData, error: clientesError } = await supabase
                    .from('cliente')
                    .select('id_cliente, nombre, email, rut')
                    .in('id_cliente', clienteIds)
                
                if (!clientesError && clientesData) {
                    const clientesMap = new Map<number, Cliente>()
                    clientesData.forEach((c: any) => {
                        clientesMap.set(c.id_cliente, c)
                    })
                    setClientes(clientesMap)
                }
            }
            
            // Cargar cabañas
            const cabanaIds = [...new Set(reservasFiltradas.map((r: any) => r.id_cabana))]
            if (cabanaIds.length > 0) {
                const { data: cabanasData, error: cabanasError } = await supabase
                    .from('cabana')
                    .select('id_cabana, nombre, codigo_cabana')
                    .in('id_cabana', cabanaIds)
                
                if (!cabanasError && cabanasData) {
                    const cabanasMap = new Map<number, Cabana>()
                    cabanasData.forEach((c: any) => {
                        cabanasMap.set(c.id_cabana, c)
                    })
                    setCabanas(cabanasMap)
                }
            }
            
            // Cargar todas las cabañas para el filtro
            const { data: todasCabanas } = await supabase
                .from('cabana')
                .select('id_cabana, nombre')
                .order('nombre')
            
            if (todasCabanas) {
                const cabanasMap = new Map<number, Cabana>()
                todasCabanas.forEach((c: any) => {
                    cabanasMap.set(c.id_cabana, { id_cabana: c.id_cabana, nombre: c.nombre, codigo_cabana: '' })
                })
                setCabanas(cabanasMap)
            }
            
        } catch (error) {
            console.error('Error al cargar datos:', error)
        } finally {
            setLoading(false)
        }
    }

    const handleCambiarEstado = async (idReserva: number, nuevoEstado: string) => {
        try {
            const updateData: any = {
                estado_reserva: nuevoEstado,
                updated_at: new Date().toISOString()
            }
            
            if (nuevoEstado === 'Confirmada' && reservas.find(r => r.id_reserva === idReserva)?.estado_reserva !== 'Confirmada') {
                updateData.fecha_confirmacion = new Date().toISOString()
            }
            
            const { error } = await (supabase
                .from('reserva') as any)
                .update(updateData)
                .eq('id_reserva', idReserva)
            
            if (error) throw error
            
            // Recargar datos
            await loadData()
            setMostrarModal(false)
            setReservaSeleccionada(null)
        } catch (error) {
            console.error('Error al cambiar estado:', error)
            alert('Error al cambiar el estado de la reserva')
        }
    }

    const getEstadoColor = (estado: string): React.CSSProperties => {
        switch (estado) {
            case 'Pendiente':
                return { background: '#fef3c7', color: '#92400e' }
            case 'Confirmada':
                return { background: '#dbeafe', color: '#1e40af' }
            case 'En_Curso':
                return { background: '#d1fae5', color: '#065f46' }
            case 'Finalizada':
                return { background: '#f3f4f6', color: '#1f2937' }
            case 'Cancelada':
                return { background: '#fee2e2', color: '#991b1b' }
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
        { name: 'Reservas', icon: Calendar, href: '/admin/reservas', active: true },
        { name: 'Cabañas', icon: Home, href: '/admin/cabanas', active: false },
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
                                    Gestión de Reservas
                                </h1>
                                <p style={{
                                    fontSize: '0.9rem',
                                    color: '#64748b',
                                    margin: '4px 0 0 0'
                                }}>
                                    Administra todas las reservas del sistema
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
                                        placeholder="Buscar por código o cliente..."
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
                                    <option value="Pendiente">Pendiente</option>
                                    <option value="Confirmada">Confirmada</option>
                                    <option value="En_Curso">En Curso</option>
                                    <option value="Finalizada">Finalizada</option>
                                    <option value="Cancelada">Cancelada</option>
                                </select>

                                {/* Filtro Cabaña */}
                                <select
                                    value={filtroCabana}
                                    onChange={(e) => setFiltroCabana(e.target.value)}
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
                                    <option value="Todas">Todas las cabañas</option>
                                    {Array.from(cabanas.values()).map((cabana) => (
                                        <option key={cabana.id_cabana} value={cabana.id_cabana.toString()}>
                                            {cabana.nombre}
                                        </option>
                                    ))}
                                </select>

                                {/* Fecha Desde */}
                                <input
                                    type="date"
                                    value={fechaDesde}
                                    onChange={(e) => setFechaDesde(e.target.value)}
                                    placeholder="Fecha desde"
                                    style={{
                                        width: '100%',
                                        padding: '10px 12px',
                                        border: '1px solid #e2e8f0',
                                        borderRadius: '8px',
                                        fontSize: '0.9rem',
                                        outline: 'none'
                                    }}
                                />

                                {/* Fecha Hasta */}
                                <input
                                    type="date"
                                    value={fechaHasta}
                                    onChange={(e) => setFechaHasta(e.target.value)}
                                    placeholder="Fecha hasta"
                                    style={{
                                        width: '100%',
                                        padding: '10px 12px',
                                        border: '1px solid #e2e8f0',
                                        borderRadius: '8px',
                                        fontSize: '0.9rem',
                                        outline: 'none'
                                    }}
                                />
                            </div>

                            <div style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center'
                            }}>
                                <p style={{
                                    fontSize: '0.9rem',
                                    color: '#64748b',
                                    margin: 0
                                }}>
                                    {reservas.length} reserva{reservas.length !== 1 ? 's' : ''} encontrada{reservas.length !== 1 ? 's' : ''}
                                </p>
                                <button
                                    style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '8px',
                                        padding: '10px 16px',
                                        background: '#22c55e',
                                        color: 'white',
                                        border: 'none',
                                        borderRadius: '8px',
                                        cursor: 'pointer',
                                        fontSize: '0.9rem',
                                        fontWeight: 500,
                                        transition: 'all 0.2s ease'
                                    }}
                                    onMouseOver={(e) => {
                                        e.currentTarget.style.background = '#16a34a'
                                    }}
                                    onMouseOut={(e) => {
                                        e.currentTarget.style.background = '#22c55e'
                                    }}
                                >
                                    <Download size={18} />
                                    <span>Exportar</span>
                                </button>
                            </div>
                        </div>

                        {/* Tabla de Reservas */}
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
                                <p style={{ marginTop: '16px', color: '#64748b' }}>Cargando reservas...</p>
                            </div>
                        ) : (
                            <div style={{
                                background: 'rgba(255, 255, 255, 0.95)',
                                borderRadius: '16px',
                                overflow: 'hidden',
                                boxShadow: '0 2px 10px rgba(0, 0, 0, 0.05)'
                            }}>
                                <div style={{ overflowX: 'auto' }}>
                                    <table style={{
                                        width: '100%',
                                        borderCollapse: 'collapse'
                                    }}>
                                        <thead>
                                            <tr style={{
                                                background: '#f8fafc',
                                                borderBottom: '2px solid #e2e8f0'
                                            }}>
                                                <th style={{
                                                    padding: '16px',
                                                    textAlign: 'left',
                                                    fontSize: '0.85rem',
                                                    fontWeight: 600,
                                                    color: '#64748b',
                                                    textTransform: 'uppercase',
                                                    letterSpacing: '0.05em'
                                                }}>Código</th>
                                                <th style={{
                                                    padding: '16px',
                                                    textAlign: 'left',
                                                    fontSize: '0.85rem',
                                                    fontWeight: 600,
                                                    color: '#64748b',
                                                    textTransform: 'uppercase',
                                                    letterSpacing: '0.05em'
                                                }}>Cliente</th>
                                                <th style={{
                                                    padding: '16px',
                                                    textAlign: 'left',
                                                    fontSize: '0.85rem',
                                                    fontWeight: 600,
                                                    color: '#64748b',
                                                    textTransform: 'uppercase',
                                                    letterSpacing: '0.05em'
                                                }}>Cabaña</th>
                                                <th style={{
                                                    padding: '16px',
                                                    textAlign: 'left',
                                                    fontSize: '0.85rem',
                                                    fontWeight: 600,
                                                    color: '#64748b',
                                                    textTransform: 'uppercase',
                                                    letterSpacing: '0.05em'
                                                }}>Fechas</th>
                                                <th style={{
                                                    padding: '16px',
                                                    textAlign: 'left',
                                                    fontSize: '0.85rem',
                                                    fontWeight: 600,
                                                    color: '#64748b',
                                                    textTransform: 'uppercase',
                                                    letterSpacing: '0.05em'
                                                }}>Personas</th>
                                                <th style={{
                                                    padding: '16px',
                                                    textAlign: 'right',
                                                    fontSize: '0.85rem',
                                                    fontWeight: 600,
                                                    color: '#64748b',
                                                    textTransform: 'uppercase',
                                                    letterSpacing: '0.05em'
                                                }}>Monto</th>
                                                <th style={{
                                                    padding: '16px',
                                                    textAlign: 'center',
                                                    fontSize: '0.85rem',
                                                    fontWeight: 600,
                                                    color: '#64748b',
                                                    textTransform: 'uppercase',
                                                    letterSpacing: '0.05em'
                                                }}>Estado</th>
                                                <th style={{
                                                    padding: '16px',
                                                    textAlign: 'center',
                                                    fontSize: '0.85rem',
                                                    fontWeight: 600,
                                                    color: '#64748b',
                                                    textTransform: 'uppercase',
                                                    letterSpacing: '0.05em'
                                                }}>Acciones</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {reservas.length === 0 ? (
                                                <tr>
                                                    <td colSpan={8} style={{
                                                        padding: '48px',
                                                        textAlign: 'center',
                                                        color: '#94a3b8'
                                                    }}>
                                                        No se encontraron reservas
                                                    </td>
                                                </tr>
                                            ) : (
                                                reservas.map((reserva) => {
                                                    const cliente = clientes.get(reserva.id_cliente)
                                                    const cabana = cabanas.get(reserva.id_cabana)
                                                    const noches = calcularNoches(reserva.fecha_entrada, reserva.fecha_salida)
                                                    
                                                    return (
                                                        <tr
                                                            key={reserva.id_reserva}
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
                                                            <td style={{ padding: '16px' }}>
                                                                <span style={{
                                                                    fontFamily: 'monospace',
                                                                    fontWeight: 600,
                                                                    color: '#1e293b'
                                                                }}>
                                                                    {reserva.codigo_reserva}
                                                                </span>
                                                            </td>
                                                            <td style={{ padding: '16px' }}>
                                                                <div>
                                                                    <div style={{
                                                                        fontWeight: 500,
                                                                        color: '#1e293b'
                                                                    }}>
                                                                        {cliente?.nombre || 'Cliente no encontrado'}
                                                                    </div>
                                                                    <div style={{
                                                                        fontSize: '0.85rem',
                                                                        color: '#64748b',
                                                                        marginTop: '4px'
                                                                    }}>
                                                                        {cliente?.email || ''}
                                                                    </div>
                                                                </div>
                                                            </td>
                                                            <td style={{ padding: '16px' }}>
                                                                <span style={{
                                                                    fontWeight: 500,
                                                                    color: '#1e293b'
                                                                }}>
                                                                    {cabana?.nombre || 'Cabaña no encontrada'}
                                                                </span>
                                                            </td>
                                                            <td style={{ padding: '16px' }}>
                                                                <div style={{
                                                                    fontSize: '0.9rem',
                                                                    color: '#1e293b'
                                                                }}>
                                                                    {formatDate(reserva.fecha_entrada)} - {formatDate(reserva.fecha_salida)}
                                                                </div>
                                                                <div style={{
                                                                    fontSize: '0.85rem',
                                                                    color: '#64748b',
                                                                    marginTop: '4px'
                                                                }}>
                                                                    {noches} noche{noches !== 1 ? 's' : ''}
                                                                </div>
                                                            </td>
                                                            <td style={{ padding: '16px' }}>
                                                                <span style={{
                                                                    color: '#1e293b'
                                                                }}>
                                                                    {reserva.cantidad_personas}
                                                                </span>
                                                            </td>
                                                            <td style={{ padding: '16px', textAlign: 'right' }}>
                                                                <div style={{
                                                                    fontWeight: 600,
                                                                    color: '#1e293b'
                                                                }}>
                                                                    {formatCurrency(reserva.monto_total)}
                                                                </div>
                                                                {reserva.monto_pagado < reserva.monto_total && (
                                                                    <div style={{
                                                                        fontSize: '0.85rem',
                                                                        color: '#f59e0b',
                                                                        marginTop: '4px'
                                                                    }}>
                                                                        Pagado: {formatCurrency(reserva.monto_pagado)}
                                                                    </div>
                                                                )}
                                                            </td>
                                                            <td style={{ padding: '16px', textAlign: 'center' }}>
                                                                <span style={{
                                                                    display: 'inline-block',
                                                                    padding: '6px 12px',
                                                                    borderRadius: '6px',
                                                                    fontSize: '0.85rem',
                                                                    fontWeight: 500,
                                                                    ...getEstadoColor(reserva.estado_reserva)
                                                                }}>
                                                                    {reserva.estado_reserva.replace('_', ' ')}
                                                                </span>
                                                            </td>
                                                            <td style={{ padding: '16px', textAlign: 'center' }}>
                                                                <div style={{
                                                                    display: 'flex',
                                                                    alignItems: 'center',
                                                                    justifyContent: 'center',
                                                                    gap: '8px'
                                                                }}>
                                                                    <button
                                                                        onClick={() => {
                                                                            setReservaSeleccionada(reserva)
                                                                            setAccionModal('ver')
                                                                            setMostrarModal(true)
                                                                        }}
                                                                        style={{
                                                                            padding: '6px',
                                                                            background: 'transparent',
                                                                            border: 'none',
                                                                            borderRadius: '6px',
                                                                            cursor: 'pointer',
                                                                            color: '#64748b',
                                                                            transition: 'all 0.2s ease'
                                                                        }}
                                                                        title="Ver detalles"
                                                                    >
                                                                        <Eye size={18} />
                                                                    </button>
                                                                    {reserva.estado_reserva === 'Pendiente' && (
                                                                        <button
                                                                            onClick={() => {
                                                                                if (confirm('¿Confirmar esta reserva?')) {
                                                                                    handleCambiarEstado(reserva.id_reserva, 'Confirmada')
                                                                                }
                                                                            }}
                                                                            style={{
                                                                                padding: '6px',
                                                                                background: 'transparent',
                                                                                border: 'none',
                                                                                borderRadius: '6px',
                                                                                cursor: 'pointer',
                                                                                color: '#3b82f6',
                                                                                transition: 'all 0.2s ease'
                                                                            }}
                                                                            title="Confirmar"
                                                                        >
                                                                            <CheckCircle size={18} />
                                                                        </button>
                                                                    )}
                                                                    {(reserva.estado_reserva === 'Pendiente' || reserva.estado_reserva === 'Confirmada') && (
                                                                        <button
                                                                            onClick={() => {
                                                                                if (confirm('¿Cancelar esta reserva?')) {
                                                                                    handleCambiarEstado(reserva.id_reserva, 'Cancelada')
                                                                                }
                                                                            }}
                                                                            style={{
                                                                                padding: '6px',
                                                                                background: 'transparent',
                                                                                border: 'none',
                                                                                borderRadius: '6px',
                                                                                cursor: 'pointer',
                                                                                color: '#ef4444',
                                                                                transition: 'all 0.2s ease'
                                                                            }}
                                                                            title="Cancelar"
                                                                        >
                                                                            <XCircle size={18} />
                                                                        </button>
                                                                    )}
                                                                    {reserva.estado_reserva === 'Confirmada' && (
                                                                        <button
                                                                            onClick={() => {
                                                                                if (confirm('¿Marcar como En Curso?')) {
                                                                                    handleCambiarEstado(reserva.id_reserva, 'En_Curso')
                                                                                }
                                                                            }}
                                                                            style={{
                                                                                padding: '6px',
                                                                                background: 'transparent',
                                                                                border: 'none',
                                                                                borderRadius: '6px',
                                                                                cursor: 'pointer',
                                                                                color: '#22c55e',
                                                                                transition: 'all 0.2s ease'
                                                                            }}
                                                                            title="En Curso"
                                                                        >
                                                                            <CheckCircle size={18} />
                                                                        </button>
                                                                    )}
                                                                    {reserva.estado_reserva === 'En_Curso' && (
                                                                        <button
                                                                            onClick={() => {
                                                                                if (confirm('¿Finalizar esta reserva?')) {
                                                                                    handleCambiarEstado(reserva.id_reserva, 'Finalizada')
                                                                                }
                                                                            }}
                                                                            style={{
                                                                                padding: '6px',
                                                                                background: 'transparent',
                                                                                border: 'none',
                                                                                borderRadius: '6px',
                                                                                cursor: 'pointer',
                                                                                color: '#22c55e',
                                                                                transition: 'all 0.2s ease'
                                                                            }}
                                                                            title="Finalizar"
                                                                        >
                                                                            <CheckCircle size={18} />
                                                                        </button>
                                                                    )}
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    )
                                                })
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}
                    </div>
                </main>
            </div>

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
                onClick={() => {
                    setMostrarModal(false)
                    setReservaSeleccionada(null)
                }}
                >
                    <div style={{
                        background: 'white',
                        borderRadius: '16px',
                        padding: '32px',
                        maxWidth: '600px',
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
                                onClick={() => {
                                    setMostrarModal(false)
                                    setReservaSeleccionada(null)
                                }}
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

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                            <div>
                                <label style={{
                                    fontSize: '0.85rem',
                                    fontWeight: 600,
                                    color: '#64748b',
                                    textTransform: 'uppercase',
                                    letterSpacing: '0.05em'
                                }}>Código de Reserva</label>
                                <p style={{
                                    marginTop: '4px',
                                    fontSize: '1rem',
                                    color: '#1e293b',
                                    fontFamily: 'monospace',
                                    fontWeight: 600
                                }}>
                                    {reservaSeleccionada.codigo_reserva}
                                </p>
                            </div>

                            <div>
                                <label style={{
                                    fontSize: '0.85rem',
                                    fontWeight: 600,
                                    color: '#64748b',
                                    textTransform: 'uppercase',
                                    letterSpacing: '0.05em'
                                }}>Cliente</label>
                                <p style={{
                                    marginTop: '4px',
                                    fontSize: '1rem',
                                    color: '#1e293b',
                                    fontWeight: 500
                                }}>
                                    {clientes.get(reservaSeleccionada.id_cliente)?.nombre || 'Cliente no encontrado'}
                                </p>
                                <p style={{
                                    marginTop: '4px',
                                    fontSize: '0.9rem',
                                    color: '#64748b'
                                }}>
                                    {clientes.get(reservaSeleccionada.id_cliente)?.email || ''}
                                </p>
                            </div>

                            <div>
                                <label style={{
                                    fontSize: '0.85rem',
                                    fontWeight: 600,
                                    color: '#64748b',
                                    textTransform: 'uppercase',
                                    letterSpacing: '0.05em'
                                }}>Cabaña</label>
                                <p style={{
                                    marginTop: '4px',
                                    fontSize: '1rem',
                                    color: '#1e293b',
                                    fontWeight: 500
                                }}>
                                    {cabanas.get(reservaSeleccionada.id_cabana)?.nombre || 'Cabaña no encontrada'}
                                </p>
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
                                    }}>Fecha Entrada</label>
                                    <p style={{
                                        marginTop: '4px',
                                        fontSize: '1rem',
                                        color: '#1e293b'
                                    }}>
                                        {formatDate(reservaSeleccionada.fecha_entrada)}
                                    </p>
                                </div>
                                <div>
                                    <label style={{
                                        fontSize: '0.85rem',
                                        fontWeight: 600,
                                        color: '#64748b',
                                        textTransform: 'uppercase',
                                        letterSpacing: '0.05em'
                                    }}>Fecha Salida</label>
                                    <p style={{
                                        marginTop: '4px',
                                        fontSize: '1rem',
                                        color: '#1e293b'
                                    }}>
                                        {formatDate(reservaSeleccionada.fecha_salida)}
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
                                    }}>Personas</label>
                                    <p style={{
                                        marginTop: '4px',
                                        fontSize: '1rem',
                                        color: '#1e293b'
                                    }}>
                                        {reservaSeleccionada.cantidad_personas}
                                    </p>
                                </div>
                                <div>
                                    <label style={{
                                        fontSize: '0.85rem',
                                        fontWeight: 600,
                                        color: '#64748b',
                                        textTransform: 'uppercase',
                                        letterSpacing: '0.05em'
                                    }}>Noches</label>
                                    <p style={{
                                        marginTop: '4px',
                                        fontSize: '1rem',
                                        color: '#1e293b'
                                    }}>
                                        {calcularNoches(reservaSeleccionada.fecha_entrada, reservaSeleccionada.fecha_salida)}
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
                                }}>Monto Total</label>
                                <p style={{
                                    marginTop: '4px',
                                    fontSize: '1.25rem',
                                    color: '#1e293b',
                                    fontWeight: 700
                                }}>
                                    {formatCurrency(reservaSeleccionada.monto_total)}
                                </p>
                                {reservaSeleccionada.monto_pagado < reservaSeleccionada.monto_total && (
                                    <p style={{
                                        marginTop: '4px',
                                        fontSize: '0.9rem',
                                        color: '#f59e0b'
                                    }}>
                                        Pagado: {formatCurrency(reservaSeleccionada.monto_pagado)} | 
                                        Pendiente: {formatCurrency(reservaSeleccionada.monto_total - reservaSeleccionada.monto_pagado)}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label style={{
                                    fontSize: '0.85rem',
                                    fontWeight: 600,
                                    color: '#64748b',
                                    textTransform: 'uppercase',
                                    letterSpacing: '0.05em'
                                }}>Estado</label>
                                <p style={{
                                    marginTop: '4px'
                                }}>
                                    <span style={{
                                        display: 'inline-block',
                                        padding: '6px 12px',
                                        borderRadius: '6px',
                                        fontSize: '0.9rem',
                                        fontWeight: 500,
                                        ...getEstadoColor(reservaSeleccionada.estado_reserva)
                                    }}>
                                        {reservaSeleccionada.estado_reserva.replace('_', ' ')}
                                    </span>
                                </p>
                            </div>

                            {reservaSeleccionada.observaciones && (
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
                                        {reservaSeleccionada.observaciones}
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
                                }}>Fecha de Registro</label>
                                <p style={{
                                    marginTop: '4px',
                                    fontSize: '0.95rem',
                                    color: '#64748b'
                                }}>
                                    {formatDateTime(reservaSeleccionada.fecha_registro)}
                                </p>
                            </div>
                        </div>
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

