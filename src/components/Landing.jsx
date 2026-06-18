function Landing({ onTryDemo }) {
  return (
    <div className="min-h-screen w-full bg-zinc-950 flex items-center justify-center">
      <div className="flex flex-col items-center gap-8">

        <span className="text-xs font-semibold tracking-[0.2em] uppercase text-zinc-500">
          K-9 Health Platform
        </span>

        <h1 className="text-8xl font-bold tracking-[-0.04em] text-zinc-100 leading-none">
          Hound
        </h1>

        <p className="text-lg text-zinc-400 tracking-wide">
          Health intelligence for working dogs
        </p>

        <button
          type="button"
          onClick={onTryDemo}
          className="mt-2 px-8 py-3 bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm tracking-wide rounded-md transition-colors duration-150 cursor-pointer"
        >
          Try the Demo
        </button>

      </div>
    </div>
  )
}

export default Landing
