export function SectionTitle({ eyebrow, title, center }: { eyebrow: string; title: string; center?: boolean }) {
  return (
    <div className={center ? "text-center" : ""}>
      <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-gold">{eyebrow}</p>
      <h2 className="mt-1.5 font-serif text-3xl leading-tight text-bark sm:text-[2.6rem]">{title}</h2>
    </div>
  );
}
