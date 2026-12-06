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
  const [posterUrl, setPosterUrl] = useState('')

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (
      !teamName.trim() ||
      !productName.trim() ||
      !productDescription.trim() ||
      !partnerName.trim() ||
      !leaderInfo.trim() ||
      !leaderPhone.trim() ||
      !member2.trim() ||
      !member3.trim() ||
      !member4.trim() ||
      !member5.trim() ||
      !videoLink.trim() ||
      !posterUrl.trim() ||
      !adminDocsLink.trim()
    ) {
      setError('Semua field wajib diisi.')
      return
    }

    if (!/^\d{8,15}$/.test(leaderPhone.trim())) {
      setError('No Telp ketua harus berupa angka (8-15 digit).')
      return
    }

    const isValidHttpUrl = (val: string) => {
      try {
        const u = new URL(val.trim())
        return u.protocol === 'http:' || u.protocol === 'https:'
      } catch {
        return false
      }
    }

    if (!isValidHttpUrl(videoLink)) {
      setError('Link Video harus berupa URL yang valid (http/https).')
      return
    }

    if (!isValidHttpUrl(adminDocsLink)) {
      setError('Link Dokumen Administrasi harus berupa URL yang valid (http/https).')
      return
    }

    if (!isValidHttpUrl(posterUrl)) {
      setError('Link Poster (A3) harus berupa URL yang valid (http/https).')
      return
    }

    setSubmitting(true)

    try {
      const members = [member2, member3, member4, member5]
        .map((m) => m.trim())
        .filter(Boolean)

      await api.post('/submissions', {
        teamName,
        productName,
        productDescription,
        partnerName,
        leaderInfo,
        leaderPhone,
        members,
        videoLink,
        adminDocsLink,
        posterUrl: posterUrl.trim() || null,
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
      <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center p-6 font-sans antialiased">
        <div className="max-w-md w-full bg-white rounded-sm border border-slate-200 p-8 text-center">
          <p className="text-xs font-mono uppercase tracking-widest text-blue-600 mb-2">
            Terkirim
          </p>
          <h1 className="text-xl font-semibold text-[#060b19] mb-2">Pendaftaran Berhasil</h1>
          <p className="text-sm text-slate-600 mb-6 leading-relaxed">
            Data karya expo untuk tim <span className="font-semibold text-[#060b19]">{teamName}</span> telah tersimpan dan menunggu verifikasi panitia.
          </p>
          <div className="flex justify-center">
            <Link
              to="/"
              className="px-5 py-2.5 rounded-sm bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium transition-colors"
            >
              Kembali ke Beranda
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] py-10 px-4 font-sans antialiased">
      <div className="max-w-2xl mx-auto bg-white rounded-sm border border-slate-200 p-6 sm:p-8">
        <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-200">
          <div>
            <p className="text-xs font-mono uppercase tracking-widest text-blue-600 mb-1">
              Formulir Peserta
            </p>
            <h1 className="text-xl font-semibold text-[#060b19]">Pendaftaran Expo &amp; Pendataan Karya</h1>
          </div>
          <Link to="/" className="text-xs font-medium text-slate-600 hover:text-[#060b19]">
            &lt;- Beranda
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
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Nama Tim <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                required
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Nama Produk <span className="text-red-600">*</span>
              </label>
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
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Deskripsi Singkat Produk <span className="text-red-600">*</span>
            </label>
            <textarea
              required
              rows={3}
              value={productDescription}
              onChange={(e) => setProductDescription(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Nama MITRA <span className="text-red-600">*</span>
            </label>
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
                Nama dan NIM Anggota 1 (Ketua) <span className="text-red-600">*</span>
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
              <label className="block text-sm font-medium text-slate-700 mb-1">
                No Telp (Ketua) <span className="text-red-600">*</span>
              </label>
              <input
                type="tel"
                inputMode="numeric"
                required
                placeholder="08xxxxxxxxxx"
                value={leaderPhone}
                onChange={(e) => setLeaderPhone(e.target.value.replace(/\D/g, ''))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Nama dan NIM Anggota 2 <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                required
                value={member2}
                onChange={(e) => setMember2(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Nama dan NIM Anggota 3 <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                required
                value={member3}
                onChange={(e) => setMember3(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Nama dan NIM Anggota 4 <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                required
                value={member4}
                onChange={(e) => setMember4(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Nama dan NIM Anggota 5 <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                required
                value={member5}
                onChange={(e) => setMember5(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Link Video <span className="text-red-600">*</span>
            </label>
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
              Link Poster (A3) - Google Drive <span className="text-red-600">*</span>
            </label>
            <input
              type="url"
              required
              placeholder="https://drive.google.com/..."
              value={posterUrl}
              onChange={(e) => setPosterUrl(e.target.value)}
              className="w-full rounded-sm border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:border-blue-600"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Link Dokumen Administrasi (SRS, SDD, PDHUPL, BAST) <span className="text-red-600">*</span>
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
            className="w-full py-2.5 px-4 rounded-sm bg-blue-600 hover:bg-blue-700 text-white font-medium text-sm transition-colors disabled:opacity-50"
          >
            {submitting ? 'Mengirim...' : 'Kirim Pendaftaran Karya'}
          </button>
        </form>
      </div>
    </div>
  )
}
