import { useState, useCallback } from 'react'
import * as XLSX from 'xlsx'
import api from '@/config/api'
import { toast } from '@/utils/toast'

interface ImportResult {
  imported: number
  skipped: Array<{ id: string; name: string; reason: string }>
  errors: Array<{ row: number; message: string }>
}

interface ParsedUser {
  id: string
  name: string
  role: 'STUDENT' | 'LECTURER'
}

interface CsvImportModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
}

type ImportType = 'dosen' | 'mahasiswa'

const DOSEN_HEADERS = ['DOSEN', 'KODE', 'NIK/NIP', 'NIDN', 'EMAIL']
const MAHASISWA_HEADERS = ['No.', 'Nama', 'NIM']

function toUser(row: Record<string, string>, type: ImportType): ParsedUser | null {
  if (type === 'mahasiswa') {
    const id = (row['NIM'] ?? '').trim()
    const name = (row['Nama'] ?? '').trim()
    return id && name ? { id, name, role: 'STUDENT' } : null
  }

  const id = ((row['NIDN'] ?? '').trim() || (row['NIK/NIP'] ?? '').trim())
  const name = (row['DOSEN'] ?? '').trim()
  return id && name ? { id, name, role: 'LECTURER' } : null
}

export default function CsvImportModal({ isOpen, onClose, onSuccess }: CsvImportModalProps) {
  const [importType, setImportType] = useState<ImportType>('mahasiswa')
  const [file, setFile] = useState<File | null>(null)
  const [parsedRows, setParsedRows] = useState<Array<Record<string, string>>>([])
  const [isImporting, setIsImporting] = useState(false)
  const [result, setResult] = useState<ImportResult | null>(null)
  const [error, setError] = useState<string | null>(null)

  const resetFileState = () => {
    setFile(null)
    setParsedRows([])
    setResult(null)
    setError(null)
    const input = document.getElementById('csv-file-input') as HTMLInputElement | null
    if (input) input.value = ''
  }

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0]
    if (!selectedFile) return

    setFile(selectedFile)
    setError(null)
    setResult(null)
    setParsedRows([])

    const reader = new FileReader()
    reader.onload = (event) => {
      try {
        const data = new Uint8Array(event.target?.result as ArrayBuffer)
        const workbook = XLSX.read(data, { type: 'array' })
        const worksheet = workbook.Sheets[workbook.SheetNames[0]]
        const raw = XLSX.utils.sheet_to_json<unknown[]>(worksheet, {
          header: 1,
          defval: '',
        })

        if (raw.length === 0) {
          setError('File CSV kosong.')
          return
        }

        const headers = (raw[0] as unknown[]).map((h) =>
          String(h ?? '').trim().replace(/^\uFEFF/, ''),
        )
        const expectedHeaders = importType === 'dosen' ? DOSEN_HEADERS : MAHASISWA_HEADERS
        const missingHeaders = expectedHeaders.filter((h) => !headers.includes(h))
        if (missingHeaders.length > 0) {
          setError(
            `Header tidak sesuai untuk ${importType === 'dosen' ? 'Dosen' : 'Mahasiswa'}. ` +
              `Ditemukan: [${headers.join(', ')}]. Diperlukan: [${expectedHeaders.join(', ')}].`,
          )
          return
        }

        const objectData = raw.slice(1).map((row) => {
          const cells = row as unknown[]
          const obj: Record<string, string> = {}
          headers.forEach((header, index) => {
            const cell = cells[index]
            obj[header] = cell === undefined || cell === null ? '' : String(cell).trim()
          })
          return obj
        })

        if (objectData.length === 0) {
          setError('File tidak memiliki baris data.')
          return
        }

        setParsedRows(objectData)
      } catch (err) {
        setError(`Gagal membaca file: ${(err as Error).message}`)
      }
    }
    reader.readAsArrayBuffer(selectedFile)
  }, [importType])

  const handleImport = async () => {
    if (parsedRows.length === 0) {
      setError('Tidak ada data untuk diimport.')
      return
    }

    setIsImporting(true)
    setError(null)
    setResult(null)

    try {
      // Ambil data terbaru dari server supaya validasi duplikat tidak memakai cache stale.
      const existing = await api.get<Array<{ id: string; name: string }>>('/admin/users')
      const seenIds = new Set(existing.data.map((u) => String(u.id).trim().toLowerCase()))
      const skipped: ImportResult['skipped'] = []
      const errors: ImportResult['errors'] = []
      let imported = 0

      for (const [index, row] of parsedRows.entries()) {
        const user = toUser(row, importType)
        if (!user) {
          errors.push({
            row: index + 2, // +1 untuk header, +1 untuk numbering 1-based
            message: importType === 'mahasiswa'
              ? 'NIM dan Nama wajib diisi.'
              : 'NIDN (atau NIK/NIP) dan Nama DOSEN wajib diisi.',
          })
          continue
        }

        const key = user.id.toLowerCase()
        if (seenIds.has(key)) {
          skipped.push({ id: user.id, name: user.name, reason: 'sudah terdaftar' })
          continue
        }

        seenIds.add(key)
        try {
          await api.post('/admin/users', user)
          imported += 1
        } catch (err: unknown) {
          const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
          errors.push({ row: index + 2, message: msg ?? 'Gagal menyimpan data.' })
        }
      }

      const summary: ImportResult = { imported, skipped, errors }
      setResult(summary)
      toast({
        message:
          `Import selesai: ${imported} data baru, ${skipped.length} dilewati (sudah ada).` +
          (errors.length > 0 ? ` ${errors.length} baris error.` : ''),
        type: errors.length > 0 ? 'warning' : skipped.length > 0 ? 'info' : 'success',
        duration: 6000,
      })
      onSuccess()
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message
      setError(msg ?? 'Gagal mengimport data.')
      toast({ message: msg ?? 'Gagal mengimport data.', type: 'error' })
    } finally {
      setIsImporting(false)
    }
  }

  const handleDownloadTemplate = () => {
    const headers = importType === 'dosen' ? DOSEN_HEADERS : MAHASISWA_HEADERS
    const worksheet = XLSX.utils.aoa_to_sheet([headers])
    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Template')
    XLSX.writeFile(workbook, `template-import-${importType}.csv`)
  }

  if (!isOpen) return null

  const expectedHeaders = importType === 'dosen' ? DOSEN_HEADERS : MAHASISWA_HEADERS
  const previewData = parsedRows.slice(0, 10)

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-sm w-full max-w-3xl max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 shrink-0">
          <h3 className="text-sm font-semibold text-[#060b19]">
            Import CSV {importType === 'dosen' ? 'Dosen' : 'Mahasiswa'}
          </h3>
          <button
            onClick={onClose}
            className="text-xs font-mono text-slate-500 hover:text-[#060b19] px-1.5 py-0.5"
          >
            [X]
          </button>
        </div>

        <div className="p-5 overflow-y-auto flex-1">
          {/* Type selector */}
          <div className="mb-4">
            <label className="block text-xs font-medium text-slate-700 mb-2">Jenis Data</label>
            <div className="flex flex-wrap gap-4">
              {([
                ['mahasiswa', 'Mahasiswa (NIM, Nama)'],
                ['dosen', 'Dosen (NIDN, Nama, Email, dll)'],
              ] as Array<[ImportType, string]>).map(([value, label]) => (
                <label key={value} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="import-type"
                    value={value}
                    checked={importType === value}
                    onChange={() => {
                      if (value === importType) return
                      setImportType(value)
                      resetFileState()
                    }}
                    className="mt-0.5"
                  />
                  <span className="text-sm text-[#060b19]">{label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Header info + template */}
          <div className="mb-4 p-3 border border-slate-200 rounded-sm bg-slate-50">
            <p className="text-xs text-slate-600 mb-2">
              Header yang diharapkan:{' '}
              <span className="font-mono text-[#060b19]">{expectedHeaders.join(', ')}</span>
            </p>
            <p className="text-[11px] text-slate-500 mb-2">
              Data yang sudah terdaftar akan dilewati otomatis dan ditampilkan di bawah setelah
              import selesai.
            </p>
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="text-xs font-medium text-blue-600 hover:underline"
            >
              Download Template CSV
            </button>
          </div>

          {/* File upload */}
          <div className="mb-4">
            <label className="block text-xs font-medium text-slate-700 mb-1">File CSV</label>
            <div className="border-2 border-dashed border-slate-300 rounded-sm p-6 text-center">
              <input
                type="file"
                accept=".csv,.xlsx,.xls"
                onChange={handleFileChange}
                className="hidden"
                id="csv-file-input"
              />
              <label
                htmlFor="csv-file-input"
                className="cursor-pointer flex flex-col items-center gap-2 text-slate-600"
              >
                <svg
                  width="32"
                  height="32"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  className="text-slate-400"
                >
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="17 8 12 3 7 8" />
                  <line x1="12" y1="3" x2="12" y2="15" />
                </svg>
                <span>Klik untuk pilih file CSV / Excel</span>
                <span className="text-xs text-slate-400">Format: CSV, XLSX, XLS</span>
              </label>
              {file && (
                <p className="text-xs font-mono text-slate-500 mt-2">
                  {file.name} ({(file.size / 1024).toFixed(1)} KB)
                </p>
              )}
            </div>
            {error && (
              <div className="mt-2 p-2.5 border border-red-300 bg-red-50 text-red-800 text-xs rounded-sm">
                {error}
              </div>
            )}
          </div>

          {/* Preview */}
          {previewData.length > 0 && (
            <div className="mb-4">
              <p className="text-xs font-medium text-slate-700 mb-2">
                Preview Data ({parsedRows.length} baris
                {parsedRows.length > 10 ? ', menampilkan 10 pertama' : ''})
              </p>
              <div className="border border-slate-200 rounded-sm overflow-x-auto max-h-64">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-mono uppercase tracking-wider text-slate-500">
                      {expectedHeaders.map((h) => (
                        <th key={h} className="py-2 px-3">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {previewData.map((row, rowIndex) => (
                      <tr key={rowIndex} className="hover:bg-slate-50/80">
                        {expectedHeaders.map((h) => (
                          <td key={h} className="py-2 px-3 text-xs">
                            {row[h] || '-'}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Result */}
          {result && (
            <div className="space-y-3">
              <div className="p-3 border border-emerald-300 bg-emerald-50 text-emerald-800 text-xs rounded-sm">
                <p className="font-semibold">Import Selesai</p>
                <p>Data baru diimport: {result.imported}</p>
                <p>Data dilewati (sudah ada): {result.skipped.length}</p>
                {result.errors.length > 0 && <p>Baris error: {result.errors.length}</p>}
              </div>

              {result.skipped.length > 0 && (
                <div className="p-3 border border-amber-300 bg-amber-50 text-amber-800 text-xs rounded-sm max-h-48 overflow-y-auto">
                  <p className="font-semibold mb-2">Sudah ada (tidak diimport ulang):</p>
                  <ul className="list-disc list-inside space-y-1">
                    {result.skipped.map((item, idx) => (
                      <li key={idx}>
                        <span className="font-mono">{item.id}</span> - {item.name} ({item.reason})
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {result.errors.length > 0 && (
                <div className="p-3 border border-red-300 bg-red-50 text-red-800 text-xs rounded-sm max-h-48 overflow-y-auto">
                  <p className="font-semibold mb-2">Baris bermasalah:</p>
                  <ul className="list-disc list-inside space-y-1">
                    {result.errors.map((err, idx) => (
                      <li key={idx}>
                        Baris {err.row}: {err.message}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="px-5 py-3.5 border-t border-slate-200 shrink-0 flex justify-end gap-2">
          <button
            onClick={onClose}
            className="px-4 py-2 border border-slate-300 text-sm font-medium rounded-sm hover:bg-slate-50"
          >
            Tutup
          </button>
          {!result && parsedRows.length > 0 && (
            <button
              onClick={handleImport}
              disabled={isImporting}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-sm disabled:opacity-50"
            >
              {isImporting ? 'Mengimport...' : 'Import Data'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
