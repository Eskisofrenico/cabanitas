'use client'

import Image from 'next/image'
import { Clock } from 'lucide-react'
import { formatCurrency } from '@/lib/utils'

const actividades = [
  {
    name: "Canopy",
    price: 15000,
    duration: "2 horas",
    description: "Adrenalina pura volando entre los árboles",
    image: "/actividades/canopy.jpg"
  },
  {
    name: "Termas Naturales",
    price: 8000,
    duration: "3 horas",
    description: "Relájate en aguas termales naturales",
    image: "/actividades/termas.jpg"
  },
  {
    name: "Senderismo Guiado",
    price: 5000,
    duration: "3 horas",
    description: "Explora la naturaleza con guías expertos",
    image: "/actividades/senderismo.jpg"
  },
  {
    name: "Rafting",
    price: 25000,
    duration: "4 horas",
    description: "Aventura extrema en rápidos",
    image: "/actividades/rafting.jpg"
  },
  {
    name: "Rápel",
    price: 18000,
    duration: "2 horas",
    description: "Desciende por cascadas naturales",
    image: "/actividades/rapel.jpg"
  }
]

export function ActividadesSection() {
  return (
    <section id="actividades" className="section">
      <div className="container mx-auto px-6">
        <div className="flex flex-col items-center animate-fadeInUp">
          <h2 className="text-4xl md:text-5xl font-bold mb-4 text-center">
            Actividades <span className="gradient-text">Recreativas</span>
          </h2>
          <p className="text-xl text-gray-600 max-w-2xl text-center">
            Vive aventuras inolvidables en el corazón de la naturaleza
          </p>
        </div>

        <div style={{ height: '3vh', minHeight: '40px' }}>
          {/* Separación entre el texto y las cards de actividades */}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {actividades.map((actividad, index) => (
            <div
              key={index}
              className="card-hover bg-white rounded-2xl overflow-hidden shadow-lg animate-fadeInUp"
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              <div className="relative h-48 overflow-hidden">
                <Image
                  src={actividad.image}
                  alt={actividad.name}
                  fill
                  className="object-cover"
                  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                />
              </div>
              <div className="p-6" style={{ padding: 'calc(1.5rem * 1.03)' }}>
                <h3 className="text-xl font-bold mb-2">{actividad.name}</h3>
                <p className="text-gray-600 text-sm">{actividad.description}</p>
                
                <div style={{ height: '2vh', minHeight: '15px' }}>
                  {/* Separación entre título/descripción y precio/duración */}
                </div>
                
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-2xl font-bold text-green-600">{formatCurrency(actividad.price)}</p>
                    <p className="text-sm text-gray-500">por persona</p>
                  </div>
                  <div className="text-right flex items-center gap-1">
                    <Clock className="w-4 h-4 text-gray-600" />
                    <p className="text-sm text-gray-600">{actividad.duration}</p>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

