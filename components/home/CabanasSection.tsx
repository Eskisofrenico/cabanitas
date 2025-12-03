'use client'

import Image from 'next/image'
import Link from 'next/link'
import { formatCurrency } from '@/lib/utils'
import { Users, Bed, Bath } from 'lucide-react'
import { Button } from '@/components/ui/button'

const cabanas = [
  {
    id: 1,
    name: "El Roble",
    image: "/cabanas/EL_ROBLE.jpg",
    capacity: 6,
    bedrooms: 2,
    bathrooms: 2,
    price: 54000, // 10% off from 60000
    description: "Cabaña acogedora perfecta para familias"
  },
  {
    id: 2,
    name: "Los Coihues",
    image: "/cabanas/LOS_COIHUES.jpg",
    capacity: 4,
    bedrooms: 1,
    bathrooms: 1,
    price: 40500, // 10% off from 45000
    description: "Ideal para parejas o grupos pequeños"
  },
  {
    id: 3,
    name: "Alto Pinar",
    image: "/cabanas/ALTO_PINAR.jpg",
    capacity: 8,
    bedrooms: 3,
    bathrooms: 2,
    price: 72000, // 10% off from 80000
    description: "Espaciosa cabaña para grupos grandes"
  }
]

export function CabanasSection() {
  return (
    <>
      <div style={{ height: '5vh', minHeight: '40px' }}>
        {/* Separación del 5% entre HeroSection y Cabañas */}
      </div>
      <section id="cabanas" className="py-24 bg-gray-50/50">
      <div className="container mx-auto px-6">
        <div>
          {/* Div antes de "Nuestras Cabañas" */}
        </div>
        <div className="flex flex-col items-center animate-fadeInUp">
          <h2 className="text-4xl md:text-5xl font-bold mb-6 tracking-tight text-gray-900 text-center">
            Nuestras <span className="gradient-text">Cabañas</span>
          </h2>
          <p className="text-xl text-muted-foreground max-w-2xl leading-relaxed text-center">
            Elige la cabaña perfecta para tu estadía. Todas equipadas con todo lo necesario para tu comodidad y descanso.
          </p>
        </div>

        <div style={{ marginBottom: '2rem' }}>
          {/* Espaciado entre el texto y las cards de las cabañas */}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
          {cabanas.map((cabana, index) => (
            <div
              key={cabana.id}
              className="group bg-white rounded-3xl overflow-hidden border border-gray-100 shadow-sm hover:shadow-xl transition-all duration-300 animate-fadeInUp"
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              <div className="relative h-72 overflow-hidden">
                <Image
                  src={cabana.image}
                  alt={cabana.name}
                  fill
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                />
                <div className="absolute top-4 right-4 bg-white/95 backdrop-blur-md rounded-full shadow-sm" style={{ padding: '0.875rem 1.5rem' }}>
                  <span className="text-sm font-bold text-primary whitespace-nowrap">Desde {formatCurrency(cabana.price)}/noche</span>
                </div>
              </div>

              <div className="p-8" style={{ padding: 'calc(2rem * 1.04)' }}>
                <div>
                  <h3 className="text-2xl font-bold mb-3 text-gray-900">{cabana.name}</h3>
                  <p className="text-muted-foreground leading-relaxed">{cabana.description}</p>
                </div>

                <div style={{ height: '3vh', minHeight: '20px' }}>
                  {/* Separación del 3% entre título/descripción y características */}
                </div>

                <div className="flex items-center justify-between p-5 bg-gray-50 rounded-2xl">
                  <div className="flex flex-col items-center gap-2 text-gray-600 flex-1">
                    <Users className="w-6 h-6 text-primary" />
                    <span className="text-xs font-medium">{cabana.capacity} Pers.</span>
                  </div>
                  <div className="w-px h-10 bg-gray-200 mx-2" />
                  <div className="flex flex-col items-center gap-2 text-gray-600 flex-1">
                    <Bed className="w-6 h-6 text-primary" />
                    <span className="text-xs font-medium">{cabana.bedrooms} Dorm.</span>
                  </div>
                  <div className="w-px h-10 bg-gray-200 mx-2" />
                  <div className="flex flex-col items-center gap-2 text-gray-600 flex-1">
                    <Bath className="w-6 h-6 text-primary" />
                    <span className="text-xs font-medium">{cabana.bathrooms} Baños</span>
                  </div>
                </div>

                <div style={{ height: '3vh', minHeight: '20px' }}>
                  {/* Separación del 3% entre características y botón */}
                </div>

                <Link href="/cabanas" className="block">
                  <Button className="w-full rounded-xl h-12 text-base font-medium shadow-md hover:shadow-lg transition-all">
                    Ver Detalles
                  </Button>
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
    </>
  )
}

