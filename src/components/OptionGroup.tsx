"use client";

export function OptionGroup({ label, options, value, onChange, extra }: { label: string; options: string[]; value: string; onChange: (v: string) => void; extra?: React.ReactNode }) {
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
            className={`min-w-12 rounded-full px-4 py-2 text-sm transition active:scale-95 ${value === o ? "bg-moss text-cream shadow" : "bg-white text-moss ring-1 ring-linen hover:ring-gold"}`}
          >
            {o}
          </button>
        ))}
      </div>
    </div>
  );
}
