import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '@/config/api'
import zetechLogo from '@/assets/zetech-logo.svg'

export default function LandingPage(): React.JSX.Element {
  const [kioskOpen, setKioskOpen] = useState<boolean>(false)

  useEffect(() => {
    api
      .get<{ isOpen: boolean }>('/kiosk/status')
      .then((res) => setKioskOpen(res.data.isOpen))
      .catch(() => setKioskOpen(false))
  }, [])
  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#060b19] flex flex-col justify-between font-sans antialiased">
      {/* Top Bar */}
      <header className="border-b border-slate-200 bg-white">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src={zetechLogo} alt="ZeTech" className="h-7 w-auto" />
            <span className="text-sm font-semibold tracking-tight text-[#060b19]">
              ZeScore
            </span>
          </div>
          <Link
            to="/login"
            className="text-xs font-medium text-slate-600 hover:text-[#060b19] border border-slate-300 px-3 py-1.5 rounded-sm transition-colors"
          >
            Login Panitia
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-5xl w-full mx-auto px-6 py-16 sm:py-24">
        <div className="max-w-2xl">
          <p className="text-xs font-mono uppercase tracking-widest text-blue-600 mb-4">
            ZeTech Expo System
          </p>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-[#060b19] leading-[1.12] mb-5">
            Pendataan Karya &amp; Penilaian Expo.
          </h1>
          <p className="text-base text-slate-600 leading-relaxed mb-10">
            Satu portal untuk pendaftaran tim peserta expo serta kiosk penilaian
            terbuka bagi mahasiswa dan dosen juri.
          </p>
        </div>

        {/* Two Primary Actions */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-3xl">
          <Link
            to="/register"
            className="group block bg-white border border-slate-200 hover:border-blue-600 p-6 rounded-sm transition-colors"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-mono uppercase tracking-wider text-slate-500">
                01 / Peserta
              </span>
              <span className="text-sm text-blue-600 group-hover:translate-x-0.5 transition-transform">
                -&gt;
              </span>
            </div>
            <h2 className="text-lg font-semibold text-[#060b19] mb-1.5">
              Pendaftaran Karya Expo
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Isi data tim, produk, mitra, anggota kelompok, tautan video,
              dokumen administrasi, dan unggah poster A3.
            </p>
          </Link>

          {kioskOpen ? (
            <Link
              to="/kiosk"
              className="group block bg-[#060b19] border border-[#060b19] hover:bg-blue-600 hover:border-blue-600 p-6 rounded-sm transition-colors text-white"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-mono uppercase tracking-wider text-sky-400 group-hover:text-blue-100">
                  02 / Pengunjung &amp; Juri
                </span>
                <span className="text-sm text-white group-hover:translate-x-0.5 transition-transform">
                  -&gt;
                </span>
              </div>
              <h2 className="text-lg font-semibold text-white mb-1.5">
                Buka Kiosk Penilaian
              </h2>
              <p className="text-sm text-slate-300 group-hover:text-blue-100 leading-relaxed">
                Masuk menggunakan NIM atau NIDN untuk memberikan vote poster
                maupun penilaian produk tim peserta.
              </p>
            </Link>
          ) : (
            <div className="block bg-slate-100 border border-slate-200 p-6 rounded-sm text-slate-500 cursor-not-allowed">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-mono uppercase tracking-wider">
                  02 / Pengunjung &amp; Juri
                </span>
                <span className="text-[11px] font-mono uppercase border border-slate-300 px-2 py-0.5 rounded-sm text-slate-600 bg-white">
                  Belum Dibuka
                </span>
              </div>
              <h2 className="text-lg font-semibold text-slate-700 mb-1.5">
                Kiosk Penilaian
              </h2>
              <p className="text-sm text-slate-500 leading-relaxed">
                Penilaian akan dibuka oleh panitia saat hari-H expo berlangsung.
              </p>
            </div>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-5xl mx-auto px-6 py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-slate-500">
          <span>ZeScore - ZeTech Expo</span>
          <span>Gunakan /kiosk langsung pada perangkat tablet panitia.</span>
        </div>
      </footer>
    </div>
  )
}
