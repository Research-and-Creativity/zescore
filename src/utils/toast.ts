export type ToastType = 'success' | 'error' | 'info' | 'warning'

export interface ToastOptions {
  message: string
  type?: ToastType
  duration?: number
}

export interface ToastItem {
  id: number
  message: string
  type: ToastType
}

// ── Simple module-level toast store (no external dependency) ──────────────────
let toasts: ToastItem[] = []
let listeners: Array<() => void> = []
let nextId = 1

function emit() {
  for (const listener of listeners) listener()
}

export function subscribe(listener: () => void) {
  listeners.push(listener)
  return () => {
    listeners = listeners.filter((l) => l !== listener)
  }
}

export function getSnapshot() {
  return toasts
}

/**
 * Tampilkan notifikasi toast. Bisa dipanggil dari mana saja (bukan hook).
 * Contoh: toast({ message: 'Berhasil!', type: 'success' })
 */
export function toast(options: ToastOptions): number {
  const id = nextId++
  const item: ToastItem = {
    id,
    message: options.message,
    type: options.type ?? 'info',
  }

  toasts = [...toasts, item]
  emit()

  const duration = options.duration ?? 3000
  window.setTimeout(() => {
    toasts = toasts.filter((t) => t.id !== id)
    emit()
  }, duration)

  return id
}
