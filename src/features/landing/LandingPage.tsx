import React from 'react'
import { Link } from 'react-router-dom'
import zetechLogo from '@/assets/zetech-logo.svg'

export default function LandingPage(): React.JSX.Element {
  return (
    <div className="min-h-screen bg-[#f7f7f5] text-[#111111] flex flex-col justify-between font-sans antialiased">
      {/* Top Bar */}
      <header className="border-b border-[#e2e2dd] bg-[#f7f7f5]">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src={zetechLogo} alt="ZeTech" className="h-7 w-auto" />
            <span className="text-sm font-semibold tracking-tight text-[#111111]">
              ZeScore
            </span>
          </div>
          <Link
            to="/login"
            className="text-xs font-medium text-[#555550] hover:text-[#111111] border border-[#d6d6d0] px-3 py-1.5 rounded-sm transition-colors"
          >
            Login Panitia
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-5xl w-full mx-auto px-6 py-16 sm:py-24">
        <div className="max-w-2xl">
          <p className="text-xs font-mono uppercase tracking-widest text-[#666660] mb-4">
            ZeTech Expo System
          </p>
          <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight text-[#111111] leading-[1.12] mb-5">
            Pendataan Karya &amp; Penilaian Expo.
          </h1>
          <p className="text-base text-[#4a4a45] leading-relaxed mb-10">
            Satu portal untuk pendaftaran tim peserta expo serta kiosk penilaian
            terbuka bagi mahasiswa dan dosen juri.
          </p>
        </div>

        {/* Two Primary Actions */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-3xl">
          <Link
            to="/register"
            className="group block bg-white border border-[#d6d6d0] hover:border-[#111111] p-6 rounded-sm transition-colors"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-mono uppercase tracking-wider text-[#666660]">
                01 / Peserta
              </span>
              <span className="text-sm text-[#111111] group-hover:translate-x-0.5 transition-transform">
                →
              </span>
            </div>
            <h2 className="text-lg font-semibold text-[#111111] mb-1.5">
              Pendaftaran Karya Expo
            </h2>
            <p className="text-sm text-[#555550] leading-relaxed">
              Isi data tim, produk, mitra, anggota kelompok, tautan video,
              dokumen administrasi, dan unggah poster A3.
            </p>
          </Link>

          <Link
            to="/kiosk"
            className="group block bg-[#111111] border border-[#111111] hover:bg-[#222220] p-6 rounded-sm transition-colors text-white"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-mono uppercase tracking-wider text-[#a0a09a]">
                02 / Pengunjung &amp; Juri
              </span>
              <span className="text-sm text-white group-hover:translate-x-0.5 transition-transform">
                →
              </span>
            </div>
            <h2 className="text-lg font-semibold text-white mb-1.5">
              Buka Kiosk Penilaian
            </h2>
            <p className="text-sm text-[#c8c8c2] leading-relaxed">
              Masuk menggunakan NIM atau NIDN untuk memberikan vote poster
              maupun penilaian produk tim peserta.
            </p>
          </Link>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#e2e2dd]">
        <div className="max-w-5xl mx-auto px-6 py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-[#666660]">
          <span>ZeScore — ZeTech Expo</span>
          <span>Gunakan /kiosk langsung pada perangkat tablet panitia.</span>
        </div>
      </footer>
    </div>
  )
}
