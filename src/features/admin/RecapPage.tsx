import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import * as XLSX from 'xlsx'
import api from '@/config/api'

type SubmissionStatus = 'PENDING' | 'APPROVED' | 'REJECTED'

interface RecapEntry {
  teamId: string
  teamName: string
  boothNumber: string
  status: SubmissionStatus | null
  isManual: boolean
  votesPoster: number
  votesProduct: number
  totalVotes: number
  assessorCount: number
  avgPoster: number
  avgProduct: number
  avgTotalScore: number
  posterScoreCount: number
  productScoreCount: number
  isScored: boolean
  mainRank: number | null
  posterVoteRank: number | null
  productVoteRank: number | null
  overallVoteRank: number | null
  isPosterFavorite: boolean
  isProductFavorite: boolean
  isOverallFavorite: boolean
}

type SortKey =
  | 'mainRank'
  | 'boothNumber'
  | 'teamName'
  | 'status'
  | 'assessorCount'
  | 'votesPoster'
  | 'votesProduct'
  | 'totalVotes'
  | 'avgPoster'
  | 'avgProduct'
  | 'avgTotalScore'

type VoteRankKey = 'posterVoteRank' | 'productVoteRank' | 'overallVoteRank'

const fetchRecap = () => api.get<RecapEntry[]>('/admin/recap').then((r) => r.data)

const STATUS_LABEL: Record<SubmissionStatus, string> = {
  PENDING: 'Menunggu',
  APPROVED: 'Disetujui',
  REJECTED: 'Ditolak',
}

const STATUS_STYLE: Record<SubmissionStatus, string> = {
  PENDING: 'border-amber-300 bg-amber-50 text-amber-700',
  APPROVED: 'border-emerald-300 bg-emerald-50 text-emerald-700',
  REJECTED: 'border-red-300 bg-red-50 text-red-700',
}

const getRankColor = (rank: number): string => {
  if (rank === 1) return 'border-amber-400 bg-amber-50 text-amber-700'
  if (rank === 2) return 'border-slate-400 bg-slate-100 text-slate-600'
  if (rank === 3) return 'border-orange-400 bg-orange-50 text-orange-700'
  return 'border-slate-200 bg-slate-50 text-slate-500'
}

const getBadgeStyle = (label: string): string => {
  if (label === 'Juara 1') return 'border-amber-300 bg-amber-50 text-amber-700'
  if (label === 'Juara 2') return 'border-slate-300 bg-slate-100 text-slate-600'
  if (label === 'Juara 3') return 'border-orange-300 bg-orange-50 text-orange-700'
  if (label.startsWith('Favorit')) return 'border-blue-300 bg-blue-50 text-blue-700'
  return 'border-slate-200 bg-slate-50 text-slate-500'
}

const compareBooth = (a: string, b: string): number => {
  const na = Number(a)
  const nb = Number(b)
  if (!Number.isNaN(na) && !Number.isNaN(nb) && na !== nb) return na - nb
  return a.localeCompare(b)
}

const getKeteranganLabels = (entry: RecapEntry): string[] => {
  const labels: string[] = []
  if (entry.mainRank != null && entry.mainRank <= 3) {
    labels.push(`Juara ${entry.mainRank}`)
  }
  if (entry.isPosterFavorite) labels.push('Favorit Poster')
  if (entry.isProductFavorite) labels.push('Favorit Product')
  if (entry.isOverallFavorite) labels.push('Favorit Keseluruhan')
  if (!entry.isScored) labels.push('Belum dinilai')
  return labels
}

const buildKeterangan = (entry: RecapEntry): string => {
  const labels = getKeteranganLabels(entry)
  return labels.length > 0 ? labels.join('; ') : '-'
}

