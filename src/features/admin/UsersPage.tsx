import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from '@/config/api'
import CsvImportModal from './components/CsvImportModal.tsx'

interface UserData {
  id: string
  name: string
  role: 'STUDENT' | 'LECTURER'
  createdAt: string
  _count: { assessments: number }
}

interface UserForm {
  id: string
  name: string
  role: 'STUDENT' | 'LECTURER'
  password: string
}

const PAGE_SIZE = 10

const fetchUsers = () => api.get<UserData[]>('/admin/users').then((r) => r.data)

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
      <div className="bg-white border border-slate-200 rounded-sm w-full max-w-md">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200">
          <h3 className="text-sm font-semibold text-[#060b19]">{title}</h3>
          <button
            onClick={onClose}
            className="text-xs font-mono text-slate-500 hover:text-[#060b19] px-1.5 py-0.5"
          >
            [X]
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  )
}

export default function UsersPage() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState<'ALL' | 'STUDENT' | 'LECTURER'>('ALL')
  const [page, setPage] = useState(1)
  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null)
  const [editingUser, setEditingUser] = useState<UserData | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<UserData | null>(null)
  const [form, setForm] = useState<UserForm>({ id: '', name: '', role: 'STUDENT', password: '' })
  const [formError, setFormError] = useState<string | null>(null)
  const [importModalOpen, setImportModalOpen] = useState(false)

  const { data: users = [], isLoading } = useQuery({
    queryKey: ['admin-users'],
    queryFn: fetchUsers,
    // Polling ringan supaya angka penilaian ikut update saat kiosk dipakai
    // di device lain (sebelumnya halaman ini tidak pernah refresh otomatis).
    refetchInterval: 10_000,
    refetchOnWindowFocus: true,
  })

  const filtered = useMemo(() => {
    return users.filter((u) => {
      const matchRole = roleFilter === 'ALL' || u.role === roleFilter
      const matchSearch =
        u.name.toLowerCase().includes(search.toLowerCase()) ||
        u.id.toLowerCase().includes(search.toLowerCase())
      return matchRole && matchSearch
    })
  }, [users, search, roleFilter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const paginated = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  const createMut = useMutation({
    mutationFn: (body: UserForm) => api.post('/admin/users', body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] })
      setModalMode(null)
    },
    onError: (err: unknown) => {
      setFormError(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
          'Gagal menambah user.',
      )
    },
  })

  const updateMut = useMutation({
    mutationFn: ({ id, body }: { id: string; body: Partial<UserForm> }) =>
      api.put(`/admin/users/${id}`, body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] })
      setModalMode(null)
    },
    onError: (err: unknown) => {
      setFormError(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
          'Gagal memperbarui user.',
      )
    },
  })

  const deleteMut = useMutation({
    mutationFn: (id: string) => api.delete(`/admin/users/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] })
      setDeleteTarget(null)
    },
  })

  const openCreate = () => {
    setForm({ id: '', name: '', role: 'STUDENT', password: '' })
    setFormError(null)
    setEditingUser(null)
    setModalMode('create')
  }

  const openEdit = (u: UserData) => {
    setForm({ id: u.id, name: u.name, role: u.role, password: '' })
    setFormError(null)
    setEditingUser(u)
    setModalMode('edit')
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)
    if (modalMode === 'create') {
      createMut.mutate(form)
    } else if (modalMode === 'edit' && editingUser) {
      updateMut.mutate({
        id: editingUser.id,
        body: { name: form.name, role: form.role },
      })
    }
  }

  const studentCount = users.filter((u) => u.role === 'STUDENT').length
  const lecturerCount = users.filter((u) => u.role === 'LECTURER').length

  return (
    <div className="space-y-5">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs font-mono uppercase tracking-widest text-blue-600">
            Manajemen Penilai
          </p>
          <h1 className="text-xl font-semibold text-[#060b19]">
            Mahasiswa ({studentCount}) &amp; Dosen ({lecturerCount})
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value as 'ALL' | 'STUDENT' | 'LECTURER')
              setPage(1)
            }}
            className="border border-slate-300 bg-white px-3 py-2 text-sm rounded-sm focus:outline-none focus:border-blue-600"
          >
            <option value="ALL">Semua Role</option>
            <option value="STUDENT">Mahasiswa</option>
            <option value="LECTURER">Dosen</option>
          </select>
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            placeholder="Cari nama atau NIM/NIDN..."
            className="border border-slate-300 bg-white px-3 py-2 text-sm rounded-sm focus:outline-none focus:border-blue-600 w-full sm:w-56"
          />
          <button
            onClick={() => setImportModalOpen(true)}
            className="bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium px-4 py-2 rounded-sm transition-colors"
          >
            Import CSV
          </button>
          <button
            onClick={openCreate}
            className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-sm transition-colors"
          >
            + Tambah User
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-sm overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-xs font-mono uppercase tracking-wider text-slate-500">
              <th className="py-3 px-4">NIM / NIDN</th>
              <th className="py-3 px-4">Nama</th>
              <th className="py-3 px-4">Role</th>
              <th className="py-3 px-4">Vote / Penilaian</th>
              <th className="py-3 px-4 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {isLoading ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-slate-500">
                  Memuat data user...
                </td>
              </tr>
            ) : paginated.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-slate-500">
                  Tidak ada user ditemukan.
                </td>
              </tr>
            ) : (
              paginated.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50/80">
                  <td className="py-3 px-4 font-mono text-xs text-[#060b19]">{u.id}</td>
                  <td className="py-3 px-4 font-medium text-[#060b19]">{u.name}</td>
                  <td className="py-3 px-4">
                    <span
                      className={`inline-block text-xs font-mono px-2 py-0.5 rounded-sm border ${
                        u.role === 'LECTURER'
                          ? 'bg-[#060b19] text-white border-[#060b19]'
                          : 'bg-slate-50 text-slate-700 border-slate-300'
                      }`}
                    >
                      {u.role === 'LECTURER' ? 'DOSEN' : 'MAHASISWA'}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-600">
                    {u.role === 'STUDENT' ? (
                      <span
                        className={
                          (u._count?.assessments ?? 0) >= 2
                            ? 'text-emerald-600 font-semibold'
                            : undefined
                        }
                      >
                        {u._count?.assessments ?? 0}/2 vote
                      </span>
                    ) : (
                      <span>{u._count?.assessments ?? 0}x nilai</span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right space-x-2">
                    <button
                      onClick={() => openEdit(u)}
                      className="text-xs font-medium border border-slate-300 bg-white hover:border-blue-600 text-[#060b19] px-2.5 py-1 rounded-sm"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => setDeleteTarget(u)}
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

      {/* Pagination */}
      <div className="flex items-center justify-between text-xs text-slate-600">
        <span className="font-mono">
          Menampilkan {paginated.length} dari {filtered.length} data (Hal {currentPage}/{totalPages})
        </span>
        <div className="flex items-center gap-1.5">
          <button
            disabled={currentPage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="px-3 py-1.5 border border-slate-300 bg-white rounded-sm hover:border-blue-600 disabled:opacity-40"
          >
            &lt;- Prev
          </button>
          <button
            disabled={currentPage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="px-3 py-1.5 border border-slate-300 bg-white rounded-sm hover:border-blue-600 disabled:opacity-40"
          >
            Next -&gt;
          </button>
        </div>
      </div>

      {/* Create / Edit Modal */}
      {modalMode && (
        <Modal
          title={modalMode === 'create' ? 'Tambah User Baru' : 'Edit User'}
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
                NIM / NIDN
              </label>
              <input
                type="text"
                required
                disabled={modalMode === 'edit'}
                value={form.id}
                onChange={(e) => setForm({ ...form, id: e.target.value })}
                className="w-full border border-slate-300 px-3 py-2 text-sm font-mono rounded-sm focus:outline-none focus:border-blue-600 disabled:bg-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nama Lengkap
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full border border-slate-300 px-3 py-2 text-sm rounded-sm focus:outline-none focus:border-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Role
              </label>
              <select
                value={form.role}
                onChange={(e) =>
                  setForm({ ...form, role: e.target.value as 'STUDENT' | 'LECTURER' })
                }
                className="w-full border border-slate-300 px-3 py-2 text-sm rounded-sm focus:outline-none focus:border-blue-600"
              >
                <option value="STUDENT">Mahasiswa</option>
                <option value="LECTURER">Dosen</option>
              </select>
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
        <Modal title="Hapus User" onClose={() => setDeleteTarget(null)}>
          <p className="text-sm text-slate-600 mb-5">
            Yakin ingin menghapus{' '}
            <span className="font-semibold text-[#060b19]">{deleteTarget.name}</span> ({deleteTarget.id})?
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

      {/* CSV Import Modal */}
      <CsvImportModal
        isOpen={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        onSuccess={() => {
          setImportModalOpen(false)
          queryClient.invalidateQueries({ queryKey: ['admin-users'] })
        }}
      />
    </div>
  )
}
