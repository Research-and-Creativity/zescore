import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import * as XLSX from 'xlsx'
import api from '@/config/api'
import { toast } from '@/utils/toast'

type SubmissionStatus = 'PENDING' | 'APPROVED' | 'REJECTED'

interface TeamData {
  id: string
  teamName: string
  boothNumber: string
  createdAt: string
  isDemo?: boolean
  _count: { assessments: number }
  submission?: { id: string; status: SubmissionStatus } | null
}

interface SubmissionData {
  id: string
  teamId: string | null
  teamName: string
  productName: string
  productDescription: string
  partnerName: string
  leaderInfo: string
  leaderPhone: string
  members: string[]
  videoLink: string
  posterUrl: string | null
  adminDocsLink: string
  status: SubmissionStatus
  createdAt: string
  team?: {
    id: string
    teamName: string
    boothNumber: string
    _count?: { assessments: number }
  } | null
}

interface TeamForm {
  teamName: string
  boothNumber: string
  password: string
}

const SUB_STATUS_LABEL: Record<SubmissionStatus, string> = {
  PENDING: 'Menunggu',
  APPROVED: 'Aktif',
  REJECTED: 'Ditolak',
}

const SUB_STATUS_STYLE: Record<SubmissionStatus, string> = {
  PENDING: 'bg-amber-50 text-amber-700 border-amber-300',
  APPROVED: 'bg-emerald-50 text-emerald-700 border-emerald-300',
  REJECTED: 'bg-red-50 text-red-700 border-red-300',
}

const fetchTeams = () => api.get<TeamData[]>('/admin/teams').then((r) => r.data)
const fetchSubmissions = () =>
  api.get<{ data: SubmissionData[] }>('/submissions').then((r) => r.data.data)

const formatDateTime = (value: string): string =>
  new Date(value).toLocaleString('id-ID')

function Modal({
  title,
  onClose,
  children,
}: {
  title: string
  onClose: () => void
  children: React.ReactNode
}) {
  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-sm w-full max-w-lg max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 shrink-0">
          <h3 className="text-sm font-semibold text-[#060b19]">{title}</h3>
          <button
            onClick={onClose}
            className="text-xs font-mono text-slate-500 hover:text-[#060b19] px-1.5 py-0.5"
          >
            [X]
          </button>
        </div>
        <div className="p-5 overflow-y-auto">{children}</div>
      </div>
    </div>
  )
}