const buildVoteKeterangan = (entry: RecapEntry): string => {
  const labels: string[] = []
  if (entry.isPosterFavorite) labels.push('Favorit Poster')
  if (entry.isProductFavorite) labels.push('Favorit Product')
  if (entry.isOverallFavorite) labels.push('Favorit Keseluruhan')
  if (labels.length > 0) return labels.join('; ')
  return entry.totalVotes === 0 ? 'Belum ada vote' : '-'
}

const formatScore = (value: number, count: number): number | string =>
  count > 0 ? Number(value.toFixed(1)) : '-'

const getTopFavorites = (entries: RecapEntry[], key: VoteRankKey): RecapEntry[] =>
  entries
    .filter((entry) => entry[key] != null)
    .sort((a, b) => (a[key] as number) - (b[key] as number))
    .slice(0, 3)

function SortableTh({
  label,
  sortKey,
  activeKey,
  ascending,
  onSort,
  className = '',
}: {
  label: string
  sortKey: SortKey
  activeKey: SortKey
  ascending: boolean
  onSort: (key: SortKey) => void
  className?: string
}) {
  return (
    <th
      onClick={() => onSort(sortKey)}
      className={`py-3 px-4 cursor-pointer select-none hover:text-[#060b19] ${className}`}
    >
      {label}
      {activeKey === sortKey && (
        <span className="ml-1 text-[10px]">{ascending ? '↑' : '↓'}</span>
      )}
    </th>
  )
}

