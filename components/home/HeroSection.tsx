'use client'

import { useEffect, useRef } from 'react'

interface HeroSectionProps {
  onScrollToSection?: (id: string) => void
}

export function HeroSection({ onScrollToSection }: HeroSectionProps) {
  const videoRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.play().catch((error) => {
        console.error('Error al reproducir el video:', error)
      })
    }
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
  }

  return (
    <section id="inicio" className="relative min-h-screen flex items-center justify-center overflow-hidden pt-20">
      {/* Video Background */}
      <video
        ref={videoRef}
        autoPlay
        loop
        muted
        playsInline
        className="absolute inset-0 w-full h-full object-cover"
        style={{ minWidth: '100%', minHeight: '100%' }}
      >
        <source src="/header/header.mp4" type="video/mp4" />
      </video>
      
      {/* Overlay para mejorar legibilidad del texto */}
      <div className="absolute inset-0 bg-black/50"></div>

      {/* Content */}
      <div className="relative z-10 w-full flex flex-col items-center justify-center px-6 text-center pt-32 md:pt-40">
        <h1 className="text-5xl md:text-7xl font-bold mb-6 animate-fadeInUp drop-shadow-2xl" style={{ color: '#ffffff', textShadow: '2px 2px 8px rgba(0,0,0,0.8), 0 0 20px rgba(0,0,0,0.5)' }}>
          Vive la Naturaleza
        </h1>
        <p className="text-xl md:text-2xl text-white mb-8 max-w-3xl mx-auto animate-fadeInUp drop-shadow-lg" style={{ animationDelay: '0.2s', textShadow: '1px 1px 4px rgba(0,0,0,0.8), 0 0 10px rgba(0,0,0,0.5)' }}>
          Descubre el sur de Chile en nuestras acogedoras cabañas.<br />
          Experiencias únicas en contacto con la naturaleza.
        </p>
        <div className="animate-fadeInUp" style={{ animationDelay: '0.3s', height: '5vh', minHeight: '30px' }}>
          {/* Espaciado del 10% entre el texto y los botones */}
        </div>
        <div className="flex flex-col sm:flex-row gap-4 justify-center items-center animate-fadeInUp" style={{ animationDelay: '0.4s' }}>
          <button onClick={() => scrollToSection('cabanas')} className="btn-primary text-lg px-8 py-4 shadow-2xl">
            Reserva Ahora →
          </button>
          <button onClick={() => scrollToSection('actividades')} className="btn-secondary text-lg px-8 py-4 bg-white/20 backdrop-blur-sm border-2 border-white text-white hover:bg-white hover:text-green-600 shadow-xl">
            Ver Actividades
          </button>
        </div>
      </div>
    </section>
  )
}

