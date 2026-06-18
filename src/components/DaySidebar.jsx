// Sidebar for selecting between available dog days.
// Readiness dot colors are hardcoded for now and can be wired dynamically later.

const DAYS = [
  { key: 'saturday',  label: 'Saturday',  date: 'Apr 25', dotClass: 'bg-green-400' },
  { key: 'monday',    label: 'Monday',    date: 'Apr 27', dotClass: 'bg-emerald-400' },
  { key: 'tuesday',   label: 'Tuesday',   date: 'Apr 28', dotClass: 'bg-amber-400' },
  { key: 'wednesday', label: 'Wednesday', date: 'Apr 29', dotClass: 'bg-amber-400' },
]

function DaySidebar({ selectedDay, onSelectDay }) {
  return (
    <aside className="w-48 shrink-0 bg-zinc-900 border-r border-zinc-800 flex flex-col py-4 gap-1">
      {DAYS.map((day) => {
        const isActive = day.key === selectedDay
        return (
          <button
            key={day.key}
            onClick={() => onSelectDay(day.key)}
            className={[
              'flex items-center gap-3 px-4 py-3 text-left transition-colors',
              isActive
                ? 'bg-zinc-800 border-l-2 border-amber-400'
                : 'border-l-2 border-transparent hover:bg-zinc-800/60',
            ].join(' ')}
          >
            <div className={`w-2 h-2 rounded-full shrink-0 ${day.dotClass}`} />
            <div className="flex flex-col">
              <span className="text-sm font-bold text-zinc-200 leading-tight">{day.label}</span>
              <span className="text-xs text-zinc-500 leading-tight">{day.date}</span>
            </div>
          </button>
        )
      })}
    </aside>
  )
}

export default DaySidebar
