import { NavLink, useNavigate } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import logo from '@/assets/zetech-logo.svg'

const NAV_ITEMS = [
  { to: '/admin/dashboard', label: 'Dashboard' },
  { to: '/admin/teams', label: 'Tim Peserta' },
  { to: '/admin/users', label: 'Mahasiswa & Dosen' },
  { to: '/admin/recap', label: 'Rekapitulasi' },
]

interface SidebarProps {
  open?: boolean
  onClose?: () => void
}

export default function Sidebar({ open = false, onClose }: SidebarProps) {
  const navigate = useNavigate()
  const { logout } = useAuthStore()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const content = (
    <aside className="w-56 h-full shrink-0 bg-white border-r border-slate-200 flex flex-col justify-between">
      <div>
        <div className="h-14 px-5 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <img src={logo} alt="ZeTech" className="h-5 w-auto" />
            <span className="text-sm font-semibold tracking-tight text-[#060b19]">
              ZeScore Admin
            </span>
          </div>
          {onClose && (
            <button
              onClick={onClose}
              className="md:hidden text-xs font-mono text-slate-500 hover:text-[#060b19]"
            >
              [X]
            </button>
          )}
        </div>

        <nav className="p-3 space-y-1">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={onClose}
              className={({ isActive }) =>
                `block px-3 py-2 text-sm rounded-sm transition-colors ${
                  isActive
                    ? 'bg-blue-600 text-white font-medium'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-[#060b19]'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="p-3 border-t border-slate-200">
        <button
          onClick={handleLogout}
          className="w-full text-left px-3 py-2 text-xs font-medium text-slate-600 hover:text-red-700 hover:bg-red-50 rounded-sm transition-colors"
        >
          Keluar
        </button>
      </div>
    </aside>
  )

  return (
    <>
      {/* Desktop */}
      <div className="hidden md:flex">{content}</div>

      {/* Mobile Drawer */}
      {open && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div className="fixed inset-0 bg-black/40" onClick={onClose} />
          <div className="relative z-10 h-full">{content}</div>
        </div>
      )}
    </>
  )
}
