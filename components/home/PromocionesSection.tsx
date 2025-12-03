'use client'

import { Percent, Gift, Users } from 'lucide-react'

const promociones = [
  {
    icon: Percent,
    title: "20% OFF Temporada Baja",
    description: "Descuento especial de Junio a Noviembre",
    discount: "20%"
  },
  {
    icon: Gift,
    title: "4ta Noche Gratis",
    description: "En temporada alta, la cuarta noche es por nuestra cuenta",
    discount: "25%"
  },
  {
    icon: Users,
    title: "Descuento Familiar",
    description: "15% de descuento para grupos de 5 o más personas",
    discount: "15%"
  }
]

export function PromocionesSection() {
  return (
    <section id="promociones" className="section bg-gradient-to-br from-green-50 to-emerald-50">
      <div className="container mx-auto px-6">
        <div className="flex flex-col items-center animate-fadeInUp">
          <h2 className="text-4xl md:text-5xl font-bold mb-4 text-center">
            Promociones <span className="gradient-text">Especiales</span>
          </h2>
          <p className="text-xl text-gray-600 max-w-2xl text-center">
            Aprovecha nuestras ofertas exclusivas y ahorra en tu próxima estadía
          </p>
        </div>

        <div style={{ height: '3vh', minHeight: '40px' }}>
          {/* Separación entre el texto y las cards de promociones */}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {promociones.map((promo, index) => {
            const Icon = promo.icon
            return (
            <div
              key={index}
              className="card-hover bg-white rounded-2xl text-center shadow-lg animate-fadeInUp"
              style={{ animationDelay: `${index * 0.1}s`, padding: 'calc(2rem * 1.03)' }}
            >
              <div className="flex justify-center mb-4 animate-float" style={{ animationDelay: `${index * 0.5}s` }}>
                <Icon className="w-16 h-16 text-primary" />
              </div>
              <div className="inline-block bg-gradient-primary text-white px-4 py-2 rounded-full font-bold mb-4">
                {promo.discount} OFF
              </div>
              <h3 className="text-2xl font-bold mb-3">{promo.title}</h3>
              <p className="text-gray-600">{promo.description}</p>
            </div>
          )
          })}
        </div>
      </div>
    </section>
  )
}

