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

    if (poster) {
      const isAllowedType = poster.type === 'application/pdf' || poster.type.startsWith('image/')
      if (!isAllowedType) {
        setError('Poster harus berupa file PDF atau gambar (JPG, PNG, WEBP, dll).')
        return
      }
      if (poster.size > 10 * 1024 * 1024) {
        setError('Ukuran file Poster maksimal 10MB.')
        return
      }
    }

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
              Poster (A3) - PDF / Gambar (Maks 10MB)
            </label>
            <input
              type="file"
              accept=".pdf,image/*"
              onChange={(e) => setPoster(e.target.files?.[0] ?? null)}
              className="w-full text-sm text-slate-600 border border-slate-300 rounded-sm bg-white p-1.5 file:mr-3 file:py-1.5 file:px-3 file:rounded-sm file:border file:border-slate-300 file:text-xs file:font-medium file:bg-slate-50 file:text-[#060b19] hover:file:border-blue-600 file:cursor-pointer"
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
