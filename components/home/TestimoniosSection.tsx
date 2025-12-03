'use client'

import { useState, useEffect } from 'react'
import { Star } from 'lucide-react'

const testimonials = [
  {
    name: "María González",
    rating: 5,
    comment: "Experiencia increíble, las cabañas son hermosas y la atención excelente. Volveremos sin duda.",
    date: "Noviembre 2025"
  },
  {
    name: "Juan Pérez",
    rating: 5,
    comment: "Lugar perfecto para desconectar. La naturaleza, las actividades y el servicio son de primera.",
    date: "Octubre 2025"
  },
  {
    name: "Carolina Silva",
    rating: 4,
    comment: "Muy recomendable para familias. Los niños disfrutaron mucho las actividades recreativas.",
    date: "Septiembre 2025"
  }
]

export function TestimoniosSection() {
  const [currentTestimonial, setCurrentTestimonial] = useState(0)

  // Auto-rotate testimonials
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTestimonial((prev) => (prev + 1) % testimonials.length)
    }, 5000)
    return () => clearInterval(interval)
  }, [])

  return (
    <section className="section bg-gradient-to-br from-green-50 to-emerald-50">
      <div className="container mx-auto px-6">
        <div className="flex flex-col items-center animate-fadeInUp">
          <h2 className="text-4xl md:text-5xl font-bold mb-4 text-center">
            Lo Que Dicen <span className="gradient-text">Nuestros Huéspedes</span>
          </h2>
          <p className="text-xl text-gray-600 max-w-2xl text-center flex items-center justify-center gap-2">
            Calificación promedio: <Star className="w-5 h-5 fill-yellow-400 text-yellow-400" /> 4.6/5
          </p>
        </div>

        <div style={{ height: '3vh', minHeight: '40px' }}>
          {/* Separación entre el texto y el contenido de testimonios */}
        </div>

        <div className="flex flex-col items-center">
          <div className="max-w-4xl w-full">
            <div className="bg-white rounded-2xl shadow-xl animate-fadeInUp" style={{ padding: 'calc(2rem * 1.03)' }}>
              <div className="flex items-center justify-center mb-4 gap-1">
                {[...Array(testimonials[currentTestimonial].rating)].map((_, i) => (
                  <Star key={i} className="w-6 h-6 fill-yellow-400 text-yellow-400" />
                ))}
              </div>
              <p className="text-xl text-gray-700 text-center mb-6 italic">
                "{testimonials[currentTestimonial].comment}"
              </p>
              <div className="text-center">
                <p className="font-bold text-lg">{testimonials[currentTestimonial].name}</p>
                <p className="text-gray-500">{testimonials[currentTestimonial].date}</p>
              </div>
            </div>
          </div>

          <div style={{ height: '2vh', minHeight: '20px' }}>
            {/* Separación del 2% entre la card y los dots */}
          </div>

          {/* Dots */}
          <div className="flex justify-center gap-2">
            {testimonials.map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrentTestimonial(index)}
                className={`w-3 h-3 rounded-full transition-all ${index === currentTestimonial ? 'bg-green-600 w-8' : 'bg-gray-300'
                  }`}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

