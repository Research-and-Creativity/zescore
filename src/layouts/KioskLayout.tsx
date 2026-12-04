import React from 'react'
import { Link } from 'react-router-dom'
import logo from '@/assets/zetech-logo.svg'
import KioskFooter from '@/components/common/KioskFooter'

interface KioskLayoutProps {
  readonly children: React.ReactNode
}

const KioskLayout: React.FC<KioskLayoutProps> = ({ children }) => {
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
          <span className="text-xs font-mono uppercase tracking-wider text-blue-600">
            Expo 2026
          </span>
        </div>
      </header>

      <main className="flex-1 w-full max-w-5xl mx-auto flex flex-col justify-center items-center px-6 py-10">
        {children}
      </main>

      <KioskFooter />
    </div>
  )
}

export default KioskLayout
