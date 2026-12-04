import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import api from '@/config/api'

export default function RegistrationPage(): React.JSX.Element {
  const [teamName, setTeamName] = useState('')
  const [productName, setProductName] = useState('')
  const [productDescription, setProductDescription] = useState('')
  const [partnerName, setPartnerName] = useState('')
  const [leaderInfo, setLeaderInfo] = useState('')
  const [leaderPhone, setLeaderPhone] = useState('')
  const [member2, setMember2] = useState('')
  const [member3, setMember3] = useState('')
  const [member4, setMember4] = useState('')
  const [member5, setMember5] = useState('')
  const [videoLink, setVideoLink] = useState('')
  const [adminDocsLink, setAdminDocsLink] = useState('')
  const [poster, setPoster] = useState<File | null>(null)

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)

    try {
      const formData = new FormData()
      formData.append('teamName', teamName)
      formData.append('productName', productName)
      formData.append('productDescription', productDescription)
      formData.append('partnerName', partnerName)
      formData.append('leaderInfo', leaderInfo)
      formData.append('leaderPhone', leaderPhone)

      const members = [member2, member3, member4, member5]
        .map((m) => m.trim())
        .filter(Boolean)
      formData.append('members', JSON.stringify(members))

      formData.append('videoLink', videoLink)
      formData.append('adminDocsLink', adminDocsLink)
      if (poster) {
        formData.append('poster', poster)
      }

      await api.post('/submissions', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })

      setSuccess(true)
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Gagal mengirim pendaftaran. Silakan coba lagi.'
      setError(msg)
    } finally {
      setSubmitting(false)
    }
  }

  if (success) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-sm border border-slate-200 p-8 text-center">
          <div className="w-14 h-14 mx-auto mb-4 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center text-2xl font-bold">
            ✓
          </div>
          <h1 className="text-2xl font-bold text-slate-900 mb-2">Pendaftaran Berhasil!</h1>
          <p className="text-slate-600 text-sm mb-6">
            Data karya expo untuk tim <span className="font-semibold">{teamName}</span> telah tersimpan dan menunggu verifikasi panitia.
          </p>
          <div className="flex gap-3 justify-center">
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700"
            >
              Daftar Tim Lain
            </button>
            <Link
              to="/kiosk"
              className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-100"
            >
              Ke Kiosk
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4">
      <div className="max-w-2xl mx-auto bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sm:p-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Pendaftaran Expo & Pendataan Karya</h1>
            <p className="text-sm text-slate-500 mt-1">Lengkapi data tim, produk, dan dokumen pendukung.</p>
          </div>
          <Link to="/kiosk" className="text-sm text-indigo-600 hover:underline">
            ← Kembali ke Kiosk
          </Link>
        </div>

        {error && (
          <div className="mb-6 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Nama Tim *</label>
              <input
                type="text"
                required
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Nama Produk *</label>
              <input
                type="text"
                required
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Deskripsi Singkat Produk *</label>
            <textarea
              required
              rows={3}
              value={productDescription}
              onChange={(e) => setProductDescription(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Nama MITRA *</label>
            <input
              type="text"
              required
              value={partnerName}
              onChange={(e) => setPartnerName(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Nama dan NIM Anggota 1 (Ketua) *
              </label>
              <input
                type="text"
                required
                placeholder="Contoh: Budi Santoso - 2111001"
                value={leaderInfo}
                onChange={(e) => setLeaderInfo(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">No Telp (Ketua) *</label>
              <input
                type="tel"
                required
                placeholder="08xxxxxxxxxx"
                value={leaderPhone}
                onChange={(e) => setLeaderPhone(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Nama dan NIM Anggota 2</label>
              <input
                type="text"
                value={member2}
                onChange={(e) => setMember2(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Nama dan NIM Anggota 3</label>
              <input
                type="text"
                value={member3}
                onChange={(e) => setMember3(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Nama dan NIM Anggota 4</label>
              <input
                type="text"
                value={member4}
                onChange={(e) => setMember4(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Nama dan NIM Anggota 5</label>
              <input
                type="text"
                value={member5}
                onChange={(e) => setMember5(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Link Video *</label>
            <input
              type="url"
              required
              placeholder="https://..."
              value={videoLink}
              onChange={(e) => setVideoLink(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Poster (A3) — PDF / Gambar (Maks 10MB)
            </label>
            <input
              type="file"
              accept=".pdf,image/*"
              onChange={(e) => setPoster(e.target.files?.[0] ?? null)}
              className="w-full text-sm text-slate-600 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Link Dokumen Administrasi (SRS, SDD, PDHUPL, BAST) *
            </label>
            <input
              type="url"
              required
              placeholder="https://drive.google.com/..."
              value={adminDocsLink}
              onChange={(e) => setAdminDocsLink(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 rounded-lg bg-indigo-600 text-white font-medium text-sm hover:bg-indigo-700 disabled:opacity-50"
          >
            {submitting ? 'Mengirim...' : 'Kirim Pendaftaran Karya'}
          </button>
        </form>
      </div>
    </div>
  )
}
