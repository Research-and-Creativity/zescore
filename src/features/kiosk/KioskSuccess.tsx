import React, { useEffect, useState } from 'react'
import { useKioskStore } from '@/store/useKioskStore'

const KioskSuccess: React.FC = () => {
  const { selectedTeam, evaluator, resetKiosk } = useKioskStore()
  const [countdown, setCountdown] = useState(5)

  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) {
          clearInterval(timer)
          resetKiosk()
          return 0
        }
        return c - 1
      })
    }, 1000)
    return () => clearInterval(timer)
  }, [resetKiosk])

  const isStudent = evaluator?.type === 'STUDENT'

  return (
    <div className="w-full max-w-md bg-white border border-[#d6d6d0] rounded-sm p-8 text-center">
      <p className="text-xs font-mono uppercase tracking-widest text-blue-600 mb-2">
        Selesai
      </p>
      <h1 className="text-2xl font-semibold text-[#111111] mb-2">
        {isStudent ? 'Vote Tercatat' : 'Penilaian Tersimpan'}
      </h1>
      <p className="text-sm text-[#555550] mb-1">
        Terima kasih, <span className="font-medium text-[#111111]">{evaluator?.name}</span>.
      </p>
      {selectedTeam && (
        <p className="text-sm text-[#555550] mb-6">
          {isStudent ? 'Suara untuk' : 'Penilaian untuk'}{' '}
          <span className="font-semibold text-[#111111]">{selectedTeam.teamName}</span>{' '}
          berhasil disimpan.
        </p>
      )}

      <p className="text-xs font-mono text-[#666660] mb-5">
        Kembali otomatis dalam {countdown} detik
      </p>

      <button
        onClick={resetKiosk}
        className="w-full bg-[#060b19] hover:bg-blue-600 text-white text-sm font-medium py-2.5 px-4 rounded-sm transition-colors"
      >
        Selesai Sekarang
      </button>
    </div>
  )
}

export default KioskSuccess
