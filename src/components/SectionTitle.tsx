export function SectionTitle({ eyebrow, title, center }: { eyebrow?: string; title: string; center?: boolean }) {
  return (
    <div className={center ? "text-center" : ""}>
      {eyebrow && <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#b0803a]">{eyebrow}</p>}
      <h2 className="font-serif text-[1.65rem] leading-tight text-bark sm:text-[2rem]">{title}</h2>
      <span className={`mt-3 block h-1 w-12 rounded-full bg-honey ${center ? "mx-auto" : ""}`} aria-hidden="true" />
    </div>
  );
}
