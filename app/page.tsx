'use client';

import { Navbar } from '@/components/home/Navbar'
import { HeroSection } from '@/components/home/HeroSection'
import { CabanasSection } from '@/components/home/CabanasSection'
import { PromocionesSection } from '@/components/home/PromocionesSection'
import { ActividadesSection } from '@/components/home/ActividadesSection'
import { TestimoniosSection } from '@/components/home/TestimoniosSection'
import { Footer } from '@/components/home/Footer'

export default function Home() {
  const scrollToSection = (id: string) => {
    const element = document.getElementById(id)
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' })
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      <Navbar onScrollToSection={scrollToSection} />
      <HeroSection onScrollToSection={scrollToSection} />
      <CabanasSection />
      
      <div style={{ height: '5vh', minHeight: '40px' }}>
        {/* Separación del 5% entre Cabañas y Promociones */}
      </div>
      
      <PromocionesSection />
      <ActividadesSection />
      <TestimoniosSection />
      
      <div style={{ height: '15vh', minHeight: '40px' }}>
        {/* Separación del 5% entre Testimonios y Footer */}
      </div>
      
      <Footer onScrollToSection={scrollToSection} />
    </div>
  )
}
