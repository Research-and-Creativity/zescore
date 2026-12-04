interface Props {
  label: string
  value: string | number
  sub?: string
  icon?: React.ReactNode
  color?: string
}

export default function StatCard({ label, value, sub }: Props) {
  return (
    <div className="bg-white border border-slate-200 rounded-sm p-5">
      <p className="text-xs font-mono uppercase tracking-wider text-slate-500 mb-1.5">
        {label}
      </p>
      <p className="text-2xl font-semibold font-mono text-[#060b19]">
        {value}
      </p>
      {sub && <p className="text-xs text-slate-500 mt-1">{sub}</p>}
    </div>
  )
}
