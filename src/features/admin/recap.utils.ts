export type SubmissionStatus = 'PENDING' | 'APPROVED' | 'REJECTED'

export interface RecapEntry {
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

export type SortKey =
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

export type VoteRankKey = 'posterVoteRank' | 'productVoteRank' | 'overallVoteRank'

export const STATUS_LABEL: Record<SubmissionStatus, string> = {
  PENDING: 'Menunggu',
  APPROVED: 'Disetujui',
  REJECTED: 'Ditolak',
}

export const compareBooth = (a: string, b: string): number => {
  const na = Number(a)
  const nb = Number(b)
  if (!Number.isNaN(na) && !Number.isNaN(nb) && na !== nb) return na - nb
  return a.localeCompare(b)
}

export const getKeteranganLabels = (entry: RecapEntry): string[] => {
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

export const buildKeterangan = (entry: RecapEntry): string => {
  const labels = getKeteranganLabels(entry)
  return labels.length > 0 ? labels.join('; ') : '-'
}

export const buildVoteKeterangan = (entry: RecapEntry): string => {
  const labels: string[] = []
  if (entry.isPosterFavorite) labels.push('Favorit Poster')
  if (entry.isProductFavorite) labels.push('Favorit Product')
  if (entry.isOverallFavorite) labels.push('Favorit Keseluruhan')
  if (labels.length > 0) return labels.join('; ')
  return entry.totalVotes === 0 ? 'Belum ada vote' : '-'
}

export const formatScore = (value: number, count: number): number | string =>
  count > 0 ? Number(value.toFixed(1)) : '-'

export const getTopFavorites = (
  entries: RecapEntry[],
  key: VoteRankKey,
): RecapEntry[] =>
  entries
    .filter((entry) => entry[key] != null)
    .sort((a, b) => (a[key] as number) - (b[key] as number))
    .slice(0, 3)

/**
 * Filter berdasarkan kata kunci (nama tim / nomor stand) lalu urutkan.
 * Nilai kosong (null) selalu diletakkan di bawah, apa pun arah sort-nya.
 */
export const sortRecap = (
  recap: RecapEntry[],
  search: string,
  sortKey: SortKey,
  sortAsc: boolean,
): RecapEntry[] => {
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
    if (av == null && bv == null) {
      return compareBooth(a.boothNumber, b.boothNumber)
    }
    if (av == null) return 1
    if (bv == null) return -1

    const direction = sortAsc ? 1 : -1
    if (typeof av === 'string' || typeof bv === 'string') {
      return (
        String(av).localeCompare(String(bv), 'id', { numeric: true }) * direction
      )
    }
    return (Number(av) - Number(bv)) * direction
  })
}

export type RecapExportRow = Record<string, string | number>
export type VoteExportRow = Record<string, string | number>

export const buildRecapRows = (recap: RecapEntry[]): RecapExportRow[] => {
  const mainSorted = [...recap].sort((a, b) => {
    const aRank = a.mainRank ?? Number.POSITIVE_INFINITY
    const bRank = b.mainRank ?? Number.POSITIVE_INFINITY
    if (aRank !== bRank) return aRank - bRank
    return compareBooth(a.boothNumber, b.boothNumber)
  })

  return mainSorted.map((entry) => ({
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
}

export const buildVoteRows = (recap: RecapEntry[]): VoteExportRow[] => {
  const voteSorted = [...recap].sort((a, b) => {
    const aRank = a.overallVoteRank ?? Number.POSITIVE_INFINITY
    const bRank = b.overallVoteRank ?? Number.POSITIVE_INFINITY
    if (aRank !== bRank) return aRank - bRank
    return compareBooth(a.boothNumber, b.boothNumber)
  })

  return voteSorted.map((entry) => ({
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
}
