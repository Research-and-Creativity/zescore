import { useState, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import * as XLSX from 'xlsx'
import api from '@/config/api'

interface RecapEntry {
  teamId: string
  teamName: string
  boothNumber: string
  votesPoster: number
  votesProduct: number
  totalVotes: number
  assessorCount: number
  avgPoster: number
  avgProduct: number
  avgTotalScore: number
}

type SortKey = 'avgTotalScore' | 'avgPoster' | 'avgProduct' | 'totalVotes' | 'boothNumber'

const fetchRecap = () => api.get<RecapEntry[]>('/admin/recap').then((r) => r.data)

export default function RecapPage() {
  const [search, setSearch] = useState('')
  const [sortKey, setSortKey] = useState<SortKey>('avgTotalScore')
  const [sortAsc, setSortAsc] = useState(false)

  const { data: recap = [], isLoading } = useQuery({
    queryKey: ['admin-recap'],
    queryFn: fetchRecap,
  })

  const sorted = useMemo(() => {
    const filtered = recap.filter(
      (r) =>
        r.teamName.toLowerCase().includes(search.toLowerCase()) ||
        r.boothNumber.toLowerCase().includes(search.toLowerCase()),
    )
    return [...filtered].sort((a, b) => {
      const va = a[sortKey]
      const vb = b[sortKey]
      if (typeof va === 'string' && typeof vb === 'string') {
        return sortAsc ? va.localeCompare(vb) : vb.localeCompare(va)
      }
      return sortAsc ? Number(va) - Number(vb) : Number(vb) - Number(va)
    })
  }, [recap, search, sortKey, sortAsc])

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc(!sortAsc)
    } else {
      setSortKey(key)
      setSortAsc(false)
    }
  }

  const handleExport = () => {
    const rows = sorted.map((r, idx) => ({
      Rank: idx + 1,
      Stand: r.boothNumber,
      'Nama Tim': r.teamName,
      'Juri Dosen': r.assessorCount,
      'Vote Poster': r.votesPoster,
      'Vote Product': r.votesProduct,
      'Total Vote': r.totalVotes,
      'Nilai Poster': r.avgPoster.toFixed(1),
      'Nilai Product': r.avgProduct.toFixed(1),
      'Nilai Akhir': r.avgTotalScore.toFixed(1),
    }))
    const ws = XLSX.utils.json_to_sheet(rows)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Rekapitulasi')
    XLSX.writeFile(wb, `zescore-rekap-${new Date().toISOString().slice(0, 10)}.xlsx`)
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs font-mono uppercase tracking-widest text-blue-600">
            Hasil Penilaian
          </p>
          <h1 className="text-xl font-semibold text-[#060b19]">
            Rekapitulasi Nilai ({sorted.length} Tim)
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama tim atau stand..."
            className="border border-slate-300 bg-white px-3 py-2 text-sm rounded-sm focus:outline-none focus:border-blue-600 w-full sm:w-56"
          />
          <button
            onClick={handleExport}
            disabled={sorted.length === 0}
            className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-sm transition-colors disabled:opacity-40"
          >
            Export Excel
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-sm overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-xs font-mono uppercase tracking-wider text-slate-500">
              <th className="py-3 px-4">Rank</th>
              <th
                onClick={() => handleSort('boothNumber')}
                className="py-3 px-4 cursor-pointer hover:text-[#060b19]"
              >
                Stand
              </th>
              <th className="py-3 px-4">Nama Tim</th>
              <th className="py-3 px-4">Dosen</th>
              <th
                onClick={() => handleSort('totalVotes')}
                className="py-3 px-4 cursor-pointer hover:text-[#060b19]"
              >
                Vote Poster
              </th>
              <th
                onClick={() => handleSort('totalVotes')}
                className="py-3 px-4 cursor-pointer hover:text-[#060b19]"
              >
                Vote Product
              </th>
              <th
                onClick={() => handleSort('avgPoster')}
                className="py-3 px-4 cursor-pointer hover:text-[#060b19]"
              >
                Nilai Poster
              </th>
              <th
                onClick={() => handleSort('avgProduct')}
                className="py-3 px-4 cursor-pointer hover:text-[#060b19]"
              >
                Nilai Product
              </th>
              <th
                onClick={() => handleSort('avgTotalScore')}
                className="py-3 px-4 cursor-pointer hover:text-[#060b19] text-right"
              >
                Nilai Akhir
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {isLoading ? (
              <tr>
                <td colSpan={9} className="py-8 text-center text-slate-500">
                  Memuat rekapitulasi...
                </td>
              </tr>
            ) : sorted.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-8 text-center text-slate-500">
                  Belum ada data rekapitulasi.
                </td>
              </tr>
            ) : (
              sorted.map((r, idx) => (
                <tr key={r.teamId} className="hover:bg-slate-50/80">
                  <td className="py-3 px-4 font-mono text-xs text-slate-500">
                    #{idx + 1}
                  </td>
                  <td className="py-3 px-4">
                    <span className="inline-block font-mono text-xs font-semibold bg-slate-100 text-[#060b19] border border-slate-300 px-2 py-0.5 rounded-sm">
                      {r.boothNumber}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-medium text-[#060b19]">{r.teamName}</td>
                  <td className="py-3 px-4 font-mono text-slate-600">{r.assessorCount ?? 0}</td>
                  <td className="py-3 px-4 font-mono text-slate-600">
                    {r.votesPoster ?? 0}
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-600">
                    {r.votesProduct ?? 0}
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-700">
                    {r.avgPoster.toFixed(1)}
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-700">
                    {r.avgProduct.toFixed(1)}
                  </td>
                  <td className="py-3 px-4 font-mono font-semibold text-[#060b19] text-right">
                    {r.avgTotalScore.toFixed(1)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
