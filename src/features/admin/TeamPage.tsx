import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '@/config/api'

interface TeamData {
  id: string
  teamName: string
  boothNumber: string
  createdAt: string
  _count: { assessments: number }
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
  status: 'PENDING' | 'APPROVED' | 'REJECTED'
  createdAt: string
  team?: { id: string; teamName: string; boothNumber: string } | null
}

interface TeamForm {
  teamName: string
  boothNumber: string
  password: string
}

const fetchTeams = () => api.get<TeamData[]>('/admin/teams').then((r) => r.data)
const fetchSubmissions = () =>
  api.get<{ data: SubmissionData[] }>('/submissions').then((r) => r.data.data)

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
  const [boothInput, setBoothInput] = useState('')
  const [form, setForm] = useState<TeamForm>({ teamName: '', boothNumber: '', password: '' })
  const [formError, setFormError] = useState<string | null>(null)

  const { data: teams = [], isLoading: loadingTeams } = useQuery({
    queryKey: ['admin-teams'],
    queryFn: fetchTeams,
  })

  const { data: submissions = [], isLoading: loadingSubs } = useQuery({
    queryKey: ['admin-submissions'],
    queryFn: fetchSubmissions,
  })

  const filteredTeams = useMemo(
    () =>
      teams.filter(
        (t) =>
          t.teamName.toLowerCase().includes(search.toLowerCase()) ||
          t.boothNumber.toLowerCase().includes(search.toLowerCase()),
      ),
    [teams, search],
  )

  const filteredSubs = useMemo(
    () =>
      submissions.filter(
        (s) =>
          s.teamName.toLowerCase().includes(search.toLowerCase()) ||
          s.productName.toLowerCase().includes(search.toLowerCase()),
      ),
    [submissions, search],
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
      setModalMode(null)
    },
    onError: (err: unknown) => {
      setFormError(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
          'Gagal memperbarui tim.',
      )
    },
  })

  const deleteMut = useMutation({
    mutationFn: (id: string) => api.delete(`/admin/teams/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-teams'] })
      setDeleteTarget(null)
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
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-submissions'] })
      queryClient.invalidateQueries({ queryKey: ['admin-teams'] })
      setApproveTarget(null)
      setBoothInput('')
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

  const pendingCount = submissions.filter((s) => s.status === 'PENDING').length

  return (
    <div className="space-y-5">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs font-mono uppercase tracking-widest text-blue-600">
            Manajemen Tim
          </p>
          <h1 className="text-xl font-semibold text-[#060b19]">
            Tim Peserta ({teams.length})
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
            onClick={openCreate}
            className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-sm transition-colors"
          >
            + Tambah Tim
          </button>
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
          Tim Aktif ({teams.length})
        </button>
        <button
          onClick={() => setTab('submissions')}
          className={`pb-2.5 text-sm font-medium border-b-2 transition-colors ${
            tab === 'submissions'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-[#060b19]'
          }`}
        >
          Pendaftaran Masuk ({submissions.length})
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
                    <td className="py-3 px-4 font-medium text-[#060b19]">{t.teamName}</td>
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
                        className={`inline-block text-xs font-mono px-2 py-0.5 rounded-sm border ${
                          s.status === 'APPROVED'
                            ? 'bg-blue-600 text-white border-blue-600'
                            : s.status === 'REJECTED'
                            ? 'bg-red-600 text-white border-red-600'
                            : 'bg-slate-100 text-slate-700 border-slate-300'
                        }`}
                      >
                        {s.status}
                        {s.team?.boothNumber ? ` (${s.team.boothNumber})` : ''}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right space-x-2">
                      <button
                        onClick={() => setDetailSub(s)}
                        className="text-xs font-medium border border-slate-300 bg-white hover:border-blue-600 text-[#060b19] px-2.5 py-1 rounded-sm"
                      >
                        Detail
                      </button>
                      {s.status === 'PENDING' && (
                        <button
                          onClick={() => {
                            setApproveTarget(s)
                            setBoothInput('')
                          }}
                          className="text-xs font-medium bg-blue-600 hover:bg-blue-700 text-white px-2.5 py-1 rounded-sm"
                        >
                          Approve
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
                  href={`${import.meta.env.VITE_API_BASE_URL?.replace('/api/v1', '') || 'http://localhost:3005'}${detailSub.posterUrl}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-blue-600 hover:underline"
                >
                  Lihat File Poster A3 -&gt;
                </a>
              )}
            </div>
          </div>
        </Modal>
      )}

      {/* Approve Submission Modal */}
      {approveTarget && (
        <Modal title="Approve Pendaftaran" onClose={() => setApproveTarget(null)}>
          <p className="text-sm text-slate-600 mb-4">
            Masukkan nomor stand untuk tim{' '}
            <span className="font-semibold text-[#060b19]">{approveTarget.teamName}</span> agar otomatis masuk ke daftar Tim Peserta:
          </p>
          <input
            type="text"
            placeholder="Contoh: D1"
            value={boothInput}
            onChange={(e) => setBoothInput(e.target.value)}
            className="w-full border border-slate-300 px-3 py-2 text-sm rounded-sm mb-4 focus:outline-none focus:border-blue-600"
          />
          <div className="flex gap-2">
            <button
              onClick={() => setApproveTarget(null)}
              className="flex-1 py-2 border border-slate-300 text-sm font-medium rounded-sm hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              disabled={!boothInput.trim() || statusMut.isPending}
              onClick={() =>
                statusMut.mutate({
                  id: approveTarget.id,
                  status: 'APPROVED',
                  boothNumber: boothInput.trim(),
                })
              }
              className="flex-1 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-sm disabled:opacity-40"
            >
              Approve &amp; Aktifkan
            </button>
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
