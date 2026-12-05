"use client";

export function OptionGroup({ label, options, value, onChange, extra, thumbs }: { label: string; options: string[]; value: string; onChange: (v: string) => void; extra?: React.ReactNode; thumbs?: Record<string, string | undefined> }) {
  return (
    <div className="mt-6">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-moss">
          {label}
          {value && <span className="font-normal text-moss/60">: {value}</span>}
        </p>
        {extra}
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map((o) => (
          <button
            key={o}
            type="button"
            onClick={() => onChange(o)}
            aria-pressed={value === o}
            className={`flex min-w-12 items-center gap-2 rounded-full ${thumbs?.[o] ? "py-1 pl-1 pr-4" : "px-4 py-2"} text-sm transition active:scale-95 ${value === o ? "bg-gold text-cream shadow" : "bg-white text-moss ring-1 ring-linen hover:ring-gold"}`}
          >
            {thumbs?.[o] && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={thumbs[o]} alt="" className="h-8 w-8 rounded-full object-cover" />
            )}
            {o}
          </button>
        ))}
      </div>
    </div>
  );
}
