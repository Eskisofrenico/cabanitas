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
    Edit,
    Save,
    X,
    AlertTriangle,
    CheckCircle,
    Filter
} from 'lucide-react'

interface InventarioItem {
    id_inventario: number
    id_cabana: number
    id_item: number
    cantidad_esperada: number
    cantidad_actual: number
    estado_general: 'Nuevo' | 'Bueno' | 'Regular' | 'Malo' | 'Requiere_Reemplazo'
    fecha_ultima_revision: string | null
    observaciones: string | null
    updated_at: string
    cabana: {
        id_cabana: number
        nombre: string
        codigo_cabana: string
    }
    item: {
        id_item: number
        nombre_item: string
        codigo_item: string
        categoria: string
        valor_reposicion: number | null
    }
}

interface Cabana {
    id_cabana: number
    nombre: string
    codigo_cabana: string
}

export default function EncargadoInventarioPage() {
    const router = useRouter()
    const supabase = createClient()
    
    const [sidebarOpen, setSidebarOpen] = useState(true)
    const [userEmail, setUserEmail] = useState<string>('')
    const [loading, setLoading] = useState(true)
    const [inventario, setInventario] = useState<InventarioItem[]>([])
    const [cabanas, setCabanas] = useState<Cabana[]>([])
    
    // Filtros
    const [filtroCabana, setFiltroCabana] = useState<string>('Todas')
    const [filtroCategoria, setFiltroCategoria] = useState<string>('Todas')
    const [filtroAlerta, setFiltroAlerta] = useState<string>('Todos')
    const [busqueda, setBusqueda] = useState('')
    
    // Edición
    const [itemEditando, setItemEditando] = useState<number | null>(null)
    const [mostrarModalEdicion, setMostrarModalEdicion] = useState(false)
    const [itemSeleccionado, setItemSeleccionado] = useState<InventarioItem | null>(null)
    const [formData, setFormData] = useState<{
        cantidad_actual: number
        estado_general: string
        observaciones: string
    }>({
        cantidad_actual: 0,
        estado_general: 'Bueno',
        observaciones: ''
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
    }, [userEmail, filtroCabana, filtroCategoria, filtroAlerta, busqueda])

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
            const { data: cabanasData, error: cabanasError } = await supabase
                .from('cabana')
                .select('id_cabana, nombre, codigo_cabana')
                .order('nombre')
            
            if (!cabanasError && cabanasData) {
                setCabanas(cabanasData as Cabana[])
            }
            
            // Cargar inventario
            let query = supabase
                .from('inventario_cabana')
                .select('*')
                .order('id_cabana', { ascending: true })
            
            // Aplicar filtro de cabaña
            if (filtroCabana !== 'Todas') {
                query = query.eq('id_cabana', parseInt(filtroCabana))
            }
            
            const { data: inventarioData, error: inventarioError } = await query
            
            if (inventarioError) {
                console.error('Error en consulta de inventario:', inventarioError)
                throw inventarioError
            }
            
            let inventarioFiltrado: any[] = (inventarioData || []) as any[]
            
            // Cargar cabañas y ítems por separado
            const idsCabanas = [...new Set(inventarioFiltrado.map((inv: any) => inv.id_cabana))]
            const idsItems = [...new Set(inventarioFiltrado.map((inv: any) => inv.id_item))]
            
            const cabanasMap = new Map<number, any>()
            const itemsMap = new Map<number, any>()
            
            if (idsCabanas.length > 0) {
                const { data: cabanasData } = await supabase
                    .from('cabana')
                    .select('id_cabana, nombre, codigo_cabana')
                    .in('id_cabana', idsCabanas)
                
                if (cabanasData) {
                    cabanasData.forEach((c: any) => {
                        cabanasMap.set(c.id_cabana, c)
                    })
                }
            }
            
            if (idsItems.length > 0) {
                const { data: itemsData } = await supabase
                    .from('item_inventario')
                    .select('id_item, nombre_item, codigo_item, categoria, valor_reposicion')
                    .in('id_item', idsItems)
                
                if (itemsData) {
                    itemsData.forEach((i: any) => {
                        itemsMap.set(i.id_item, i)
                    })
                }
            }
            
            // Combinar datos
            inventarioFiltrado = (inventarioFiltrado as any[]).map((inv: any) => ({
                ...inv,
                cabana: cabanasMap.get(inv.id_cabana),
                item: itemsMap.get(inv.id_item)
            }))
            
            // Ordenar por cabaña y luego por ítem
            inventarioFiltrado.sort((a: any, b: any) => {
                if (a.id_cabana !== b.id_cabana) {
                    return a.id_cabana - b.id_cabana
                }
                return a.id_item - b.id_item
            })
            
            // Filtrar por categoría
            if (filtroCategoria !== 'Todas') {
                inventarioFiltrado = inventarioFiltrado.filter((inv: any) => 
                    inv.item?.categoria === filtroCategoria
                )
            }
            
            // Filtrar por alerta (faltantes)
            if (filtroAlerta === 'Faltantes') {
                inventarioFiltrado = inventarioFiltrado.filter((inv: any) => 
                    inv.cantidad_actual < inv.cantidad_esperada
                )
            }
            
            // Filtrar por búsqueda
            if (busqueda) {
                const busquedaLower = busqueda.toLowerCase()
                inventarioFiltrado = inventarioFiltrado.filter((inv: any) => 
                    inv.item?.nombre_item.toLowerCase().includes(busquedaLower) ||
                    inv.item?.codigo_item.toLowerCase().includes(busquedaLower) ||
                    inv.cabana?.nombre.toLowerCase().includes(busquedaLower)
                )
            }
            
            setInventario(inventarioFiltrado as InventarioItem[])
            
        } catch (error) {
            console.error('Error al cargar inventario:', error)
        } finally {
            setLoading(false)
        }
    }

    const handleIniciarEdicion = (item: InventarioItem) => {
        setItemSeleccionado(item)
        setFormData({
            cantidad_actual: item.cantidad_actual,
            estado_general: item.estado_general,
            observaciones: item.observaciones || ''
        })
        setMostrarModalEdicion(true)
        setError(null)
        setSuccessMessage(null)
    }

    const handleCancelarEdicion = () => {
        setMostrarModalEdicion(false)
        setItemSeleccionado(null)
        setFormData({
            cantidad_actual: 0,
            estado_general: 'Bueno',
            observaciones: ''
        })
        setError(null)
    }

    const handleGuardar = async (idInventario: number) => {
        try {
            setGuardando(true)
            setError(null)
            
            if (formData.cantidad_actual < 0) {
                setError('La cantidad actual no puede ser negativa')
                return
            }
            
            const updateData: any = {
                cantidad_actual: formData.cantidad_actual,
                estado_general: formData.estado_general,
                observaciones: formData.observaciones || null,
                fecha_ultima_revision: new Date().toISOString().split('T')[0],
                updated_at: new Date().toISOString()
            }
            
            const { error: updateError } = await (supabase
                .from('inventario_cabana') as any)
                .update(updateData)
                .eq('id_inventario', idInventario)
            
            if (updateError) throw updateError
            
            setSuccessMessage('Inventario actualizado correctamente')
            setMostrarModalEdicion(false)
            setItemSeleccionado(null)
            await loadData()
            
            // Limpiar mensaje después de 3 segundos
            setTimeout(() => setSuccessMessage(null), 3000)
        } catch (err: any) {
            console.error('Error al guardar:', err)
            setError(err.message || 'Error al guardar los cambios')
        } finally {
            setGuardando(false)
        }
    }

    const handleLogout = async () => {
        await supabase.auth.signOut()
        router.push('/login')
    }

    const getEstadoColor = (estado: string): React.CSSProperties => {
        switch (estado) {
            case 'Nuevo':
                return { background: '#dbeafe', color: '#1e40af' }
            case 'Bueno':
                return { background: '#d1fae5', color: '#065f46' }
            case 'Regular':
                return { background: '#fef3c7', color: '#92400e' }
            case 'Malo':
                return { background: '#fee2e2', color: '#dc2626' }
            case 'Requiere_Reemplazo':
                return { background: '#fee2e2', color: '#991b1b' }
            default:
                return { background: '#f3f4f6', color: '#1f2937' }
        }
    }

    const navItems = [
        { name: 'Dashboard', icon: LayoutDashboard, href: '/encargado/dashboard', active: false },
        { name: 'Inventario', icon: Package, href: '/encargado/inventario', active: true },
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
                                    Gestión de Inventario
                                </h1>
                                <p style={{
                                    fontSize: '0.9rem',
                                    color: '#64748b',
                                    margin: '4px 0 0 0'
                                }}>
                                    Control de inventario por cabaña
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
                                border: '1px solid #fecaca',
                                color: '#991b1b',
                                padding: '12px 16px',
                                borderRadius: '8px',
                                marginBottom: '24px',
                                fontSize: '0.9rem',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px'
                            }}>
                                <AlertTriangle size={18} />
                                <span>{error}</span>
                            </div>
                        )}

                        {successMessage && (
                            <div style={{
                                background: '#d1fae5',
                                border: '1px solid #a7f3d0',
                                color: '#065f46',
                                padding: '12px 16px',
                                borderRadius: '8px',
                                marginBottom: '24px',
                                fontSize: '0.9rem',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px'
                            }}>
                                <CheckCircle size={18} />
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
                                        placeholder="Buscar ítem o cabaña..."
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
                                    {cabanas.map((cabana) => (
                                        <option key={cabana.id_cabana} value={cabana.id_cabana.toString()}>
                                            {cabana.nombre}
                                        </option>
                                    ))}
                                </select>

                                <select
                                    value={filtroCategoria}
                                    onChange={(e) => setFiltroCategoria(e.target.value)}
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
                                    <option value="Todas">Todas las categorías</option>
                                    <option value="Cocina">Cocina</option>
                                    <option value="Dormitorio">Dormitorio</option>
                                    <option value="Baño">Baño</option>
                                    <option value="Sala">Sala</option>
                                    <option value="Exterior">Exterior</option>
                                    <option value="Recreativo">Recreativo</option>
                                </select>

                                <select
                                    value={filtroAlerta}
                                    onChange={(e) => setFiltroAlerta(e.target.value)}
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
                                    <option value="Todos">Todos</option>
                                    <option value="Faltantes">Solo faltantes</option>
                                </select>
                            </div>

                            <p style={{
                                fontSize: '0.9rem',
                                color: '#64748b',
                                margin: 0
                            }}>
                                {inventario.length} ítem{inventario.length !== 1 ? 's' : ''} encontrado{inventario.length !== 1 ? 's' : ''}
                            </p>
                        </div>

                        {/* Tabla de Inventario */}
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
                                <p style={{ marginTop: '16px', color: '#64748b' }}>Cargando inventario...</p>
                            </div>
                        ) : (
                            <div style={{
                                background: 'rgba(255, 255, 255, 0.95)',
                                borderRadius: '16px',
                                overflow: 'hidden',
                                boxShadow: '0 2px 10px rgba(0, 0, 0, 0.05)'
                            }}>
                                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                    <thead>
                                        <tr style={{ background: '#f8fafc', borderBottom: '2px solid #e2e8f0' }}>
                                            <th style={{ padding: '16px', textAlign: 'left', fontSize: '0.85rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Cabaña</th>
                                            <th style={{ padding: '16px', textAlign: 'left', fontSize: '0.85rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Ítem</th>
                                            <th style={{ padding: '16px', textAlign: 'left', fontSize: '0.85rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Categoría</th>
                                            <th style={{ padding: '16px', textAlign: 'center', fontSize: '0.85rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Esperada</th>
                                            <th style={{ padding: '16px', textAlign: 'center', fontSize: '0.85rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Actual</th>
                                            <th style={{ padding: '16px', textAlign: 'center', fontSize: '0.85rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Estado</th>
                                            <th style={{ padding: '16px', textAlign: 'left', fontSize: '0.85rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Última Revisión</th>
                                            <th style={{ padding: '16px', textAlign: 'center', fontSize: '0.85rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Acciones</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {inventario.length === 0 ? (
                                            <tr>
                                                <td colSpan={8} style={{ padding: '48px', textAlign: 'center', color: '#94a3b8' }}>
                                                    No se encontraron ítems de inventario
                                                </td>
                                            </tr>
                                        ) : (
                                            inventario.map((item, index) => {
                                                const tieneAlerta = item.cantidad_actual < item.cantidad_esperada
                                                
                                                return (
                                                    <tr
                                                        key={item.id_inventario || `inventario-${index}`}
                                                        style={{ 
                                                            borderBottom: '1px solid #f1f5f9',
                                                            background: tieneAlerta ? '#fef3c7' : 'transparent'
                                                        }}
                                                    >
                                                        <td style={{ padding: '16px' }}>
                                                            <div>
                                                                <p style={{ margin: 0, fontWeight: 600, color: '#1e293b' }}>
                                                                    {item.cabana?.nombre || `Cabaña ${item.id_cabana}`}
                                                                </p>
                                                                <p style={{ margin: '4px 0 0 0', fontSize: '0.85rem', color: '#64748b', fontFamily: 'monospace' }}>
                                                                    {item.cabana?.codigo_cabana}
                                                                </p>
                                                            </div>
                                                        </td>
                                                        <td style={{ padding: '16px' }}>
                                                            <div>
                                                                <p style={{ margin: 0, fontWeight: 600, color: '#1e293b' }}>
                                                                    {item.item?.nombre_item || 'Ítem'}
                                                                </p>
                                                                <p style={{ margin: '4px 0 0 0', fontSize: '0.85rem', color: '#64748b', fontFamily: 'monospace' }}>
                                                                    {item.item?.codigo_item}
                                                                </p>
                                                            </div>
                                                        </td>
                                                        <td style={{ padding: '16px', color: '#64748b' }}>
                                                            {item.item?.categoria || '-'}
                                                        </td>
                                                        <td style={{ padding: '16px', textAlign: 'center', fontWeight: 600, color: '#1e293b' }}>
                                                            {item.cantidad_esperada}
                                                        </td>
                                                        <td style={{ padding: '16px', textAlign: 'center' }}>
                                                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                                                                <span style={{ 
                                                                    fontWeight: 600, 
                                                                    color: tieneAlerta ? '#dc2626' : '#1e293b' 
                                                                }}>
                                                                    {item.cantidad_actual}
                                                                </span>
                                                                {tieneAlerta && (
                                                                    <AlertTriangle size={16} color="#dc2626" />
                                                                )}
                                                            </div>
                                                        </td>
                                                        <td style={{ padding: '16px', textAlign: 'center' }}>
                                                            <span style={{
                                                                display: 'inline-block',
                                                                padding: '4px 12px',
                                                                borderRadius: '6px',
                                                                fontSize: '0.85rem',
                                                                fontWeight: 500,
                                                                ...getEstadoColor(item.estado_general)
                                                            }}>
                                                                {item.estado_general.replace('_', ' ')}
                                                            </span>
                                                        </td>
                                                        <td style={{ padding: '16px', color: '#64748b', fontSize: '0.9rem' }}>
                                                            {item.fecha_ultima_revision ? formatDate(item.fecha_ultima_revision) : 'Nunca'}
                                                        </td>
                                                        <td style={{ padding: '16px' }}>
                                                            <button
                                                                onClick={() => handleIniciarEdicion(item)}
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
                                                        </td>
                                                    </tr>
                                                )
                                            })
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </main>
            </div>

            {/* Modal de Edición */}
            {mostrarModalEdicion && itemSeleccionado && (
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
                onClick={handleCancelarEdicion}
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
                                Editar Inventario
                            </h2>
                            <button
                                onClick={handleCancelarEdicion}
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

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                            <div>
                                <label style={{
                                    fontSize: '0.85rem',
                                    fontWeight: 600,
                                    color: '#64748b',
                                    textTransform: 'uppercase',
                                    letterSpacing: '0.05em',
                                    marginBottom: '8px',
                                    display: 'block'
                                }}>Cabaña</label>
                                <p style={{
                                    fontSize: '1rem',
                                    fontWeight: 600,
                                    color: '#1e293b',
                                    margin: 0
                                }}>
                                    {itemSeleccionado.cabana?.nombre || `Cabaña ${itemSeleccionado.id_cabana}`} ({itemSeleccionado.cabana?.codigo_cabana})
                                </p>
                            </div>

                            <div>
                                <label style={{
                                    fontSize: '0.85rem',
                                    fontWeight: 600,
                                    color: '#64748b',
                                    textTransform: 'uppercase',
                                    letterSpacing: '0.05em',
                                    marginBottom: '8px',
                                    display: 'block'
                                }}>Ítem</label>
                                <p style={{
                                    fontSize: '1rem',
                                    fontWeight: 600,
                                    color: '#1e293b',
                                    margin: 0
                                }}>
                                    {itemSeleccionado.item?.nombre_item || 'Ítem'} ({itemSeleccionado.item?.codigo_item})
                                </p>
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
                                    }}>Cantidad Esperada</label>
                                    <p style={{
                                        fontSize: '1rem',
                                        fontWeight: 600,
                                        color: '#1e293b',
                                        margin: 0
                                    }}>
                                        {itemSeleccionado.cantidad_esperada}
                                    </p>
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
                                    }}>Cantidad Actual *</label>
                                    <input
                                        type="number"
                                        min={0}
                                        value={formData.cantidad_actual}
                                        onChange={(e) => setFormData({ ...formData, cantidad_actual: parseInt(e.target.value) || 0 })}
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
                                }}>Estado General *</label>
                                <select
                                    value={formData.estado_general}
                                    onChange={(e) => setFormData({ ...formData, estado_general: e.target.value })}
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
                                    <option value="Nuevo">Nuevo</option>
                                    <option value="Bueno">Bueno</option>
                                    <option value="Regular">Regular</option>
                                    <option value="Malo">Malo</option>
                                    <option value="Requiere_Reemplazo">Requiere Reemplazo</option>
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
                                }}>Observaciones</label>
                                <textarea
                                    value={formData.observaciones}
                                    onChange={(e) => setFormData({ ...formData, observaciones: e.target.value })}
                                    rows={4}
                                    placeholder="Notas sobre el estado del ítem..."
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
                                display: 'flex',
                                gap: '12px',
                                marginTop: '8px'
                            }}>
                                <button
                                    onClick={() => handleGuardar(itemSeleccionado.id_inventario)}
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
                                    onClick={handleCancelarEdicion}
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

