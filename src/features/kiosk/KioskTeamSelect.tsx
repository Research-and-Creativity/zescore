import React, { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useKioskStore } from '@/store/useKioskStore'
import api from '@/config/api'

interface TeamOption {
  id: string
  teamName: string
  boothNumber: string
  submission?: { productName?: string } | null
}

const fetchTeams = () => api.get<TeamOption[]>('/kiosk/teams').then((r) => r.data)

// Tampilkan "NamaTim | NamaProject" (jika project-nya ada dari submission).
// Tim tanpa submission (manual/legacy) hanya menampilkan nama tim.
const formatTeamLabel = (team: TeamOption): string => {
  const projectName = team.submission?.productName?.trim()
  return projectName ? `${team.teamName} | ${projectName}` : team.teamName
}

const KioskTeamSelect: React.FC = () => {
  const { evaluator, setSelectedTeam, setStep, resetKiosk } = useKioskStore()
  const [search, setSearch] = useState('')
  const [allDone, setAllDone] = useState(false)

  const { data: teams = [], isLoading } = useQuery({
    queryKey: ['kiosk-teams'],
    queryFn: fetchTeams,
    // Tim yang baru ditolak admin langsung hilang dari grid kiosk.
    refetchInterval: 15_000,
    refetchOnWindowFocus: true,
  })

  useEffect(() => {
    if (!evaluator || evaluator.type !== 'LECTURER') return
    let cancelled = false
    api
      .post('/kiosk/lecturer-progress', { idNumber: evaluator.idNumber })
      .then((res) => {
        if (cancelled) return
        const done = Boolean(res.data?.data?.allDone)
        setAllDone(done)
      })
      .catch(() => {
        // Jangan blokir UI jika cek progress gagal.
      })
    return () => {
      cancelled = true
    }
  }, [evaluator])

  useEffect(() => {
    if (!allDone) return
    const t = setTimeout(() => resetKiosk(), 1800)
    return () => clearTimeout(t)
  }, [allDone, resetKiosk])

  if (!evaluator) return null

  const filtered = teams.filter(
    (t) =>
      t.teamName.toLowerCase().includes(search.toLowerCase()) ||
      t.boothNumber.toLowerCase().includes(search.toLowerCase()),
  )

  return (
    <div className="w-full max-w-3xl">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 pb-4 border-b border-[#e2e2dd]">
        <div>
          <p className="text-xs font-mono uppercase tracking-widest text-blue-600 mb-1">
            Langkah 02 / Pilih Tim
          </p>
          <h1 className="text-xl font-semibold text-[#111111]">
            {evaluator.name}{' '}
            <span className="text-sm font-mono font-normal text-[#666660]">
              ({evaluator.idNumber})
            </span>
          </h1>
        </div>
        <button
          onClick={resetKiosk}
          className="text-xs font-medium text-[#555550] hover:text-[#111111] border border-[#d6d6d0] bg-white px-3 py-1.5 rounded-sm self-start sm:self-auto"
        >
          Ganti Identitas
        </button>
      </div>

      {allDone && (
        <div className="mb-4 p-3 border border-emerald-300 bg-emerald-50 text-emerald-800 text-sm rounded-sm">
          Semua kategori untuk seluruh tim sudah dinilai. Mengarahkan kembali ke
          login kiosk...
        </div>
      )}

      <div className="mb-5">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari nama tim atau nomor stand (contoh: A1)..."
          className="w-full border border-[#d6d6d0] bg-white px-3.5 py-2.5 text-sm rounded-sm focus:outline-none focus:border-[#111111]"
        />
      </div>

      {isLoading ? (
        <div className="py-12 text-center text-sm text-[#666660]">
          Memuat daftar tim...
        </div>
      ) : filtered.length === 0 ? (
        <div className="py-12 text-center text-sm text-[#666660] bg-white border border-[#d6d6d0] rounded-sm">
          Tim tidak ditemukan.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filtered.map((team) => (
            <button
              key={team.id}
              onClick={() => {
                setSelectedTeam({
                  teamId: team.id,
                  teamName: team.teamName,
                  boothNumber: team.boothNumber,
                })
                setStep(evaluator.type === 'LECTURER' ? 'SCORE_DOSEN' : 'CATEGORY_SELECT')
              }}
              className="group text-left bg-white border border-slate-200 hover:border-blue-600 p-4 rounded-sm transition-colors flex flex-col justify-between"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-mono font-semibold bg-[#060b19] text-white px-2 py-0.5 rounded-sm">
                  {team.boothNumber}
                </span>
                <span className="text-xs text-slate-400 group-hover:text-blue-600">
                  -&gt;
                </span>
              </div>
              <p className="text-sm font-semibold text-[#111111]">
                {formatTeamLabel(team)}
              </p>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export default KioskTeamSelect
