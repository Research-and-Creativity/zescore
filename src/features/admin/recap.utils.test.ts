import { describe, expect, it } from 'vitest'
import {
  buildKeterangan,
  buildRecapRows,
  buildVoteRows,
  formatScore,
  getTopFavorites,
  sortRecap,
  type RecapEntry,
} from './recap.utils'

const makeEntry = (overrides: Partial<RecapEntry> = {}): RecapEntry => ({
  teamId: 't1',
  teamName: 'Tim A',
  boothNumber: '1',
  status: 'APPROVED',
  isManual: false,
  votesPoster: 0,
  votesProduct: 0,
  totalVotes: 0,
  assessorCount: 0,
  avgPoster: 0,
  avgProduct: 0,
  avgTotalScore: 0,
  posterScoreCount: 0,
  productScoreCount: 0,
  isScored: false,
  mainRank: null,
  posterVoteRank: null,
  productVoteRank: null,
  overallVoteRank: null,
  isPosterFavorite: false,
  isProductFavorite: false,
  isOverallFavorite: false,
  ...overrides,
})

describe('recap.utils', () => {
  it('formatScore menampilkan "-" saat belum ada nilai', () => {
    expect(formatScore(0, 0)).toBe('-')
    expect(formatScore(85.16, 2)).toBe(85.2)
  })

  it('eligibility UI: tim belum dinilai tidak dapat rank juara dan diberi keterangan', () => {
    const unscored = makeEntry({ assessorCount: 0, isScored: false, mainRank: null })
    const scored = makeEntry({
      teamId: 't2',
      assessorCount: 2,
      isScored: true,
      mainRank: 1,
      avgTotalScore: 90,
      posterScoreCount: 2,
      productScoreCount: 2,
    })

    expect(buildKeterangan(unscored)).toBe('Belum dinilai')
    expect(buildKeterangan(scored)).toBe('Juara 1')

    const sorted = sortRecap([unscored, scored], '', 'mainRank', true)
    expect(sorted.map((e) => e.teamId)).toEqual(['t2', 't1']) // unscored selalu di bawah
  })

  it('top favorites hanya mengambil tim dengan rank vote (vote > 0)', () => {
    const noVote = makeEntry({ teamId: 'n', totalVotes: 0, overallVoteRank: null })
    const a1 = makeEntry({
      teamId: 'a1',
      teamName: 'A1',
      boothNumber: '1',
      totalVotes: 1,
      overallVoteRank: 1,
      isOverallFavorite: true,
    })
    const c2 = makeEntry({
      teamId: 'c2',
      teamName: 'C2',
      boothNumber: '2',
      totalVotes: 1,
      overallVoteRank: 2,
      isOverallFavorite: true,
    })

    const top = getTopFavorites([noVote, c2, a1], 'overallVoteRank')
    expect(top.map((e) => e.teamId)).toEqual(['a1', 'c2'])
    expect(top.every((e) => e.overallVoteRank != null)).toBe(true)
  })

  it('buildRecapRows memformat export rekap (nilai kosong "-" dan keterangan)', () => {
    const rows = buildRecapRows([
      makeEntry({
        teamId: 'manual',
        teamName: 'Tim Manual',
        boothNumber: '2',
        status: null,
        isManual: true,
        assessorCount: 0,
        isScored: false,
        mainRank: null,
      }),
      makeEntry({
        teamId: 'juara',
        teamName: 'Tim Juara',
        boothNumber: '1',
        status: 'APPROVED',
        assessorCount: 2,
        avgPoster: 88.34,
        avgProduct: 91,
        avgTotalScore: 89.7,
        posterScoreCount: 2,
        productScoreCount: 2,
        isScored: true,
        mainRank: 1,
        votesPoster: 3,
        votesProduct: 1,
        totalVotes: 4,
      }),
    ])

    expect(rows.map((r) => r['Nama Tim'])).toEqual(['Tim Juara', 'Tim Manual']) // urut rank dosen lalu stand
    expect(rows[0]).toMatchObject({
      'Rank Dosen': 1,
      Status: 'Disetujui',
      'Nilai Poster': 88.3,
      'Nilai Product': 91,
      'Nilai Akhir': 89.7,
      Keterangan: 'Juara 1',
    })
    expect(rows[1]).toMatchObject({
      'Rank Dosen': '-',
      Status: 'Manual',
      'Nilai Poster': '-',
      'Nilai Product': '-',
      'Nilai Akhir': '-',
      Keterangan: 'Belum dinilai',
    })
  })

  it('buildVoteRows memformat export vote dan tie-break urutan rank vote', () => {
    const rows = buildVoteRows([
      makeEntry({
        teamId: 'c2',
        teamName: 'C2',
        boothNumber: '2',
        totalVotes: 1,
        votesPoster: 0,
        votesProduct: 1,
        overallVoteRank: 2,
        posterVoteRank: null,
        productVoteRank: 1,
        isProductFavorite: true,
      }),
      makeEntry({
        teamId: 'a1',
        teamName: 'A1',
        boothNumber: '1',
        totalVotes: 1,
        votesPoster: 1,
        votesProduct: 0,
        overallVoteRank: 1,
        posterVoteRank: 1,
        productVoteRank: null,
        isPosterFavorite: true,
      }),
      makeEntry({
        teamId: 'novote',
        teamName: 'NoVote',
        boothNumber: '3',
        totalVotes: 0,
        overallVoteRank: null,
      }),
    ])

    expect(rows.map((r) => r['Nama Tim'])).toEqual(['A1', 'C2', 'NoVote'])
    expect(rows[0]).toMatchObject({
      'Peringkat Vote': 1,
      'Total Vote': 1,
      'Peringkat Poster': 1,
      'Peringkat Product': '-',
      Keterangan: 'Favorit Poster',
    })
    expect(rows[2]).toMatchObject({
      'Peringkat Vote': '-',
      Keterangan: 'Belum ada vote',
    })
  })
})
