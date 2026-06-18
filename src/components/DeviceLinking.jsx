import { useState } from 'react'

const SAMPLE_SERIAL = 'HND-RX01-K9472'

function Spinner() {
  return (
    <svg
      className="animate-spin h-4 w-4 text-zinc-950"
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <circle
        className="opacity-25"
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="4"
      />
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
      />
    </svg>
  )
}

function CollarIcon() {
  return (
    <div className="flex flex-col items-center gap-2 py-4">
      <svg
        width="220"
        height="64"
        viewBox="0 0 220 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        {/* Collar strap */}
        <rect x="0" y="20" width="220" height="24" rx="12" fill="#27272a" stroke="#3f3f46" strokeWidth="1.5" />
        {/* Buckle left */}
        <rect x="8" y="24" width="18" height="16" rx="3" fill="#3f3f46" stroke="#52525b" strokeWidth="1" />
        <line x1="17" y1="24" x2="17" y2="40" stroke="#71717a" strokeWidth="1.5" />
        {/* Buckle right */}
        <rect x="194" y="24" width="18" height="16" rx="3" fill="#3f3f46" stroke="#52525b" strokeWidth="1" />
        <line x1="203" y1="24" x2="203" y2="40" stroke="#71717a" strokeWidth="1.5" />
        {/* Serial plate hanging from collar */}
        <rect x="82" y="34" width="56" height="26" rx="4" fill="#1c1c1e" stroke="#52525b" strokeWidth="1.5" />
        {/* Plate attachment ring */}
        <rect x="107" y="30" width="6" height="8" rx="2" fill="#52525b" />
        {/* Serial text on plate */}
        <text x="110" y="51" textAnchor="middle" fontFamily="ui-monospace, monospace" fontSize="7" fill="#a1a1aa" letterSpacing="0.5">
          HND-RX01
        </text>
      </svg>
      <span className="text-xs text-zinc-600 tracking-widest font-mono">HOUND SMART COLLAR</span>
    </div>
  )
}

function DeviceLinking({ onLinkComplete, onBack }) {
  const [serial, setSerial] = useState('')
  const [linking, setLinking] = useState(false)

  const hasValue = serial.trim() !== ''

  function handleInput(e) {
    setSerial(e.target.value.toUpperCase())
  }

  function fillSample() {
    setSerial(SAMPLE_SERIAL)
  }

  function handleLink() {
    if (!hasValue || linking) return
    setLinking(true)
    setTimeout(() => {
      onLinkComplete()
    }, 2000)
  }

  return (
    <div className="min-h-screen w-full bg-zinc-950 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg bg-zinc-900 border border-zinc-800 rounded-xl p-8 shadow-xl">

        {/* Header */}
        <div className="mb-4">
          <span className="text-xs font-semibold tracking-[0.2em] uppercase text-zinc-500">
            Hound
          </span>
          <h2 className="mt-3 text-2xl font-bold tracking-tight text-zinc-100">
            Link your Hound collar
          </h2>
          <p className="mt-1 text-sm text-zinc-400">
            Enter the unique serial number on the back of your Hound device to begin tracking.
          </p>
        </div>

        {/* Collar visual */}
        <CollarIcon />

        {/* Serial input */}
        <div className="mt-2 flex flex-col gap-4">
          <div>
            <label className="block text-xs font-semibold tracking-wide text-zinc-400 uppercase mb-1.5">
              Device Serial Number
            </label>
            <input
              type="text"
              value={serial}
              onChange={handleInput}
              placeholder="HND-XXXX-XXXXX"
              disabled={linking}
              className="w-full bg-zinc-950 border border-zinc-700 text-zinc-100 rounded-md px-3 py-2 text-sm font-mono tracking-widest focus:outline-none focus:border-amber-500 transition-colors disabled:opacity-40"
            />
          </div>

          {/* Sample fill */}
          <button
            type="button"
            onClick={fillSample}
            disabled={linking}
            className="w-full py-2.5 border border-amber-500 text-amber-400 hover:bg-amber-500 hover:text-zinc-950 text-sm font-semibold rounded-md transition-colors duration-150 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Use Sample Device: {SAMPLE_SERIAL}
          </button>

          {/* Link button */}
          <button
            type="button"
            onClick={handleLink}
            disabled={!hasValue || linking}
            className={`w-full py-3 bg-amber-500 text-zinc-950 font-semibold text-sm tracking-wide rounded-md transition-colors duration-150 flex items-center justify-center gap-2 ${
              hasValue && !linking
                ? 'hover:bg-amber-400 cursor-pointer opacity-100'
                : 'cursor-not-allowed opacity-30'
            }`}
          >
            {linking && <Spinner />}
            {linking ? 'Linking...' : 'Link Device'}
          </button>
        </div>

        {/* Back link */}
        <div className="mt-6 text-center">
          <button
            type="button"
            onClick={onBack}
            disabled={linking}
            className="text-xs text-zinc-600 hover:text-zinc-400 transition-colors duration-150 cursor-pointer disabled:cursor-not-allowed"
          >
            Back
          </button>
        </div>

      </div>
    </div>
  )
}

export default DeviceLinking
