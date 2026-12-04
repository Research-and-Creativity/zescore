import { useAuthStore } from '@/store/authStore'

interface NavbarProps {
  onMenuClick?: () => void
}

export default function Navbar({ onMenuClick }: NavbarProps) {
  const { user } = useAuthStore()

  return (
    <header className="h-14 shrink-0 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between">
      <div className="flex items-center gap-3">
        {onMenuClick && (
          <button
            onClick={onMenuClick}
            className="md:hidden text-xs font-mono border border-slate-300 px-2.5 py-1 rounded-sm text-[#060b19]"
          >
            Menu
          </button>
        )}
        <span className="text-xs font-mono uppercase tracking-wider text-blue-600">
          Panel Panitia
        </span>
      </div>
      <span className="text-xs font-medium text-[#060b19]">
        {user?.name ?? 'Admin'}
      </span>
    </header>
  )
}
