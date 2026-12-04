// src/features/kiosk/KioskPage.tsx
import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '@/config/api'
import { useKioskStore } from '@/store/useKioskStore'
import KioskMain           from './KioskMain'
import KioskTeamSelect      from './KioskTeamSelect'
import KioskCategorySelect from './KioskCategorySelect'
import KioskScoreDosen     from './KioskScoreDosen'
import KioskSuccess        from './KioskSuccess'

/**
 * Flow (mesin kasir publik, tanpa auth):
 *  IDENTIFICATION  → KioskMain (input NIM/NIDN)
 *  TEAM_SELECT     → KioskTeamSelect (pilih tim dari grid)
 *  CATEGORY_SELECT → KioskCategorySelect (pilih poster/product/keduanya)
 *  SCORE_DOSEN     → KioskScoreDosen (input nilai 0-100)
 *  SUCCESS         → KioskSuccess (auto-reset 5 detik)
 */
const KioskPage: React.FC = () => {
  const { step } = useKioskStore()
  const [isOpen, setIsOpen] = useState<boolean | null>(null)

  useEffect(() => {
    api
      .get<{ isOpen: boolean }>('/kiosk/status')
      .then((res) => setIsOpen(res.data.isOpen))
      .catch(() => setIsOpen(false))
  }, [])

  if (isOpen === null) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-sm text-[#555550]">
        Memeriksa status kiosk...
      </div>
    )
  }

  if (!isOpen) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-white border border-[#d6d6d0] rounded-sm p-8 text-center">
          <p className="text-xs font-mono uppercase tracking-widest text-[#666660] mb-2">
            Kiosk Terkunci
          </p>
          <h1 className="text-xl font-semibold text-[#111111] mb-2">
            Penilaian Expo Belum Dibuka
          </h1>
          <p className="text-sm text-[#555550] mb-6 leading-relaxed">
            Halaman penilaian hanya dapat diakses saat hari-H expo setelah dibuka oleh panitia.
          </p>
          <Link
            to="/"
            className="inline-block text-sm font-medium bg-[#111111] text-white px-4 py-2 rounded-sm hover:bg-[#222220]"
          >
            Kembali ke Beranda
          </Link>
        </div>
      </div>
    )
  }

  if (step === 'TEAM_SELECT')     return <KioskTeamSelect />
  if (step === 'CATEGORY_SELECT') return <KioskCategorySelect />
  if (step === 'SCORE_DOSEN')     return <KioskScoreDosen />
  if (step === 'SUCCESS')         return <KioskSuccess />
  return <KioskMain />
}

export default KioskPage