function FavoriteCard({
  title,
  entries,
  rankKey,
  getVotes,
}: {
  title: string
  entries: RecapEntry[]
  rankKey: VoteRankKey
  getVotes: (entry: RecapEntry) => number
}) {
  return (
    <div className="bg-white border border-slate-200 rounded-sm">
      <div className="px-4 py-3 border-b border-slate-200">
        <p className="text-xs font-mono uppercase tracking-wider text-slate-500">
          {title}
        </p>
        <p className="mt-1 text-sm font-semibold text-[#060b19]">
          Top 3 vote
        </p>
      </div>
      {entries.length === 0 ? (
        <p className="px-4 py-4 text-sm text-slate-400">Belum ada vote.</p>
      ) : (
        <div className="divide-y divide-slate-100">
          {entries.map((entry) => {
            const rank = entry[rankKey] as number
            return (
              <div
                key={entry.teamId}
                className="px-4 py-2.5 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-6 shrink-0 font-mono text-xs text-slate-500">
                    #{rank}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm text-[#060b19] truncate">
                      {entry.teamName}
                    </p>
                    <p className="text-xs text-slate-500">
                      Stand {entry.boothNumber}
                    </p>
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <p className="font-mono text-sm font-medium text-[#060b19]">
                    {getVotes(entry)}
                  </p>
                  <p className="text-[11px] text-slate-400">vote</p>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default function RecapPage() {
  const [search, setSearch] = useState('')
  const [sortKey, setSortKey] = useState<SortKey>('mainRank')
  const [sortAsc, setSortAsc] = useState(true)

  const { data: recap = [], isLoading } = useQuery({
    queryKey: ['admin-recap'],
    queryFn: fetchRecap,
    // Polling ringan supaya vote/nilai yang masuk dari kiosk ikut ter-update.
    refetchInterval: 15_000,
    refetchOnWindowFocus: true,
  })

  const sorted = useMemo(() => {
    const query = search.toLowerCase()
    const filtered = recap.filter(
      (entry) =>
        entry.teamName.toLowerCase().includes(query) ||
        entry.boothNumber.toLowerCase().includes(query),
    )

    return [...filtered].sort((a, b) => {
      if (sortKey === 'mainRank') {
        const aRank = a.mainRank
        const bRank = b.mainRank
        if (aRank == null && bRank == null) {
          return compareBooth(a.boothNumber, b.boothNumber)
        }
        if (aRank == null) return 1
        if (bRank == null) return -1
        return (aRank - bRank) * (sortAsc ? 1 : -1)
      }

      const av = a[sortKey]
      const bv = b[sortKey]
      // Nilai kosong selalu di bawah, apa pun arah sort-nya.
      if (av == null && bv == null) {
        return compareBooth(a.boothNumber, b.boothNumber)
      }
      if (av == null) return 1
      if (bv == null) return -1

      const direction = sortAsc ? 1 : -1
      if (typeof av === 'string' || typeof bv === 'string') {
        return (
          String(av).localeCompare(String(bv), 'id', { numeric: true }) *
          direction
        )
      }
      return (Number(av) - Number(bv)) * direction
    })
  }, [recap, search, sortKey, sortAsc])

  const posterFavorites = useMemo(
    () => getTopFavorites(recap, 'posterVoteRank'),
    [recap],
  )
  const productFavorites = useMemo(
    () => getTopFavorites(recap, 'productVoteRank'),
    [recap],
  )
  const overallFavorites = useMemo(
    () => getTopFavorites(recap, 'overallVoteRank'),
    [recap],
  )

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc(!sortAsc)
      return
    }
    setSortKey(key)
    setSortAsc(key === 'teamName' || key === 'boothNumber' || key === 'status')
  }

  const handleReset = () => {
    setSearch('')
    setSortKey('mainRank')
    setSortAsc(true)
  }

  const handleExport = () => {
    const mainSorted = [...recap].sort((a, b) => {
      const aRank = a.mainRank ?? Number.POSITIVE_INFINITY
      const bRank = b.mainRank ?? Number.POSITIVE_INFINITY
      if (aRank !== bRank) return aRank - bRank
      return compareBooth(a.boothNumber, b.boothNumber)
    })

    const recapRows = mainSorted.map((entry) => ({
      'Rank Dosen': entry.mainRank ?? '-',
      Stand: entry.boothNumber,
      'Nama Tim': entry.teamName,
      Status: entry.status ? STATUS_LABEL[entry.status] : 'Manual',
      'Juri Dosen': entry.assessorCount,
      'Vote Poster': entry.votesPoster,
      'Vote Product': entry.votesProduct,
      'Total Vote': entry.totalVotes,
      'Nilai Poster': formatScore(entry.avgPoster, entry.posterScoreCount),
      'Nilai Product': formatScore(entry.avgProduct, entry.productScoreCount),
      'Nilai Akhir': entry.isScored ? entry.avgTotalScore : '-',
      Keterangan: buildKeterangan(entry),
    }))

    const voteSorted = [...recap].sort((a, b) => {
      const aRank = a.overallVoteRank ?? Number.POSITIVE_INFINITY
      const bRank = b.overallVoteRank ?? Number.POSITIVE_INFINITY
      if (aRank !== bRank) return aRank - bRank
      return compareBooth(a.boothNumber, b.boothNumber)
    })

    const voteRows = voteSorted.map((entry) => ({
      'Peringkat Vote': entry.overallVoteRank ?? '-',
      Stand: entry.boothNumber,
      'Nama Tim': entry.teamName,
      'Total Vote': entry.totalVotes,
      'Peringkat Poster': entry.posterVoteRank ?? '-',
      'Vote Poster': entry.votesPoster,
      'Peringkat Product': entry.productVoteRank ?? '-',
      'Vote Product': entry.votesProduct,
      Keterangan: buildVoteKeterangan(entry),
    }))

    const recapSheet = XLSX.utils.json_to_sheet(recapRows)
    recapSheet['!cols'] = [
      { wch: 12 },
      { wch: 8 },
      { wch: 28 },
      { wch: 12 },
      { wch: 10 },
      { wch: 12 },
      { wch: 12 },
      { wch: 11 },
      { wch: 12 },
      { wch: 12 },
      { wch: 12 },
      { wch: 36 },
    ]

    const voteSheet = XLSX.utils.json_to_sheet(voteRows)
    voteSheet['!cols'] = [
      { wch: 14 },
      { wch: 8 },
      { wch: 28 },
      { wch: 11 },
      { wch: 15 },
      { wch: 12 },
      { wch: 16 },
      { wch: 12 },
      { wch: 30 },
    ]

    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(workbook, recapSheet, 'Rekapitulasi')
    XLSX.utils.book_append_sheet(workbook, voteSheet, 'Peringkat Vote')

    const now = new Date()
    const pad = (value: number) => String(value).padStart(2, '0')
    const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}`
    XLSX.writeFile(workbook, `zescore-rekap-${stamp}.xlsx`)
  }

  const hasFilter = search !== '' || sortKey !== 'mainRank'

  return (
    <div className="space-y-5">
      {/* Header & Controls */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="space-y-1 min-w-0">
          <p className="text-xs font-mono uppercase tracking-widest text-blue-600">
            Hasil Penilaian
          </p>
          <h1 className="text-xl font-semibold text-[#060b19]">
            Rekapitulasi Nilai ({sorted.length}
            {search ? ` dari ${recap.length}` : ''} Tim)
          </h1>
          <p className="text-sm text-slate-600">
            Juara utama memakai nilai dosen. Vote hanya untuk favorit. Tim
            belum dinilai tidak mendapat peringkat.
          </p>
          <p className="text-xs text-slate-500">
            Tie-break juara dosen: Nilai Akhir, lalu Nilai Poster, lalu Nilai
            Product, lalu Total Vote, lalu Nomor Stand. Tie-break favorit: Vote
            kategori, lalu Vote kategori lain, lalu Nilai Akhir, lalu Nomor
            Stand.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-nowrap shrink-0 w-full lg:w-auto min-w-0">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama tim / stand..."
            className="border border-slate-300 bg-white px-3 py-2 text-sm rounded-sm focus:outline-none focus:border-blue-600 flex-1 min-w-0 max-w-xs sm:max-w-sm md:max-w-md"
          />
          <button
            onClick={handleExport}
            disabled={recap.length === 0}
            className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-sm transition-colors disabled:opacity-40 whitespace-nowrap shrink-0"
          >
            Export Excel
          </button>
          <button
            onClick={handleReset}
            disabled={!hasFilter}
            className="bg-gray-600 hover:bg-gray-700 text-white text-sm font-medium px-3 py-2 rounded-sm transition-colors disabled:opacity-40 whitespace-nowrap shrink-0"
          >
            Reset
          </button>
        </div>
      </div>

      {/* Favorites */}
      <div className="grid gap-3 md:grid-cols-3">
        <FavoriteCard
          title="Favorit Poster"
          entries={posterFavorites}
          rankKey="posterVoteRank"
          getVotes={(entry) => entry.votesPoster}
        />
        <FavoriteCard
          title="Favorit Product"
          entries={productFavorites}
          rankKey="productVoteRank"
          getVotes={(entry) => entry.votesProduct}
        />
        <FavoriteCard
          title="Favorit Keseluruhan"
          entries={overallFavorites}
          rankKey="overallVoteRank"
          getVotes={(entry) => entry.totalVotes}
        />
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-sm overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-xs font-mono uppercase tracking-wider text-slate-500">
              <SortableTh
                label="Rank"
                sortKey="mainRank"
                activeKey={sortKey}
                ascending={sortAsc}
                onSort={handleSort}
              />
              <SortableTh
                label="Stand"
                sortKey="boothNumber"
                activeKey={sortKey}
                ascending={sortAsc}
                onSort={handleSort}
              />
              <SortableTh
                label="Nama Tim"
                sortKey="teamName"
                activeKey={sortKey}
                ascending={sortAsc}
                onSort={handleSort}
              />
              <SortableTh
                label="Status"
                sortKey="status"
                activeKey={sortKey}
                ascending={sortAsc}
                onSort={handleSort}
              />
              <SortableTh
                label="Dosen"
                sortKey="assessorCount"
                activeKey={sortKey}
                ascending={sortAsc}
                onSort={handleSort}
              />
              <SortableTh
                label="Vote Poster"
                sortKey="votesPoster"
                activeKey={sortKey}
                ascending={sortAsc}
                onSort={handleSort}
              />
              <SortableTh
                label="Vote Product"
                sortKey="votesProduct"
                activeKey={sortKey}
                ascending={sortAsc}
                onSort={handleSort}
              />
              <SortableTh
                label="Total Vote"
                sortKey="totalVotes"
                activeKey={sortKey}
                ascending={sortAsc}
                onSort={handleSort}
              />
              <SortableTh
                label="Nilai Poster"
                sortKey="avgPoster"
                activeKey={sortKey}
                ascending={sortAsc}
                onSort={handleSort}
              />
              <SortableTh
                label="Nilai Product"
                sortKey="avgProduct"
                activeKey={sortKey}
                ascending={sortAsc}
                onSort={handleSort}
              />
              <SortableTh
                label="Nilai Akhir"
                sortKey="avgTotalScore"
                activeKey={sortKey}
                ascending={sortAsc}
                onSort={handleSort}
                className="text-right"
              />
              <th className="py-3 px-4">Keterangan</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {isLoading ? (
              <tr>
                <td colSpan={12} className="py-8 text-center text-slate-500">
                  Memuat rekapitulasi...
                </td>
              </tr>
            ) : sorted.length === 0 ? (
              <tr>
                <td colSpan={12} className="py-8 text-center text-slate-500">
                  Belum ada tim eligible yang cocok.
                </td>
              </tr>
            ) : (
              sorted.map((entry) => {
                const labels = getKeteranganLabels(entry)
                return (
                  <tr key={entry.teamId} className="hover:bg-slate-50/80">
                    <td className="py-3 px-4">
                      <span
                        className={`inline-block font-mono text-xs font-semibold border px-2 py-0.5 rounded-sm ${
                          entry.mainRank != null
                            ? getRankColor(entry.mainRank)
                            : 'border-slate-200 bg-slate-50 text-slate-400'
                        }`}
                      >
                        {entry.mainRank != null ? `#${entry.mainRank}` : '-'}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-block font-mono text-xs font-semibold bg-slate-100 text-[#060b19] border border-slate-300 px-2 py-0.5 rounded-sm">
                        {entry.boothNumber}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-medium text-[#060b19]">
                      {entry.teamName}
                    </td>
                    <td className="py-3 px-4">
                      {entry.status ? (
                        <span
                          className={`inline-block text-xs font-mono px-2 py-0.5 rounded-sm border ${STATUS_STYLE[entry.status]}`}
                        >
                          {STATUS_LABEL[entry.status]}
                        </span>
                      ) : (
                        <span className="inline-block text-xs font-mono px-2 py-0.5 rounded-sm border border-slate-300 bg-slate-50 text-slate-500">
                          Manual
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-600">
                      {entry.assessorCount}x
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-600">
                      {entry.votesPoster}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-600">
                      {entry.votesProduct}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-600">
                      {entry.totalVotes}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-700">
                      {formatScore(entry.avgPoster, entry.posterScoreCount)}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-700">
                      {formatScore(entry.avgProduct, entry.productScoreCount)}
                    </td>
                    <td className="py-3 px-4 font-mono font-semibold text-[#060b19] text-right">
                      {entry.isScored ? entry.avgTotalScore.toFixed(1) : '-'}
                    </td>
                    <td className="py-3 px-4">
                      {labels.length === 0 ? (
                        <span className="text-xs text-slate-400">-</span>
                      ) : (
                        <div className="flex flex-wrap gap-1">
                          {labels.map((label) => (
                            <span
                              key={label}
                              className={`inline-block text-[10px] font-mono px-1.5 py-0.5 rounded-sm border ${getBadgeStyle(label)}`}
                            >
                              {label}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
