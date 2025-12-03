'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useState, useEffect } from 'react'

interface NavbarProps {
  onScrollToSection?: (id: string) => void
}

export function Navbar({ onScrollToSection }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [isScrolled, setIsScrolled] = useState(false)

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50)
    }
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const scrollToSection = (id: string) => {
    if (onScrollToSection) {
      onScrollToSection(id)
    } else {
      const element = document.getElementById(id)
      if (element) {
        element.scrollIntoView({ behavior: 'smooth' })
      }
    }
    setMobileMenuOpen(false)
  }

  return (
    <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${isScrolled ? 'bg-gray-900/95 backdrop-blur-md shadow-lg' : 'bg-transparent'
      }`}>
      <div className="container mx-auto px-8 py-6">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <div className="flex items-center animate-slideInLeft">
            <Image
              src="/logo.png"
              alt="Las Cabañitas Logo"
              width={600}
              height={600}
              className="rounded-lg"
              style={{ width: '210px', height: '90px' }}
            />
          </div>

          {/* Desktop Menu */}
          <div className="hidden md:flex items-center gap-10 animate-fadeIn">
            <button onClick={() => scrollToSection('inicio')} className="text-white hover:text-green-300 font-medium transition-colors px-2 py-1">
              Inicio
            </button>
            <button onClick={() => scrollToSection('cabanas')} className="text-white hover:text-green-300 font-medium transition-colors px-2 py-1">
              Cabañas
            </button>
            <button onClick={() => scrollToSection('promociones')} className="text-white hover:text-green-300 font-medium transition-colors px-2 py-1">
              Promociones
            </button>
            <button onClick={() => scrollToSection('actividades')} className="text-white hover:text-green-300 font-medium transition-colors px-2 py-1">
              Actividades
            </button>
            <button onClick={() => scrollToSection('contacto')} className="text-white hover:text-green-300 font-medium transition-colors px-2 py-1">
              Contacto
            </button>
          </div>

          {/* Auth Buttons */}
          <div className="hidden md:flex items-center gap-6 animate-slideInRight">
            <Link href="/login" className="text-white hover:text-green-300 font-medium transition-colors px-4 py-2">
              Iniciar Sesión
            </Link>
            <Link href="/register" className="btn-primary px-6 py-3">
              Registrarse
            </Link>
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden text-white p-2"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              {mobileMenuOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden mt-4 pb-4 animate-fadeInUp">
            <div className="flex flex-col gap-4">
              <button onClick={() => scrollToSection('inicio')} className="text-white hover:text-green-300 font-medium text-left">
                Inicio
              </button>
              <button onClick={() => scrollToSection('cabanas')} className="text-white hover:text-green-300 font-medium text-left">
                Cabañas
              </button>
              <button onClick={() => scrollToSection('promociones')} className="text-white hover:text-green-300 font-medium text-left">
                Promociones
              </button>
              <button onClick={() => scrollToSection('actividades')} className="text-white hover:text-green-300 font-medium text-left">
                Actividades
              </button>
              <button onClick={() => scrollToSection('contacto')} className="text-white hover:text-green-300 font-medium text-left">
                Contacto
              </button>
              <div className="flex flex-col gap-2 pt-4 border-t border-white/20">
                <button className="btn-secondary w-full text-white border-white hover:bg-white hover:text-green-600">
                  Iniciar Sesión
                </button>
                <button className="btn-primary w-full">
                  Registrarse
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </nav>
  )
}

