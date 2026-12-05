export function SectionTitle({ eyebrow, title, center }: { eyebrow?: string; title: string; center?: boolean }) {
  return (
    <div className={center ? "text-center" : ""}>
      {eyebrow && <p className="mb-1 text-xs font-semibold uppercase tracking-[0.18em] text-moss/50">{eyebrow}</p>}
      <h2 className={`flex items-center gap-3 font-serif text-2xl font-extrabold uppercase tracking-tight text-bark sm:text-[1.9rem] ${center ? "justify-center" : ""}`}>
        <span className="h-8 w-1.5 shrink-0 rounded-full bg-honey" aria-hidden="true" />
        {title}
      </h2>
    </div>
  );
}
