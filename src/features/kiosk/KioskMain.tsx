import React, { useState } from 'react'
import { useKioskStore } from '@/store/useKioskStore'
import api from '@/config/api'

const KioskMain: React.FC = () => {
  const { setEvaluator, setStep, setVotesRemaining } = useKioskStore()
  const [idInput, setIdInput] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const canSubmit = idInput.trim().length >= 7

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      const { data } = await api.post('/kiosk/check-identity', {
        idNumber: idInput.trim(),
      })
      setEvaluator({
        idNumber: data.data.idNumber,
        name: data.data.name,
        type: data.data.type,
      })
      // Sinkronkan sisa voucher dari server (khusus mahasiswa).
      if (typeof data.data.votesRemaining === 'number') {
        setVotesRemaining(data.data.votesRemaining)
      }
      setStep('TEAM_SELECT')
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } }).response?.data?.message
      setError(msg ?? 'Terjadi kesalahan. Coba lagi.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="w-full max-w-md bg-white border border-[#d6d6d0] rounded-sm p-8">
      <p className="text-xs font-mono uppercase tracking-widest text-blue-600 mb-2">
        Langkah 01 / Identifikasi
      </p>
      <h1 className="text-2xl font-semibold text-[#111111] tracking-tight mb-1.5">
        Masukkan NIM atau NIDN
      </h1>
      <p className="text-sm text-[#555550] mb-6">
        Gunakan NIM untuk mahasiswa atau NIDN untuk dosen juri.
      </p>

      {error && (
        <div className="mb-4 p-3 border border-red-300 bg-red-50 text-red-800 text-xs rounded-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-[#333330] mb-1.5">
            Nomor Identitas
          </label>
          <input
            type="text"
            autoFocus
            inputMode="numeric"
            pattern="[0-9]*"
            value={idInput}
            onChange={(e) => setIdInput(e.target.value.replace(/\D/g, ''))}
            placeholder="Contoh: 2111001"
            className="w-full border border-[#d6d6d0] bg-white px-3.5 py-2.5 text-base font-mono rounded-sm focus:outline-none focus:border-[#111111]"
          />
        </div>

        <button
          type="submit"
          disabled={!canSubmit || loading}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium py-2.5 px-4 rounded-sm transition-colors disabled:opacity-40"
        >
          {loading ? 'Memeriksa...' : 'Lanjutkan ->'}
        </button>
      </form>
    </div>
  )
}

export default KioskMain
