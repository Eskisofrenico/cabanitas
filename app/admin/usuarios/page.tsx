'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { formatDate, formatDateTime, formatRUT } from '@/lib/utils'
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
    Shield,
    User,
    Save,
    AlertCircle,
    Mail,
    Phone,
    MapPin
} from 'lucide-react'

interface UsuarioSistema {
    id_usuario: number
    auth_user_id: string
    nombre_usuario: string
    nombre_completo: string
    email: string
    rol: 'Administrador' | 'Encargado_Cabanas'
    estado: 'Activo' | 'Inactivo' | 'Bloqueado'
    intentos_fallidos: number
    fecha_creacion: string
    ultimo_acceso: string | null
    updated_at: string
}

interface Cliente {
    id_cliente: number
    rut: string
    nombre: string
    telefono: string
    email: string
    direccion: string
    estado: 'Activo' | 'Inactivo'
    fecha_registro: string
    updated_at: string
}

export default function AdminUsuariosPage() {
    const router = useRouter()
    const supabase = createClient()
    
    const [sidebarOpen, setSidebarOpen] = useState(true)
    const [userEmail, setUserEmail] = useState<string>('')
    const [loading, setLoading] = useState(true)
    
    // Tabs
    const [tabActivo, setTabActivo] = useState<'usuarios' | 'clientes'>('usuarios')
    
    // Usuarios del Sistema
    const [usuarios, setUsuarios] = useState<UsuarioSistema[]>([])
    const [filtroRol, setFiltroRol] = useState<string>('Todos')
    const [filtroEstadoUsuario, setFiltroEstadoUsuario] = useState<string>('Todos')
    const [busquedaUsuario, setBusquedaUsuario] = useState('')
    
    // Clientes
    const [clientes, setClientes] = useState<Cliente[]>([])
    const [filtroEstadoCliente, setFiltroEstadoCliente] = useState<string>('Todos')
    const [busquedaCliente, setBusquedaCliente] = useState('')
    
    // Modales
    const [usuarioSeleccionado, setUsuarioSeleccionado] = useState<UsuarioSistema | null>(null)
    const [clienteSeleccionado, setClienteSeleccionado] = useState<Cliente | null>(null)
    const [mostrarModal, setMostrarModal] = useState(false)
    const [modoEdicion, setModoEdicion] = useState(false)
    const [formDataUsuario, setFormDataUsuario] = useState<Partial<UsuarioSistema>>({})
    const [formDataCliente, setFormDataCliente] = useState<Partial<Cliente>>({})
    const [guardando, setGuardando] = useState(false)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        checkAuth()
    }, [])

    useEffect(() => {
        if (userEmail) {
            if (tabActivo === 'usuarios') {
                loadUsuarios()
            } else {
                loadClientes()
            }
        }
    }, [userEmail, tabActivo, filtroRol, filtroEstadoUsuario, busquedaUsuario, filtroEstadoCliente, busquedaCliente])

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

    const loadUsuarios = async () => {
        try {
            setLoading(true)
            
            let query = supabase
                .from('usuario')
                .select('*')
                .order('nombre_completo')
            
            if (filtroRol !== 'Todos') {
                query = query.eq('rol', filtroRol)
            }
            
            if (filtroEstadoUsuario !== 'Todos') {
                query = query.eq('estado', filtroEstadoUsuario)
            }
            
            const { data: usuariosData, error: usuariosError } = await query
            
            if (usuariosError) throw usuariosError
            
            let usuariosFiltrados = usuariosData || []
            
            if (busquedaUsuario) {
                const busquedaLower = busquedaUsuario.toLowerCase()
                usuariosFiltrados = usuariosFiltrados.filter((u: any) => 
                    u.nombre_completo.toLowerCase().includes(busquedaLower) ||
                    u.nombre_usuario.toLowerCase().includes(busquedaLower) ||
                    u.email.toLowerCase().includes(busquedaLower)
                )
            }
            
            setUsuarios(usuariosFiltrados as UsuarioSistema[])
            
        } catch (error) {
            console.error('Error al cargar usuarios:', error)
        } finally {
            setLoading(false)
        }
    }

    const loadClientes = async () => {
        try {
            setLoading(true)
            
            let query = supabase
                .from('cliente')
                .select('*')
                .order('nombre')
            
            if (filtroEstadoCliente !== 'Todos') {
                query = query.eq('estado', filtroEstadoCliente)
            }
            
            const { data: clientesData, error: clientesError } = await query
            
            if (clientesError) throw clientesError
            
            let clientesFiltrados = clientesData || []
            
            if (busquedaCliente) {
                const busquedaLower = busquedaCliente.toLowerCase()
                clientesFiltrados = clientesFiltrados.filter((c: any) => 
                    c.nombre.toLowerCase().includes(busquedaLower) ||
                    c.rut.toLowerCase().includes(busquedaLower) ||
                    c.email.toLowerCase().includes(busquedaLower)
                )
            }
            
            setClientes(clientesFiltrados as Cliente[])
            
        } catch (error) {
            console.error('Error al cargar clientes:', error)
        } finally {
            setLoading(false)
        }
    }

    const handleAbrirModalUsuario = (usuario: UsuarioSistema, editar: boolean = false) => {
        setUsuarioSeleccionado(usuario)
        setClienteSeleccionado(null)
        setModoEdicion(editar)
        if (editar) {
            setFormDataUsuario({
                nombre_completo: usuario.nombre_completo,
                nombre_usuario: usuario.nombre_usuario,
                email: usuario.email,
                rol: usuario.rol,
                estado: usuario.estado
            })
        }
        setMostrarModal(true)
        setError(null)
    }

    const handleAbrirModalCliente = (cliente: Cliente, editar: boolean = false) => {
        setClienteSeleccionado(cliente)
        setUsuarioSeleccionado(null)
        setModoEdicion(editar)
        if (editar) {
            setFormDataCliente({
                nombre: cliente.nombre,
                rut: cliente.rut,
                telefono: cliente.telefono,
                email: cliente.email,
                direccion: cliente.direccion,
                estado: cliente.estado
            })
        }
        setMostrarModal(true)
        setError(null)
    }

    const handleCerrarModal = () => {
        setMostrarModal(false)
        setUsuarioSeleccionado(null)
        setClienteSeleccionado(null)
        setModoEdicion(false)
        setFormDataUsuario({})
        setFormDataCliente({})
        setError(null)
    }

    const handleGuardarUsuario = async () => {
        if (!usuarioSeleccionado) return

        try {
            setGuardando(true)
            setError(null)

            if (!formDataUsuario.nombre_completo || formDataUsuario.nombre_completo.trim() === '') {
                setError('El nombre completo es requerido')
                return
            }

            if (!formDataUsuario.nombre_usuario || formDataUsuario.nombre_usuario.trim() === '') {
                setError('El nombre de usuario es requerido')
                return
            }

            if (!formDataUsuario.email || formDataUsuario.email.trim() === '') {
                setError('El email es requerido')
                return
            }

            const updateData: any = {
                nombre_completo: formDataUsuario.nombre_completo,
                nombre_usuario: formDataUsuario.nombre_usuario,
                email: formDataUsuario.email,
                rol: formDataUsuario.rol,
                estado: formDataUsuario.estado,
                updated_at: new Date().toISOString()
            }

            const { error: updateError } = await (supabase
                .from('usuario') as any)
                .update(updateData)
                .eq('id_usuario', usuarioSeleccionado.id_usuario)

            if (updateError) throw updateError

            await loadUsuarios()
            handleCerrarModal()
        } catch (err: any) {
            console.error('Error al guardar:', err)
            setError(err.message || 'Error al guardar los cambios')
        } finally {
            setGuardando(false)
        }
    }

    const handleGuardarCliente = async () => {
        if (!clienteSeleccionado) return

        try {
            setGuardando(true)
            setError(null)

            if (!formDataCliente.nombre || formDataCliente.nombre.trim() === '') {
                setError('El nombre es requerido')
                return
            }

            if (!formDataCliente.rut || formDataCliente.rut.trim() === '') {
                setError('El RUT es requerido')
                return
            }

            if (!formDataCliente.email || formDataCliente.email.trim() === '') {
                setError('El email es requerido')
                return
            }

            if (!formDataCliente.telefono || formDataCliente.telefono.trim() === '') {
                setError('El teléfono es requerido')
                return
            }

            if (!formDataCliente.direccion || formDataCliente.direccion.trim() === '') {
                setError('La dirección es requerida')
                return
            }

            const updateData: any = {
                nombre: formDataCliente.nombre,
                rut: formDataCliente.rut,
                telefono: formDataCliente.telefono,
                email: formDataCliente.email,
                direccion: formDataCliente.direccion,
                estado: formDataCliente.estado,
                updated_at: new Date().toISOString()
            }

            const { error: updateError } = await (supabase
                .from('cliente') as any)
                .update(updateData)
                .eq('id_cliente', clienteSeleccionado.id_cliente)

            if (updateError) throw updateError

            await loadClientes()
            handleCerrarModal()
        } catch (err: any) {
            console.error('Error al guardar:', err)
            setError(err.message || 'Error al guardar los cambios')
        } finally {
            setGuardando(false)
        }
    }

    const handleCambiarEstadoUsuario = async (idUsuario: number, nuevoEstado: string) => {
        try {
            const { error } = await (supabase
                .from('usuario') as any)
                .update({
                    estado: nuevoEstado,
                    updated_at: new Date().toISOString()
                })
                .eq('id_usuario', idUsuario)

            if (error) throw error

            await loadUsuarios()
        } catch (error) {
            console.error('Error al cambiar estado:', error)
            alert('Error al cambiar el estado del usuario')
        }
    }

    const handleCambiarEstadoCliente = async (idCliente: number, nuevoEstado: string) => {
        try {
            const { error } = await (supabase
                .from('cliente') as any)
                .update({
                    estado: nuevoEstado,
                    updated_at: new Date().toISOString()
                })
                .eq('id_cliente', idCliente)

            if (error) throw error

            await loadClientes()
        } catch (error) {
            console.error('Error al cambiar estado:', error)
            alert('Error al cambiar el estado del cliente')
        }
    }

    const getEstadoColor = (estado: string): React.CSSProperties => {
        switch (estado) {
            case 'Activo':
                return { background: '#d1fae5', color: '#065f46' }
            case 'Inactivo':
                return { background: '#f3f4f6', color: '#4b5563' }
            case 'Bloqueado':
                return { background: '#fee2e2', color: '#991b1b' }
            default:
                return { background: '#f3f4f6', color: '#1f2937' }
        }
    }

    const getRolColor = (rol: string): React.CSSProperties => {
        switch (rol) {
            case 'Administrador':
                return { background: '#dbeafe', color: '#1e40af' }
            case 'Encargado_Cabanas':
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
        { name: 'Usuarios', icon: Users, href: '/admin/usuarios', active: true },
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
                                    Gestión de Usuarios
                                </h1>
                                <p style={{
                                    fontSize: '0.9rem',
                                    color: '#64748b',
                                    margin: '4px 0 0 0'
                                }}>
                                    Administra usuarios del sistema y clientes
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
                        {/* Tabs */}
                        <div style={{
                            background: 'rgba(255, 255, 255, 0.95)',
                            borderRadius: '16px',
                            padding: '8px',
                            marginBottom: '24px',
                            boxShadow: '0 2px 10px rgba(0, 0, 0, 0.05)',
                            display: 'flex',
                            gap: '8px'
                        }}>
                            <button
                                onClick={() => setTabActivo('usuarios')}
                                style={{
                                    flex: 1,
                                    padding: '12px 24px',
                                    borderRadius: '12px',
                                    border: 'none',
                                    background: tabActivo === 'usuarios' ? '#22c55e' : 'transparent',
                                    color: tabActivo === 'usuarios' ? 'white' : '#64748b',
                                    cursor: 'pointer',
                                    fontSize: '0.95rem',
                                    fontWeight: tabActivo === 'usuarios' ? 600 : 500,
                                    transition: 'all 0.2s ease',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: '8px'
                                }}
                            >
                                <Shield size={18} />
                                <span>Usuarios del Sistema</span>
                            </button>
                            <button
                                onClick={() => setTabActivo('clientes')}
                                style={{
                                    flex: 1,
                                    padding: '12px 24px',
                                    borderRadius: '12px',
                                    border: 'none',
                                    background: tabActivo === 'clientes' ? '#22c55e' : 'transparent',
                                    color: tabActivo === 'clientes' ? 'white' : '#64748b',
                                    cursor: 'pointer',
                                    fontSize: '0.95rem',
                                    fontWeight: tabActivo === 'clientes' ? 600 : 500,
                                    transition: 'all 0.2s ease',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: '8px'
                                }}
                            >
                                <User size={18} />
                                <span>Clientes</span>
                            </button>
                        </div>

                        {/* Filtros y Búsqueda */}
                        <div style={{
                            background: 'rgba(255, 255, 255, 0.95)',
                            borderRadius: '16px',
                            padding: '24px',
                            marginBottom: '24px',
                            boxShadow: '0 2px 10px rgba(0, 0, 0, 0.05)'
                        }}>
                            {tabActivo === 'usuarios' ? (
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
                                            placeholder="Buscar por nombre o email..."
                                            value={busquedaUsuario}
                                            onChange={(e) => setBusquedaUsuario(e.target.value)}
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
                                        value={filtroRol}
                                        onChange={(e) => setFiltroRol(e.target.value)}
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
                                        <option value="Todos">Todos los roles</option>
                                        <option value="Administrador">Administrador</option>
                                        <option value="Encargado_Cabanas">Encargado de Cabañas</option>
                                    </select>
                                    <select
                                        value={filtroEstadoUsuario}
                                        onChange={(e) => setFiltroEstadoUsuario(e.target.value)}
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
                                        <option value="Activo">Activo</option>
                                        <option value="Inactivo">Inactivo</option>
                                        <option value="Bloqueado">Bloqueado</option>
                                    </select>
                                </div>
                            ) : (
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
                                            placeholder="Buscar por nombre, RUT o email..."
                                            value={busquedaCliente}
                                            onChange={(e) => setBusquedaCliente(e.target.value)}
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
                                        value={filtroEstadoCliente}
                                        onChange={(e) => setFiltroEstadoCliente(e.target.value)}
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
                                        <option value="Activo">Activo</option>
                                        <option value="Inactivo">Inactivo</option>
                                    </select>
                                </div>
                            )}
                            <p style={{
                                fontSize: '0.9rem',
                                color: '#64748b',
                                margin: '16px 0 0 0'
                            }}>
                                {tabActivo === 'usuarios' 
                                    ? `${usuarios.length} usuario${usuarios.length !== 1 ? 's' : ''} encontrado${usuarios.length !== 1 ? 's' : ''}`
                                    : `${clientes.length} cliente${clientes.length !== 1 ? 's' : ''} encontrado${clientes.length !== 1 ? 's' : ''}`
                                }
                            </p>
                        </div>

                        {/* Tabla de Usuarios o Clientes */}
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
                                <p style={{ marginTop: '16px', color: '#64748b' }}>Cargando...</p>
                            </div>
                        ) : (
                            <div style={{
                                background: 'rgba(255, 255, 255, 0.95)',
                                borderRadius: '16px',
                                overflow: 'hidden',
                                boxShadow: '0 2px 10px rgba(0, 0, 0, 0.05)'
                            }}>
                                {tabActivo === 'usuarios' ? (
                                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                        <thead>
                                            <tr style={{ background: '#f8fafc', borderBottom: '2px solid #e2e8f0' }}>
                                                <th style={{ padding: '16px', textAlign: 'left', fontSize: '0.85rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Usuario</th>
                                                <th style={{ padding: '16px', textAlign: 'left', fontSize: '0.85rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Email</th>
                                                <th style={{ padding: '16px', textAlign: 'left', fontSize: '0.85rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Rol</th>
                                                <th style={{ padding: '16px', textAlign: 'left', fontSize: '0.85rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Estado</th>
                                                <th style={{ padding: '16px', textAlign: 'left', fontSize: '0.85rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Último Acceso</th>
                                                <th style={{ padding: '16px', textAlign: 'center', fontSize: '0.85rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Acciones</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {usuarios.length === 0 ? (
                                                <tr>
                                                    <td colSpan={6} style={{ padding: '48px', textAlign: 'center', color: '#94a3b8' }}>
                                                        No se encontraron usuarios
                                                    </td>
                                                </tr>
                                            ) : (
                                                usuarios.map((usuario) => (
                                                    <tr key={usuario.id_usuario} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                                        <td style={{ padding: '16px' }}>
                                                            <div>
                                                                <p style={{ margin: 0, fontWeight: 600, color: '#1e293b' }}>
                                                                    {usuario.nombre_completo}
                                                                </p>
                                                                <p style={{ margin: '4px 0 0 0', fontSize: '0.85rem', color: '#64748b' }}>
                                                                    @{usuario.nombre_usuario}
                                                                </p>
                                                            </div>
                                                        </td>
                                                        <td style={{ padding: '16px', color: '#64748b' }}>{usuario.email}</td>
                                                        <td style={{ padding: '16px' }}>
                                                            <span style={{
                                                                display: 'inline-block',
                                                                padding: '4px 12px',
                                                                borderRadius: '6px',
                                                                fontSize: '0.85rem',
                                                                fontWeight: 500,
                                                                ...getRolColor(usuario.rol)
                                                            }}>
                                                                {usuario.rol.replace('_', ' ')}
                                                            </span>
                                                        </td>
                                                        <td style={{ padding: '16px' }}>
                                                            <span style={{
                                                                display: 'inline-block',
                                                                padding: '4px 12px',
                                                                borderRadius: '6px',
                                                                fontSize: '0.85rem',
                                                                fontWeight: 500,
                                                                ...getEstadoColor(usuario.estado)
                                                            }}>
                                                                {usuario.estado}
                                                            </span>
                                                        </td>
                                                        <td style={{ padding: '16px', color: '#64748b', fontSize: '0.9rem' }}>
                                                            {usuario.ultimo_acceso ? formatDateTime(usuario.ultimo_acceso) : 'Nunca'}
                                                        </td>
                                                        <td style={{ padding: '16px' }}>
                                                            <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
                                                                <button
                                                                    onClick={() => handleAbrirModalUsuario(usuario, false)}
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
                                                                    onClick={() => handleAbrirModalUsuario(usuario, true)}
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
                                                            </div>
                                                        </td>
                                                    </tr>
                                                ))
                                            )}
                                        </tbody>
                                    </table>
                                ) : (
                                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                        <thead>
                                            <tr style={{ background: '#f8fafc', borderBottom: '2px solid #e2e8f0' }}>
                                                <th style={{ padding: '16px', textAlign: 'left', fontSize: '0.85rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Cliente</th>
                                                <th style={{ padding: '16px', textAlign: 'left', fontSize: '0.85rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>RUT</th>
                                                <th style={{ padding: '16px', textAlign: 'left', fontSize: '0.85rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Email</th>
                                                <th style={{ padding: '16px', textAlign: 'left', fontSize: '0.85rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Teléfono</th>
                                                <th style={{ padding: '16px', textAlign: 'left', fontSize: '0.85rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Estado</th>
                                                <th style={{ padding: '16px', textAlign: 'left', fontSize: '0.85rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Registro</th>
                                                <th style={{ padding: '16px', textAlign: 'center', fontSize: '0.85rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Acciones</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {clientes.length === 0 ? (
                                                <tr>
                                                    <td colSpan={7} style={{ padding: '48px', textAlign: 'center', color: '#94a3b8' }}>
                                                        No se encontraron clientes
                                                    </td>
                                                </tr>
                                            ) : (
                                                clientes.map((cliente) => (
                                                    <tr key={cliente.id_cliente} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                                        <td style={{ padding: '16px', fontWeight: 600, color: '#1e293b' }}>{cliente.nombre}</td>
                                                        <td style={{ padding: '16px', color: '#64748b', fontFamily: 'monospace' }}>{formatRUT(cliente.rut)}</td>
                                                        <td style={{ padding: '16px', color: '#64748b' }}>{cliente.email}</td>
                                                        <td style={{ padding: '16px', color: '#64748b' }}>{cliente.telefono}</td>
                                                        <td style={{ padding: '16px' }}>
                                                            <span style={{
                                                                display: 'inline-block',
                                                                padding: '4px 12px',
                                                                borderRadius: '6px',
                                                                fontSize: '0.85rem',
                                                                fontWeight: 500,
                                                                ...getEstadoColor(cliente.estado)
                                                            }}>
                                                                {cliente.estado}
                                                            </span>
                                                        </td>
                                                        <td style={{ padding: '16px', color: '#64748b', fontSize: '0.9rem' }}>
                                                            {formatDate(cliente.fecha_registro)}
                                                        </td>
                                                        <td style={{ padding: '16px' }}>
                                                            <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
                                                                <button
                                                                    onClick={() => handleAbrirModalCliente(cliente, false)}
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
                                                                    onClick={() => handleAbrirModalCliente(cliente, true)}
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
                                                            </div>
                                                        </td>
                                                    </tr>
                                                ))
                                            )}
                                        </tbody>
                                    </table>
                                )}
                            </div>
                        )}
                    </div>
                </main>
            </div>

            {/* Modal de Detalles/Edición */}
            {mostrarModal && (usuarioSeleccionado || clienteSeleccionado) && (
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
                                {modoEdicion 
                                    ? (usuarioSeleccionado ? 'Editar Usuario' : 'Editar Cliente')
                                    : (usuarioSeleccionado ? 'Detalles de Usuario' : 'Detalles de Cliente')
                                }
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

                        {usuarioSeleccionado ? (
                            modoEdicion ? (
                                /* Formulario de Edición Usuario */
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
                                        }}>Nombre Completo *</label>
                                        <input
                                            type="text"
                                            value={formDataUsuario.nombre_completo || ''}
                                            onChange={(e) => setFormDataUsuario({ ...formDataUsuario, nombre_completo: e.target.value })}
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
                                        }}>Nombre de Usuario *</label>
                                        <input
                                            type="text"
                                            value={formDataUsuario.nombre_usuario || ''}
                                            onChange={(e) => setFormDataUsuario({ ...formDataUsuario, nombre_usuario: e.target.value })}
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
                                        }}>Email *</label>
                                        <input
                                            type="email"
                                            value={formDataUsuario.email || ''}
                                            onChange={(e) => setFormDataUsuario({ ...formDataUsuario, email: e.target.value })}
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
                                        }}>Rol *</label>
                                        <select
                                            value={formDataUsuario.rol || 'Administrador'}
                                            onChange={(e) => setFormDataUsuario({ ...formDataUsuario, rol: e.target.value as any })}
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
                                            <option value="Administrador">Administrador</option>
                                            <option value="Encargado_Cabanas">Encargado de Cabañas</option>
                                        </select>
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
                                            value={formDataUsuario.estado || 'Activo'}
                                            onChange={(e) => setFormDataUsuario({ ...formDataUsuario, estado: e.target.value as any })}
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
                                            <option value="Activo">Activo</option>
                                            <option value="Inactivo">Inactivo</option>
                                            <option value="Bloqueado">Bloqueado</option>
                                        </select>
                                    </div>
                                    <div style={{
                                        display: 'flex',
                                        gap: '12px',
                                        marginTop: '8px'
                                    }}>
                                        <button
                                            onClick={handleGuardarUsuario}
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
                                /* Vista de Detalles Usuario */
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                                    <div>
                                        <label style={{
                                            fontSize: '0.85rem',
                                            fontWeight: 600,
                                            color: '#64748b',
                                            textTransform: 'uppercase',
                                            letterSpacing: '0.05em'
                                        }}>Nombre Completo</label>
                                        <p style={{
                                            marginTop: '4px',
                                            fontSize: '1.1rem',
                                            color: '#1e293b',
                                            fontWeight: 600
                                        }}>
                                            {usuarioSeleccionado.nombre_completo}
                                        </p>
                                    </div>
                                    <div>
                                        <label style={{
                                            fontSize: '0.85rem',
                                            fontWeight: 600,
                                            color: '#64748b',
                                            textTransform: 'uppercase',
                                            letterSpacing: '0.05em'
                                        }}>Nombre de Usuario</label>
                                        <p style={{
                                            marginTop: '4px',
                                            fontSize: '1rem',
                                            color: '#1e293b',
                                            fontFamily: 'monospace',
                                            fontWeight: 500
                                        }}>
                                            @{usuarioSeleccionado.nombre_usuario}
                                        </p>
                                    </div>
                                    <div>
                                        <label style={{
                                            fontSize: '0.85rem',
                                            fontWeight: 600,
                                            color: '#64748b',
                                            textTransform: 'uppercase',
                                            letterSpacing: '0.05em'
                                        }}>Email</label>
                                        <p style={{
                                            marginTop: '4px',
                                            fontSize: '1rem',
                                            color: '#1e293b'
                                        }}>
                                            {usuarioSeleccionado.email}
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
                                            }}>Rol</label>
                                            <p style={{ marginTop: '4px' }}>
                                                <span style={{
                                                    display: 'inline-block',
                                                    padding: '6px 12px',
                                                    borderRadius: '6px',
                                                    fontSize: '0.9rem',
                                                    fontWeight: 500,
                                                    ...getRolColor(usuarioSeleccionado.rol)
                                                }}>
                                                    {usuarioSeleccionado.rol.replace('_', ' ')}
                                                </span>
                                            </p>
                                        </div>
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
                                                    ...getEstadoColor(usuarioSeleccionado.estado)
                                                }}>
                                                    {usuarioSeleccionado.estado}
                                                </span>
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
                                        }}>Último Acceso</label>
                                        <p style={{
                                            marginTop: '4px',
                                            fontSize: '1rem',
                                            color: '#1e293b'
                                        }}>
                                            {usuarioSeleccionado.ultimo_acceso ? formatDateTime(usuarioSeleccionado.ultimo_acceso) : 'Nunca'}
                                        </p>
                                    </div>
                                    <div>
                                        <label style={{
                                            fontSize: '0.85rem',
                                            fontWeight: 600,
                                            color: '#64748b',
                                            textTransform: 'uppercase',
                                            letterSpacing: '0.05em'
                                        }}>Intentos Fallidos</label>
                                        <p style={{
                                            marginTop: '4px',
                                            fontSize: '1rem',
                                            color: usuarioSeleccionado.intentos_fallidos >= 3 ? '#dc2626' : '#1e293b',
                                            fontWeight: usuarioSeleccionado.intentos_fallidos >= 3 ? 600 : 400
                                        }}>
                                            {usuarioSeleccionado.intentos_fallidos} / 5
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
                                                setFormDataUsuario({
                                                    nombre_completo: usuarioSeleccionado.nombre_completo,
                                                    nombre_usuario: usuarioSeleccionado.nombre_usuario,
                                                    email: usuarioSeleccionado.email,
                                                    rol: usuarioSeleccionado.rol,
                                                    estado: usuarioSeleccionado.estado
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
                            )
                        ) : clienteSeleccionado ? (
                            modoEdicion ? (
                                /* Formulario de Edición Cliente */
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
                                            value={formDataCliente.nombre || ''}
                                            onChange={(e) => setFormDataCliente({ ...formDataCliente, nombre: e.target.value })}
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
                                        }}>RUT *</label>
                                        <input
                                            type="text"
                                            value={formDataCliente.rut || ''}
                                            onChange={(e) => setFormDataCliente({ ...formDataCliente, rut: e.target.value })}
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
                                        }}>Email *</label>
                                        <input
                                            type="email"
                                            value={formDataCliente.email || ''}
                                            onChange={(e) => setFormDataCliente({ ...formDataCliente, email: e.target.value })}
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
                                        }}>Teléfono *</label>
                                        <input
                                            type="text"
                                            value={formDataCliente.telefono || ''}
                                            onChange={(e) => setFormDataCliente({ ...formDataCliente, telefono: e.target.value })}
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
                                        }}>Dirección *</label>
                                        <textarea
                                            value={formDataCliente.direccion || ''}
                                            onChange={(e) => setFormDataCliente({ ...formDataCliente, direccion: e.target.value })}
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
                                            value={formDataCliente.estado || 'Activo'}
                                            onChange={(e) => setFormDataCliente({ ...formDataCliente, estado: e.target.value as any })}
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
                                            <option value="Activo">Activo</option>
                                            <option value="Inactivo">Inactivo</option>
                                        </select>
                                    </div>
                                    <div style={{
                                        display: 'flex',
                                        gap: '12px',
                                        marginTop: '8px'
                                    }}>
                                        <button
                                            onClick={handleGuardarCliente}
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
                                /* Vista de Detalles Cliente */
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
                                            {clienteSeleccionado.nombre}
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
                                            }}>RUT</label>
                                            <p style={{
                                                marginTop: '4px',
                                                fontSize: '1rem',
                                                color: '#1e293b',
                                                fontFamily: 'monospace',
                                                fontWeight: 500
                                            }}>
                                                {formatRUT(clienteSeleccionado.rut)}
                                            </p>
                                        </div>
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
                                                    ...getEstadoColor(clienteSeleccionado.estado)
                                                }}>
                                                    {clienteSeleccionado.estado}
                                                </span>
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
                                        }}>Email</label>
                                        <p style={{
                                            marginTop: '4px',
                                            fontSize: '1rem',
                                            color: '#1e293b',
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '8px'
                                        }}>
                                            <Mail size={16} color="#64748b" />
                                            {clienteSeleccionado.email}
                                        </p>
                                    </div>
                                    <div>
                                        <label style={{
                                            fontSize: '0.85rem',
                                            fontWeight: 600,
                                            color: '#64748b',
                                            textTransform: 'uppercase',
                                            letterSpacing: '0.05em'
                                        }}>Teléfono</label>
                                        <p style={{
                                            marginTop: '4px',
                                            fontSize: '1rem',
                                            color: '#1e293b',
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '8px'
                                        }}>
                                            <Phone size={16} color="#64748b" />
                                            {clienteSeleccionado.telefono}
                                        </p>
                                    </div>
                                    <div>
                                        <label style={{
                                            fontSize: '0.85rem',
                                            fontWeight: 600,
                                            color: '#64748b',
                                            textTransform: 'uppercase',
                                            letterSpacing: '0.05em'
                                        }}>Dirección</label>
                                        <p style={{
                                            marginTop: '4px',
                                            fontSize: '1rem',
                                            color: '#1e293b',
                                            display: 'flex',
                                            alignItems: 'flex-start',
                                            gap: '8px'
                                        }}>
                                            <MapPin size={16} color="#64748b" style={{ marginTop: '2px', flexShrink: 0 }} />
                                            {clienteSeleccionado.direccion}
                                        </p>
                                    </div>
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
                                            fontSize: '1rem',
                                            color: '#1e293b'
                                        }}>
                                            {formatDate(clienteSeleccionado.fecha_registro)}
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
                                                setFormDataCliente({
                                                    nombre: clienteSeleccionado.nombre,
                                                    rut: clienteSeleccionado.rut,
                                                    telefono: clienteSeleccionado.telefono,
                                                    email: clienteSeleccionado.email,
                                                    direccion: clienteSeleccionado.direccion,
                                                    estado: clienteSeleccionado.estado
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
                            )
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

