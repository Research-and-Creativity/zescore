import { useSyncExternalStore } from 'react'
import { getSnapshot, subscribe, type ToastType } from './toast'

const STYLES: Record<ToastType, string> = {
  success: 'bg-green-600',
  error: 'bg-red-600',
  warning: 'bg-yellow-500',
  info: 'bg-blue-600',
}

export function ToastContainer() {
  const items = useSyncExternalStore(subscribe, getSnapshot, getSnapshot)

  if (items.length === 0) return null

  return (
    <div className="fixed top-4 right-4 z-[100] flex flex-col gap-2">
      {items.map((item) => (
        <div
          key={item.id}
          className={`min-w-[220px] max-w-sm p-3 rounded-md text-white text-sm font-medium shadow-lg transition-all ${STYLES[item.type]}`}
        >
          {item.message}
        </div>
      ))}
    </div>
  )
}

export default ToastContainer
