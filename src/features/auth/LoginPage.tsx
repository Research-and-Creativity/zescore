import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import api from '@/config/api'
import zetechLogo from '@/assets/zetech-logo.svg'

export default function LoginPage() {
  const navigate = useNavigate()
  const { setAuth } = useAuthStore()

  const [form, setForm] = useState({ identifier: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const { data } = await api.post('/auth/login/admin', {
        id: form.identifier,
        password: form.password,
      })
      setAuth({ id: data.user.id, name: data.user.name, role: 'admin' }, data.token)
      navigate('/admin/dashboard')
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } }).response?.data?.message
      setError(msg || 'Login gagal. Periksa kembali ID dan password.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#060b19] flex flex-col justify-between font-sans antialiased">
      <header className="border-b border-slate-200 bg-white">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3">
            <img src={zetechLogo} alt="ZeTech" className="h-7 w-auto" />
            <span className="text-sm font-semibold tracking-tight text-[#060b19]">
              ZeScore
            </span>
          </Link>
          <Link
            to="/"
            className="text-xs font-medium text-slate-600 hover:text-[#060b19]"
          >
            &lt;- Beranda
          </Link>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-sm bg-white border border-slate-200 rounded-sm p-6 sm:p-8">
          <p className="text-xs font-mono uppercase tracking-widest text-blue-600 mb-2">
            Admin Panel
          </p>
          <h1 className="text-xl font-semibold text-[#060b19] mb-1">
            Masuk Panitia
          </h1>
          <p className="text-sm text-slate-600 mb-6">
            Kelola tim, peserta, status kiosk, dan rekap nilai.
          </p>

          {error && (
            <div className="mb-4 p-3 border border-red-300 bg-red-50 text-red-800 text-xs rounded-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#333330] mb-1">
                ID Admin
              </label>
              <input
                type="text"
                required
                autoFocus
                placeholder="Masukkan ID Admin"
                value={form.identifier}
                onChange={(e) => setForm({ ...form, identifier: e.target.value })}
                className="w-full border border-[#d6d6d0] bg-white px-3 py-2 text-sm rounded-sm focus:outline-none focus:border-[#111111]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#333330] mb-1">
                Password
              </label>
              <input
                type="password"
                required
                placeholder="••••••••"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full border border-[#d6d6d0] bg-white px-3 py-2 text-sm rounded-sm focus:outline-none focus:border-[#111111]"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium py-2.5 px-4 rounded-sm transition-colors disabled:opacity-50"
            >
              {loading ? 'Memproses...' : 'Masuk'}
            </button>
          </form>
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-5xl mx-auto px-6 py-4 text-xs text-slate-500">
          ZeScore - ZeTech Expo
        </div>
      </footer>
    </div>
  )
}
