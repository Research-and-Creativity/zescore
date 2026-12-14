import React from 'react'
import { Link, useLocation } from 'react-router-dom'
import logo from '@/assets/zetech-logo.svg'
import KioskFooter from '@/components/common/KioskFooter'

interface KioskLayoutProps {
  readonly children: React.ReactNode
}

const KioskLayout: React.FC<KioskLayoutProps> = ({ children }) => {
  const location = useLocation()
  const currentStep = location.pathname.split('/')[2] || 'main'

  const steps = [
    { id: 'main', label: 'Awal' },
    { id: 'identification', label: '1. Input NIM/NIDN' },
    { id: 'team-select', label: '2. Pilih Tim' },
    { id: 'category-select', label: '3. Pilih Kategori' },
    { id: 'score-dosen', label: '4. Input Nilai Dosen' },
    { id: 'success', label: '5. Selesai' }
  ]

  const currentStepObj = steps.find(s => s.id === currentStep) || steps[0]
  const currentStepIndex = steps.findIndex(s => s.id === currentStep)

  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#060b19] flex flex-col font-sans antialiased select-none">
      <header className="border-b border-slate-200 bg-white">
        <div className="max-w-5xl mx-auto px-6 h-14 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <img src={logo} alt="ZeTech" className="h-6 w-auto" />
            <span className="text-sm font-semibold tracking-tight text-[#060b19]">
              ZeScore Kiosk
            </span>
          </Link>
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono uppercase tracking-wider text-blue-600">
              Expo 2026
            </span>
            <svg
              className="w-4 h-4 text-blue-500 rotate-180"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M5 12h14M12 5l7 7-7 7" />
            </svg>
          </div>
        </div>
      </header>

      {/* Progress Indicator Header */}
      <div className="border-b border-slate-200 bg-white sticky top-0 backdrop-blur-sm">
        <div className="max-w-5xl mx-auto px-6 py-2 flex items-center justify-between">
          <p className="text-xs font-mono uppercase tracking-wider text-slate-500">
            {currentStepObj.label}
          </p>
          <div className="flex gap-2">
            {steps.map((step, index) => (
              <div
                key={step.id}
                className={`w-2 h-2 rounded-full transition-colors ${index < steps.length - 1 ? 'border-2' : 'bg-blue-600'} ${index <= currentStepIndex ? 'bg-blue-600' : 'border-slate-300'}`}
              />
            ))}
          </div>
        </div>
      </div>

      <main className="flex-1 w-full max-w-5xl mx-auto flex flex-col justify-center items-center px-6 py-10">
        {children}
      </main>

      <KioskFooter />
    </div>
  )
}

export default KioskLayout
