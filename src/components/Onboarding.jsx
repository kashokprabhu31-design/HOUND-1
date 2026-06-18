import { useState } from 'react'

const SAMPLE_REX = {
  name: 'Rex',
  breed: 'Belgian Malinois',
  gender: 'Male',
  age: 5,
  weight: 72,
  role: 'Patrol/Apprehension',
}

const inputClass =
  'w-full bg-zinc-900 border border-zinc-700 text-zinc-100 rounded-md px-3 py-2 text-sm focus:outline-none focus:border-amber-500 transition-colors'

const labelClass = 'block text-xs font-semibold tracking-wide text-zinc-400 uppercase mb-1.5'

function Onboarding({ onContinue }) {
  const [form, setForm] = useState({
    name: '',
    breed: '',
    gender: '',
    age: '',
    weight: '',
    role: '',
  })

  function set(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  function fillRex() {
    setForm(SAMPLE_REX)
  }

  const isValid =
    form.name.trim() !== '' &&
    form.breed !== '' &&
    form.gender !== '' &&
    String(form.age) !== '' &&
    String(form.weight) !== '' &&
    form.role !== ''

  function handleContinue() {
    if (!isValid) return
    onContinue(form)
  }

  return (
    <div className="min-h-screen w-full bg-zinc-950 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg bg-zinc-900 border border-zinc-800 rounded-xl p-8 shadow-xl">

        {/* Header */}
        <div className="mb-6">
          <span className="text-xs font-semibold tracking-[0.2em] uppercase text-zinc-500">
            Hound
          </span>
          <h2 className="mt-3 text-2xl font-bold tracking-tight text-zinc-100">
            Tell us about your dog
          </h2>
          <p className="mt-1 text-sm text-zinc-400">
            This profile calibrates the health analysis to your dog's baselines.
          </p>
        </div>

        {/* Sample fill */}
        <button
          type="button"
          onClick={fillRex}
          className="w-full mb-6 py-2.5 border border-amber-500 text-amber-400 hover:bg-amber-500 hover:text-zinc-950 text-sm font-semibold rounded-md transition-colors duration-150 cursor-pointer"
        >
          Use Sample Dog: Rex
        </button>

        <div className="flex flex-col gap-5">

          {/* Dog Name */}
          <div>
            <label className={labelClass}>Dog Name</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => set('name', e.target.value)}
              placeholder="e.g. Rex"
              className={inputClass}
            />
          </div>

          {/* Breed */}
          <div>
            <label className={labelClass}>Breed</label>
            <select
              value={form.breed}
              onChange={(e) => set('breed', e.target.value)}
              className={inputClass}
            >
              <option value="">Select breed</option>
              <option>Belgian Malinois</option>
              <option>German Shepherd</option>
              <option>Dutch Shepherd</option>
              <option>Labrador Retriever</option>
              <option>Bloodhound</option>
              <option>Other</option>
            </select>
          </div>

          {/* Gender */}
          <div>
            <label className={labelClass}>Gender</label>
            <div className="flex gap-6 mt-1">
              {['Male', 'Female'].map((g) => (
                <label key={g} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="gender"
                    value={g}
                    checked={form.gender === g}
                    onChange={() => set('gender', g)}
                    className="accent-amber-500"
                  />
                  <span className="text-sm text-zinc-300">{g}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Age + Weight side by side */}
          <div className="flex gap-4">
            <div className="flex-1">
              <label className={labelClass}>Age (years)</label>
              <input
                type="number"
                min="0"
                max="20"
                value={form.age}
                onChange={(e) => set('age', e.target.value)}
                placeholder="5"
                className={inputClass}
              />
            </div>
            <div className="flex-1">
              <label className={labelClass}>Weight (lbs)</label>
              <input
                type="number"
                min="0"
                max="200"
                value={form.weight}
                onChange={(e) => set('weight', e.target.value)}
                placeholder="72"
                className={inputClass}
              />
            </div>
          </div>

          {/* Role */}
          <div>
            <label className={labelClass}>Role</label>
            <select
              value={form.role}
              onChange={(e) => set('role', e.target.value)}
              className={inputClass}
            >
              <option value="">Select role</option>
              <option>Patrol/Apprehension</option>
              <option>Detection</option>
              <option>Dual-Purpose</option>
              <option>Search &amp; Rescue</option>
              <option>Other</option>
            </select>
          </div>

        </div>

        {/* Continue */}
        <button
          type="button"
          onClick={handleContinue}
          disabled={!isValid}
          className={`mt-8 w-full py-3 bg-amber-500 text-zinc-950 font-semibold text-sm tracking-wide rounded-md transition-colors duration-150 ${
            isValid
              ? 'hover:bg-amber-400 cursor-pointer opacity-100'
              : 'cursor-not-allowed opacity-30'
          }`}
        >
          Continue to Dashboard
        </button>

      </div>
    </div>
  )
}

export default Onboarding