export default function TeamPage() {
  const queryClient = useQueryClient()
  const [tab, setTab] = useState<'teams' | 'submissions'>('teams')
  const [search, setSearch] = useState('')
  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null)
  const [editingTeam, setEditingTeam] = useState<TeamData | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<TeamData | null>(null)
  const [detailSub, setDetailSub] = useState<SubmissionData | null>(null)
  const [approveTarget, setApproveTarget] = useState<SubmissionData | null>(null)
  const [rejectTarget, setRejectTarget] = useState<SubmissionData | null>(null)
  const [permanentTarget, setPermanentTarget] = useState<SubmissionData | null>(null)
  const [confirmName, setConfirmName] = useState('')
  const [subStatusFilter, setSubStatusFilter] = useState<'ALL' | SubmissionStatus>('ALL')
  const [boothInput, setBoothInput] = useState('')
  const [form, setForm] = useState<TeamForm>({ teamName: '', boothNumber: '', password: '' })
  const [formError, setFormError] = useState<string | null>(null)
  const [exportModalOpen, setExportModalOpen] = useState(false)
  const [exportMode, setExportMode] = useState<'full' | 'compact'>('full')
  const [standTarget, setStandTarget] = useState<SubmissionData | null>(null)
  const [standInput, setStandInput] = useState('')
  const [standError, setStandError] = useState<string | null>(null)

  const { data: teams = [], isLoading: loadingTeams } = useQuery({
    queryKey: ['admin-teams'],
    queryFn: fetchTeams,
  })

  const { data: submissions = [], isLoading: loadingSubs } = useQuery({
    queryKey: ['admin-submissions'],
    queryFn: fetchSubmissions,
    // Polling supaya pendaftaran baru langsung terlihat.
    refetchInterval: 15_000,
    refetchOnWindowFocus: true,
  })

  // Tim Aktif = tim tanpa pendaftaran (manual/legacy) atau pendaftaran APPROVED.
  // PENDING & REJECTED hanya tampil di Manajemen Pendaftaran.
  const activeTeams = useMemo(
    () => teams.filter((t) => !t.submission || t.submission.status === 'APPROVED'),
    [teams],
  )

  const filteredTeams = useMemo(
    () =>
      activeTeams.filter(
        (t) =>
          t.teamName.toLowerCase().includes(search.toLowerCase()) ||
          t.boothNumber.toLowerCase().includes(search.toLowerCase()),
      ),
    [activeTeams, search],
  )

  const filteredSubs = useMemo(
    () =>
      submissions.filter((s) => {
        const matchStatus =
          subStatusFilter === 'ALL' || s.status === subStatusFilter
        const matchSearch =
          s.teamName.toLowerCase().includes(search.toLowerCase()) ||
          s.productName.toLowerCase().includes(search.toLowerCase())
        return matchStatus && matchSearch
      }),
    [submissions, search, subStatusFilter],
  )

  const createMut = useMutation({
    mutationFn: (body: TeamForm) => api.post('/admin/teams', body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-teams'] })
      setModalMode(null)
    },
    onError: (err: unknown) => {
      setFormError(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
          'Gagal menambah tim.',
      )
    },
  })

  const updateMut = useMutation({
    mutationFn: ({ id, body }: { id: string; body: Partial<TeamForm> }) =>
      api.put(`/admin/teams/${id}`, body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-teams'] })
      queryClient.invalidateQueries({ queryKey: ['admin-submissions'] })
      queryClient.invalidateQueries({ queryKey: ['admin-recap'] })
      setModalMode(null)
    },
    onError: (err: unknown) => {
      setFormError(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
          'Gagal memperbarui tim.',
      )
    },
  })

  const editStandMut = useMutation({
    mutationFn: ({
      teamId,
      boothNumber,
    }: {
      teamId: string
      boothNumber: string
    }) => api.put(`/admin/teams/${teamId}`, { boothNumber }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-teams'] })
      queryClient.invalidateQueries({ queryKey: ['admin-submissions'] })
      queryClient.invalidateQueries({ queryKey: ['admin-recap'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard-scores'] })
      toast({ message: 'Nomor stand berhasil diperbarui.', type: 'success' })
      setStandTarget(null)
      setStandInput('')
      setStandError(null)
    },
    onError: (err: unknown) => {
      const msg = (err as { response?: { data?: { message?: string } } })
        ?.response?.data?.message
      setStandError(msg ?? 'Gagal memperbarui nomor stand.')
    },
  })

  const deleteMut = useMutation({
    mutationFn: (id: string) => api.delete(`/admin/teams/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-teams'] })
      queryClient.invalidateQueries({ queryKey: ['admin-submissions'] })
      queryClient.invalidateQueries({ queryKey: ['admin-recap'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard-scores'] })
      toast({ message: 'Tim berhasil dihapus.', type: 'success' })
      setDeleteTarget(null)
    },
    onError: (err: unknown) => {
      const msg = (err as { response?: { data?: { message?: string } } })
        ?.response?.data?.message
      toast({
        message: `Gagal menghapus tim: ${msg ?? 'Error'}`,
        type: 'error',
      })
    },
  })

  const statusMut = useMutation({
    mutationFn: ({
      id,
      status,
      boothNumber,
    }: {
      id: string
      status: 'APPROVED' | 'REJECTED'
      boothNumber?: string
    }) => api.patch(`/submissions/${id}/status`, { status, boothNumber }),
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({ queryKey: ['admin-submissions'] })
      queryClient.invalidateQueries({ queryKey: ['admin-teams'] })
      queryClient.invalidateQueries({ queryKey: ['admin-recap'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard-scores'] })
      toast({
        message:
          vars.status === 'APPROVED'
            ? 'Pendaftaran disetujui.'
            : 'Pendaftaran ditolak dan tim dinonaktifkan.',
        type: 'success',
      })
      setApproveTarget(null)
      setRejectTarget(null)
      setBoothInput('')
    },
    onError: (err: unknown) => {
      const msg = (err as { response?: { data?: { message?: string } } })
        ?.response?.data?.message
      toast({
        message: `Gagal mengubah status: ${msg ?? 'Error'}`,
        type: 'error',
      })
    },
  })

  const deletePermMut = useMutation({
    mutationFn: ({ id, confirmName }: { id: string; confirmName: string }) =>
      api.delete(`/submissions/${id}`, { data: { confirmName } }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-submissions'] })
      queryClient.invalidateQueries({ queryKey: ['admin-teams'] })
      queryClient.invalidateQueries({ queryKey: ['admin-recap'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard-scores'] })
      toast({
        message: 'Pendaftaran dan tim berhasil dihapus permanen.',
        type: 'success',
      })
      setPermanentTarget(null)
      setConfirmName('')
    },
    onError: (err: unknown) => {
      const msg = (err as { response?: { data?: { message?: string } } })
        ?.response?.data?.message
      toast({
        message: `Gagal menghapus permanen: ${msg ?? 'Error'}`,
        type: 'error',
      })
    },
  })

  const openCreate = () => {
    setForm({ teamName: '', boothNumber: '', password: '' })
    setFormError(null)
    setEditingTeam(null)
    setModalMode('create')
  }

  const openEdit = (t: TeamData) => {
    setForm({ teamName: t.teamName, boothNumber: t.boothNumber, password: '' })
    setFormError(null)
    setEditingTeam(t)
    setModalMode('edit')
  }

  const openStandEdit = (s: SubmissionData) => {
    if (!s.teamId) return
    setStandTarget(s)
    setStandInput(s.team?.boothNumber ?? '')
    setStandError(null)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)
    if (modalMode === 'create') {
      createMut.mutate(form)
    } else if (modalMode === 'edit' && editingTeam) {
      const payload: Partial<TeamForm> = {
        teamName: form.teamName,
        boothNumber: form.boothNumber,
      }
      if (form.password.trim()) payload.password = form.password
      updateMut.mutate({ id: editingTeam.id, body: payload })
    }
  }

  const handleApprove = (s: SubmissionData) => {
    // Sudah terhubung ke tim: cukup ubah status, tidak membuat tim baru.
    if (s.teamId) {
      statusMut.mutate({ id: s.id, status: 'APPROVED' })
      return
    }
    // Belum punya tim: minta nomor stand dulu (akan membuat tim baru).
    setBoothInput('')
    setApproveTarget(s)
  }

  const handleExportSubmissions = () => {
    if (filteredSubs.length === 0) return

    const rows = filteredSubs.map((s, index) => {
      const common = {
        'Nama Tim': s.teamName,
        'Nama Produk': s.productName,
        'Deskripsi Produk': s.productDescription,
        Mitra: s.partnerName,
        'Ketua Kelompok': s.leaderInfo,
        'No. Telp Ketua': s.leaderPhone,
        Anggota: s.members.length > 0 ? s.members.join('; ') : '-',
        'Link Video': s.videoLink,
        'Link Poster': s.posterUrl ?? '-',
        'Link Dokumen Administrasi': s.adminDocsLink,
      }

      if (exportMode === 'full') {
        return {
          No: index + 1,
          'ID Pendaftaran': s.id,
          ...common,
          Status: SUB_STATUS_LABEL[s.status],
          Stand: s.team?.boothNumber ?? '-',
          'Tanggal Daftar': formatDateTime(s.createdAt),
        }
      }

      return {
        No: index + 1,
        ...common,
        'Tanggal Daftar': formatDateTime(s.createdAt),
      }
    })

    const sheet = XLSX.utils.json_to_sheet(rows)
    sheet['!cols'] =
      exportMode === 'full'
        ? [
            { wch: 5 },
            { wch: 36 },
            { wch: 24 },
            { wch: 28 },
            { wch: 40 },
            { wch: 20 },
            { wch: 24 },
            { wch: 16 },
            { wch: 30 },
            { wch: 30 },
            { wch: 30 },
            { wch: 34 },
            { wch: 12 },
            { wch: 10 },
            { wch: 20 },
          ]
        : [
            { wch: 5 },
            { wch: 24 },
            { wch: 28 },
            { wch: 40 },
            { wch: 20 },
            { wch: 24 },
            { wch: 16 },
            { wch: 30 },
            { wch: 30 },
            { wch: 30 },
            { wch: 34 },
            { wch: 20 },
          ]

    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(workbook, sheet, 'Pendaftaran')

    const now = new Date()
    const pad = (value: number) => String(value).padStart(2, '0')
    const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}`
    const suffix = exportMode === 'full' ? '-lengkap' : ''
    XLSX.writeFile(
      workbook,
      `zescore-pendaftaran-peserta${suffix}-${stamp}.xlsx`,
    )

    setExportModalOpen(false)
    toast({
      message: `Export ${filteredSubs.length} pendaftaran berhasil.`,
      type: 'success',
    })
  }

  const pendingCount = submissions.filter((s) => s.status === 'PENDING').length
  const approvedCount = submissions.filter((s) => s.status === 'APPROVED').length
  const rejectedCount = submissions.filter((s) => s.status === 'REJECTED').length

  return (
    <div className="space-y-5">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs font-mono uppercase tracking-widest text-blue-600">
            Manajemen Tim
          </p>
          <h1 className="text-xl font-semibold text-[#060b19]">
            Tim Peserta ({activeTeams.length})
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {tab === 'submissions' && (
            <select
              value={subStatusFilter}
              onChange={(e) =>
                setSubStatusFilter(e.target.value as 'ALL' | SubmissionStatus)
              }
              className="border border-slate-300 bg-white px-3 py-2 text-sm rounded-sm focus:outline-none focus:border-blue-600"
            >
              <option value="ALL">Semua Status ({submissions.length})</option>
              <option value="PENDING">Menunggu ({pendingCount})</option>
              <option value="APPROVED">Aktif ({approvedCount})</option>
              <option value="REJECTED">Ditolak ({rejectedCount})</option>
            </select>
          )}
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              tab === 'teams'
                ? 'Cari nama tim atau stand...'
                : 'Cari nama tim atau produk...'
            }
            className="border border-slate-300 bg-white px-3 py-2 text-sm rounded-sm focus:outline-none focus:border-blue-600 w-full sm:w-56"
          />
          {tab === 'submissions' && (
            <button
              onClick={() => {
                setExportMode('full')
                setExportModalOpen(true)
              }}
              disabled={filteredSubs.length === 0}
              className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-sm transition-colors disabled:opacity-40 whitespace-nowrap"
            >
              Export Excel ({filteredSubs.length})
            </button>
          )}
          {tab === 'teams' && (
            <button
              onClick={openCreate}
              className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-sm transition-colors"
            >
              + Tambah Tim
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200 gap-4">
        <button
          onClick={() => setTab('teams')}
          className={`pb-2.5 text-sm font-medium border-b-2 transition-colors ${
            tab === 'teams'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-[#060b19]'
          }`}
        >
          Tim Aktif ({activeTeams.length})
        </button>
        <button
          onClick={() => setTab('submissions')}
          className={`pb-2.5 text-sm font-medium border-b-2 transition-colors ${
            tab === 'submissions'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-[#060b19]'
          }`}
        >
          Manajemen Pendaftaran ({submissions.length})
          {pendingCount > 0 && (
            <span className="ml-1.5 text-xs font-mono bg-blue-600 text-white px-1.5 py-0.5 rounded-sm">
              {pendingCount}
            </span>
          )}
        </button>
      </div>
      {/* Tab 1: Teams Table */}
      {tab === 'teams' ? (
        <div className="bg-white border border-slate-200 rounded-sm overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-mono uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4">Stand</th>
                <th className="py-3 px-4">Nama Tim</th>
                <th className="py-3 px-4">Penilaian</th>
                <th className="py-3 px-4">Terdaftar</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loadingTeams ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-500">
                    Memuat data tim...
                  </td>
                </tr>
              ) : filteredTeams.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-500">
                    Tidak ada tim ditemukan.
                  </td>
                </tr>
              ) : (
                filteredTeams.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/80">
                    <td className="py-3 px-4">
                      <span className="inline-block font-mono text-xs font-semibold bg-slate-100 text-[#060b19] border border-slate-300 px-2 py-0.5 rounded-sm">
                        {t.boothNumber}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-medium text-[#060b19]">
                      <div className="flex items-center gap-2">
                        <span>{t.teamName}</span>
                        {t.isDemo && (
                          <span className="text-[10px] font-mono uppercase tracking-wider px-1.5 py-0.5 border border-amber-300 bg-amber-50 text-amber-700 rounded-sm">
                            Demo
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-600">
                      {t._count?.assessments ?? 0}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-500">
                      {new Date(t.createdAt).toLocaleDateString('id-ID')}
                    </td>
                    <td className="py-3 px-4 text-right space-x-2">
                      <button
                        onClick={() => openEdit(t)}
                        className="text-xs font-medium border border-slate-300 bg-white hover:border-blue-600 text-[#060b19] px-2.5 py-1 rounded-sm"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => setDeleteTarget(t)}
                        className="text-xs font-medium border border-slate-300 bg-white hover:border-red-600 hover:bg-red-600 hover:text-white text-red-600 px-2.5 py-1 rounded-sm transition-colors"
                      >
                        Hapus
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : (
        /* Tab 2: Submissions Table */
        <div className="bg-white border border-slate-200 rounded-sm overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-mono uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4">Nama Tim</th>
                <th className="py-3 px-4">Produk</th>
                <th className="py-3 px-4">Ketua</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loadingSubs ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-500">
                    Memuat pendaftaran...
                  </td>
                </tr>
              ) : filteredSubs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-500">
                    Belum ada pendaftaran masuk.
                  </td>
                </tr>
              ) : (
                filteredSubs.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/80">
                    <td className="py-3 px-4 font-medium text-[#060b19]">{s.teamName}</td>
                    <td className="py-3 px-4 text-slate-700">{s.productName}</td>
                    <td className="py-3 px-4 text-xs text-slate-600">{s.leaderInfo}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-block text-xs font-mono px-2 py-0.5 rounded-sm border ${SUB_STATUS_STYLE[s.status]}`}
                      >
                        {SUB_STATUS_LABEL[s.status]}
                      </span>
                      <span className="ml-2 text-xs text-slate-500">
                        {s.team?.boothNumber
                          ? `Stand ${s.team.boothNumber}`
                          : 'Belum ada tim'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right space-x-2">
                      <button
                        onClick={() => setDetailSub(s)}
                        className="text-xs font-medium border border-slate-300 bg-white hover:border-blue-600 text-[#060b19] px-2.5 py-1 rounded-sm"
                      >
                        Detail
                      </button>
                      {s.teamId && (
                        <button
                          onClick={() => openStandEdit(s)}
                          className="text-xs font-medium border border-slate-300 bg-white hover:border-blue-600 text-[#060b19] px-2.5 py-1 rounded-sm"
                        >
                          Edit Stand
                        </button>
                      )}
                      {s.status !== 'APPROVED' && (
                        <button
                          onClick={() => handleApprove(s)}
                          disabled={statusMut.isPending}
                          className="text-xs font-medium bg-blue-600 hover:bg-blue-700 text-white px-2.5 py-1 rounded-sm disabled:opacity-40"
                        >
                          Approve
                        </button>
                      )}
                      {s.status === 'APPROVED' && !s.teamId && (
                        <button
                          onClick={() => handleApprove(s)}
                          disabled={statusMut.isPending}
                          className="text-xs font-medium bg-blue-600 hover:bg-blue-700 text-white px-2.5 py-1 rounded-sm disabled:opacity-40"
                        >
                          Buat Tim
                        </button>
                      )}
                      {s.status !== 'REJECTED' && (
                        <button
                          onClick={() => setRejectTarget(s)}
                          disabled={statusMut.isPending}
                          className="text-xs font-medium bg-red-600 hover:bg-red-700 text-white px-2.5 py-1 rounded-sm disabled:opacity-40"
                        >
                          Tolak
                        </button>
                      )}
                      {s.status === 'REJECTED' && (
                        <button
                          onClick={() => {
                            setConfirmName('')
                            setPermanentTarget(s)
                          }}
                          disabled={deletePermMut.isPending}
                          className="text-xs font-medium border border-red-600 text-red-600 hover:bg-red-600 hover:text-white px-2.5 py-1 rounded-sm transition-colors disabled:opacity-40"
                        >
                          Hapus Permanen
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Detail Submission Modal */}
      {detailSub && (
        <Modal title={`Detail Karya - ${detailSub.teamName}`} onClose={() => setDetailSub(null)}>
          <div className="space-y-3 text-sm">
            <div>
              <p className="text-xs font-mono text-slate-500 uppercase">Produk</p>
              <p className="font-medium text-[#060b19]">{detailSub.productName}</p>
              <p className="text-slate-600 text-xs mt-0.5">{detailSub.productDescription}</p>
            </div>
            <div>
              <p className="text-xs font-mono text-slate-500 uppercase">Mitra</p>
              <p className="text-[#060b19]">{detailSub.partnerName}</p>
            </div>
            <div>
              <p className="text-xs font-mono text-slate-500 uppercase">Ketua Kelompok</p>
              <p className="text-[#060b19]">
                {detailSub.leaderInfo} ({detailSub.leaderPhone})
              </p>
            </div>
            {detailSub.members.length > 0 && (
              <div>
                <p className="text-xs font-mono text-slate-500 uppercase">Anggota</p>
                <ul className="list-disc list-inside text-slate-700 text-xs space-y-0.5">
                  {detailSub.members.map((m, i) => (
                    <li key={i}>{m}</li>
                  ))}
                </ul>
              </div>
            )}
            <div className="flex flex-col gap-1.5 pt-2 border-t border-slate-200 text-xs">
              <a
                href={detailSub.videoLink}
                target="_blank"
                rel="noreferrer"
                className="text-blue-600 hover:underline"
              >
                Link Video Demo -&gt;
              </a>
              <a
                href={detailSub.adminDocsLink}
                target="_blank"
                rel="noreferrer"
                className="text-blue-600 hover:underline"
              >
                Link Dokumen Administrasi -&gt;
              </a>
              {detailSub.posterUrl && (
                <a
                  href={detailSub.posterUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-blue-600 hover:underline"
                >
                  Link Poster A3 -&gt;
                </a>
              )}
            </div>
          </div>
        </Modal>
      )}

      {/* Approve Submission Modal */}
      {approveTarget && (
        <Modal title="Approve Pendaftaran" onClose={() => setApproveTarget(null)}>
          {approveTarget.teamId ? (
            <p className="text-sm text-slate-600 mb-4">
              Pendaftaran{' '}
              <span className="font-semibold text-[#060b19]">{approveTarget.teamName}</span>{' '}
              sudah terhubung ke tim. Approve hanya akan mengubah status tanpa membuat tim baru.
            </p>
          ) : (
            <p className="text-sm text-slate-600 mb-4">
              Pendaftaran{' '}
              <span className="font-semibold text-[#060b19]">{approveTarget.teamName}</span>{' '}
              belum punya tim. Masukkan nomor stand; sistem akan <strong>membuat tim baru</strong>{' '}
              dengan nama tersebut.
            </p>
          )}
          {!approveTarget.teamId && (
            <input
              type="text"
              placeholder="Contoh: D1"
              value={boothInput}
              onChange={(e) => setBoothInput(e.target.value)}
              className="w-full border border-slate-300 px-3 py-2 text-sm rounded-sm mb-4 focus:outline-none focus:border-blue-600"
            />
          )}
          <div className="flex gap-2">
            <button
              onClick={() => setApproveTarget(null)}
              className="flex-1 py-2 border border-slate-300 text-sm font-medium rounded-sm hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              disabled={
                (!approveTarget.teamId && !boothInput.trim()) ||
                statusMut.isPending
              }
              onClick={() =>
                statusMut.mutate({
                  id: approveTarget.id,
                  status: 'APPROVED',
                  ...(approveTarget.teamId
                    ? {}
                    : { boothNumber: boothInput.trim() }),
                })
              }
              className="flex-1 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-sm disabled:opacity-40"
            >
              {statusMut.isPending ? 'Menyimpan...' : 'Approve & Aktifkan'}
            </button>
          </div>
        </Modal>
      )}

      {/* Reject Submission Modal */}
      {rejectTarget && (
        <Modal title="Tolak Pendaftaran" onClose={() => setRejectTarget(null)}>
          <p className="text-sm text-slate-600 mb-3">
            Yakin menolak pendaftaran{' '}
            <span className="font-semibold text-[#060b19]">{rejectTarget.teamName}</span>?
          </p>
          {rejectTarget.teamId ? (
            <div className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-sm p-2.5 mb-4 space-y-1">
              <p>
                Tim{' '}
                <strong>{rejectTarget.team?.teamName ?? rejectTarget.teamName}</strong>{' '}
                akan <strong>dinonaktifkan</strong>: tidak muncul di kiosk, tidak bisa
                divote/dinilai, dan tidak ikut ranking pemenang.
              </p>
              <p>
                Data vote dan nilai tetap tersimpan, dan bisa diaktifkan lagi lewat
                Approve.
              </p>
              <p>
                Untuk menghapus permanen beserta seluruh datanya, gunakan tombol
                <strong> Hapus Permanen</strong> setelah pendaftaran ditolak.
              </p>
            </div>
          ) : (
            <p className="text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-sm p-2.5 mb-4">
              Pendaftaran ini belum punya tim. Menolak hanya mengubah statusnya menjadi
              Ditolak.
            </p>
          )}
          <div className="flex gap-2">
            <button
              onClick={() => setRejectTarget(null)}
              className="flex-1 py-2 border border-slate-300 text-sm font-medium rounded-sm hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              onClick={() =>
                statusMut.mutate({ id: rejectTarget.id, status: 'REJECTED' })
              }
              disabled={statusMut.isPending}
              className="flex-1 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-sm disabled:opacity-40"
            >
              {statusMut.isPending ? 'Menyimpan...' : 'Tolak Pendaftaran'}
            </button>
          </div>
        </Modal>
      )}

      {/* Permanent Delete Modal */}
      {permanentTarget && (
        <Modal
          title="Hapus Permanen Pendaftaran & Tim"
          onClose={() => {
            setPermanentTarget(null)
            setConfirmName('')
          }}
        >
          <div className="space-y-4">
            <div className="p-2.5 border border-red-300 bg-red-50 text-red-800 text-xs rounded-sm space-y-1">
              <p className="font-semibold">
                Tindakan ini permanen dan tidak bisa dibatalkan.
              </p>
              <p>
                {permanentTarget.teamId
                  ? 'Tim ini beserta seluruh vote mahasiswa dan nilai dosen terkait akan dihapus.'
                  : 'Data pendaftaran ini akan dihapus.'}
              </p>
              {permanentTarget.team?._count?.assessments ? (
                <p>
                  Total data yang ikut terhapus:{' '}
                  {permanentTarget.team._count.assessments} baris vote/nilai.
                </p>
              ) : null}
            </div>

            <p className="text-sm text-slate-600">
              Ketik nama tim{' '}
              <span className="font-mono font-semibold text-[#060b19]">
                {permanentTarget.teamName}
              </span>{' '}
              untuk konfirmasi:
            </p>
            <input
              type="text"
              value={confirmName}
              onChange={(e) => setConfirmName(e.target.value)}
              placeholder={permanentTarget.teamName}
              className="w-full border border-slate-300 px-3 py-2 text-sm rounded-sm focus:outline-none focus:border-red-600"
            />
            <div className="flex gap-2">
              <button
                onClick={() => {
                  setPermanentTarget(null)
                  setConfirmName('')
                }}
                className="flex-1 py-2 border border-slate-300 text-sm font-medium rounded-sm hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                onClick={() =>
                  deletePermMut.mutate({
                    id: permanentTarget.id,
                    confirmName: confirmName.trim(),
                  })
                }
                disabled={
                  confirmName.trim() !== permanentTarget.teamName ||
                  deletePermMut.isPending
                }
                className="flex-1 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-sm disabled:opacity-40"
              >
                {deletePermMut.isPending ? 'Menghapus...' : 'Hapus Permanen'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Export Submissions Modal */}
      {exportModalOpen && (
        <Modal
          title="Export Pendaftaran"
          onClose={() => setExportModalOpen(false)}
        >
          <div className="space-y-4">
            <p className="text-sm text-slate-600">
              Data mengikuti filter aktif:{' '}
              <span className="font-medium text-[#060b19]">
                {subStatusFilter === 'ALL'
                  ? 'Semua Status'
                  : SUB_STATUS_LABEL[subStatusFilter]}
              </span>{' '}
              ({filteredSubs.length} data)
              {search.trim() ? `, pencarian "${search.trim()}"` : ''}.
            </p>

            <div className="space-y-2">
              <label
                className={`flex gap-3 border rounded-sm p-3 cursor-pointer ${
                  exportMode === 'full'
                    ? 'border-blue-600 bg-blue-50'
                    : 'border-slate-200'
                }`}
              >
                <input
                  type="radio"
                  name="export-mode"
                  checked={exportMode === 'full'}
                  onChange={() => setExportMode('full')}
                  className="mt-0.5"
                />
                <div>
                  <p className="text-sm font-medium text-[#060b19]">
                    Data lengkap
                  </p>
                  <p className="text-xs text-slate-500">
                    Semua kolom, termasuk ID Pendaftaran, Status, dan Stand.
                  </p>
                </div>
              </label>

              <label
                className={`flex gap-3 border rounded-sm p-3 cursor-pointer ${
                  exportMode === 'compact'
                    ? 'border-blue-600 bg-blue-50'
                    : 'border-slate-200'
                }`}
              >
                <input
                  type="radio"
                  name="export-mode"
                  checked={exportMode === 'compact'}
                  onChange={() => setExportMode('compact')}
                  className="mt-0.5"
                />
                <div>
                  <p className="text-sm font-medium text-[#060b19]">
                    Data penting saja
                  </p>
                  <p className="text-xs text-slate-500">
                    Tanpa ID Pendaftaran, Status, dan Stand.
                  </p>
                </div>
              </label>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                onClick={() => setExportModalOpen(false)}
                className="flex-1 py-2 border border-slate-300 text-sm font-medium rounded-sm hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                onClick={handleExportSubmissions}
                disabled={filteredSubs.length === 0}
                className="flex-1 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-sm disabled:opacity-40"
              >
                Download Excel
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Edit Stand Modal */}
      {standTarget && (
        <Modal
          title="Edit Nomor Stand"
          onClose={() => {
            setStandTarget(null)
            setStandError(null)
          }}
        >
          <div className="space-y-4">
            <p className="text-sm text-slate-600">
              Ubah nomor stand untuk tim{' '}
              <span className="font-semibold text-[#060b19]">
                {standTarget.team?.teamName ?? standTarget.teamName}
              </span>
              .
            </p>
            {standError && (
              <div className="p-2.5 border border-red-300 bg-red-50 text-red-800 text-xs rounded-sm">
                {standError}
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nomor Stand
              </label>
              <input
                type="text"
                value={standInput}
                onChange={(e) => setStandInput(e.target.value)}
                placeholder="Contoh: D1"
                className="w-full border border-slate-300 px-3 py-2 text-sm rounded-sm focus:outline-none focus:border-blue-600"
              />
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  setStandTarget(null)
                  setStandError(null)
                }}
                className="flex-1 py-2 border border-slate-300 text-sm font-medium rounded-sm hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                onClick={() => {
                  if (!standTarget) return
                  const value = standInput.trim()
                  if (!value) {
                    setStandError('Nomor stand wajib diisi.')
                    return
                  }
                  if (!standTarget.teamId) {
                    setStandError('Pendaftaran ini belum punya tim.')
                    return
                  }
                  setStandError(null)
                  editStandMut.mutate({
                    teamId: standTarget.teamId,
                    boothNumber: value,
                  })
                }}
                disabled={editStandMut.isPending || !standInput.trim()}
                className="flex-1 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-sm disabled:opacity-40"
              >
                {editStandMut.isPending ? 'Menyimpan...' : 'Simpan'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Create / Edit Modal */}
      {modalMode && (
        <Modal
          title={modalMode === 'create' ? 'Tambah Tim Baru' : 'Edit Tim'}
          onClose={() => setModalMode(null)}
        >
          {formError && (
            <div className="mb-4 p-2.5 border border-red-300 bg-red-50 text-red-800 text-xs rounded-sm">
              {formError}
            </div>
          )}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nama Tim
              </label>
              <input
                type="text"
                required
                value={form.teamName}
                onChange={(e) => setForm({ ...form, teamName: e.target.value })}
                className="w-full border border-slate-300 px-3 py-2 text-sm rounded-sm focus:outline-none focus:border-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nomor Stand
              </label>
              <input
                type="text"
                required
                value={form.boothNumber}
                onChange={(e) => setForm({ ...form, boothNumber: e.target.value })}
                className="w-full border border-slate-300 px-3 py-2 text-sm rounded-sm focus:outline-none focus:border-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Password {modalMode === 'edit' && '(kosongkan jika tidak diubah)'}
              </label>
              <input
                type="password"
                required={modalMode === 'create'}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full border border-slate-300 px-3 py-2 text-sm rounded-sm focus:outline-none focus:border-blue-600"
              />
            </div>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="flex-1 py-2 border border-slate-300 text-sm font-medium rounded-sm hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={createMut.isPending || updateMut.isPending}
                className="flex-1 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-sm transition-colors disabled:opacity-50"
              >
                Simpan
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Delete Confirm Modal */}
      {deleteTarget && (
        <Modal title="Hapus Tim" onClose={() => setDeleteTarget(null)}>
          <p className="text-sm text-slate-600 mb-5">
            Yakin ingin menghapus tim{' '}
            <span className="font-semibold text-[#060b19]">{deleteTarget.teamName}</span>?
          </p>
          <div className="flex gap-2">
            <button
              onClick={() => setDeleteTarget(null)}
              className="flex-1 py-2 border border-slate-300 text-sm font-medium rounded-sm hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              onClick={() => deleteMut.mutate(deleteTarget.id)}
              disabled={deleteMut.isPending}
              className="flex-1 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-sm disabled:opacity-50"
            >
              Hapus
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}
