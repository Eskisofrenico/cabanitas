'use client'

import Image from 'next/image'
import { Mail, Phone, MapPin, Facebook, Instagram, Twitter } from 'lucide-react'

interface FooterProps {
  onScrollToSection?: (id: string) => void
}

export function Footer({ onScrollToSection }: FooterProps) {
  const scrollToSection = (id: string) => {
    if (onScrollToSection) {
      onScrollToSection(id)
    } else {
      const element = document.getElementById(id)
      if (element) {
        element.scrollIntoView({ behavior: 'smooth' })
      }
    }
  }

  return (
    <footer id="contacto" className="bg-gray-900 text-white" style={{ padding: 'calc(4rem * 1.03)' }}>
      <div className="container mx-auto px-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          <div>
            <div className="flex items-center gap-3 mb-4">
              <Image
                src="/logo.png"
                alt="Las Cabañitas Logo"
                width={300}
                height={150}
                className="rounded-lg"
                style={{ width: '210px', height: '90px' }}
              />
            </div>
            <p className="text-gray-400">
              Experiencias únicas en el sur de Chile
            </p>
          </div>

          <div>
            <h4 className="font-bold" style={{ color: '#ffffff' }}>Enlaces Rápidos</h4>
            <div style={{ height: '2vh', minHeight: '15px' }}>
              {/* Separación entre "Enlaces Rápidos" y la lista */}
            </div>
            <ul className="space-y-2 text-gray-400">
              <li><button onClick={() => scrollToSection('cabanas')} className="hover:text-white transition-colors">Cabañas</button></li>
              <li><button onClick={() => scrollToSection('promociones')} className="hover:text-white transition-colors">Promociones</button></li>
              <li><button onClick={() => scrollToSection('actividades')} className="hover:text-white transition-colors">Actividades</button></li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold" style={{ color: '#ffffff' }}>Contacto</h4>
            <div style={{ height: '2vh', minHeight: '15px' }}>
              {/* Separación entre "Contacto" y la lista */}
            </div>
            <ul className="space-y-2 text-gray-400">
              <li className="flex items-center gap-2">
                <Mail className="w-4 h-4" />
                info@lascabanitas.cl
              </li>
              <li className="flex items-center gap-2">
                <Phone className="w-4 h-4" />
                +56 9 1234 5678
              </li>
              <li className="flex items-center gap-2">
                <MapPin className="w-4 h-4" />
                Sur de Chile
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold" style={{ color: '#ffffff' }}>Síguenos</h4>
            <div style={{ height: '2vh', minHeight: '15px' }}>
              {/* Separación entre "Síguenos" y los iconos */}
            </div>
            <div className="flex gap-4">
              <button className="w-10 h-10 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center transition-all">
                <Facebook className="w-5 h-5" />
              </button>
              <button className="w-10 h-10 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center transition-all">
                <Instagram className="w-5 h-5" />
              </button>
              <button className="w-10 h-10 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center transition-all">
                <Twitter className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        <div style={{ height: '5vh', minHeight: '30px' }}>
          {/* Separación del 3% entre el contenido principal y el copyright */}
        </div>

        <div className="border-t border-gray-800 text-center text-gray-400">
          <div style={{ height: '2vh', minHeight: '20px' }}>
            {/* Separación entre la línea y el texto de copyright */}
          </div>
          <p>&copy; 2025 Las Cabañitas. Todos los derechos reservados.</p>
        </div>
      </div>
    </footer>
  )
}

