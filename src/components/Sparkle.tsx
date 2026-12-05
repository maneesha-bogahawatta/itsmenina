/* Cheerful sparkle used for empty states and decorations (the dandelion is only the logo). */
export function Sparkle({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <path d="M22 4c1.2 8.6 4.4 11.8 13 13-8.6 1.2-11.8 4.4-13 13-1.2-8.6-4.4-11.8-13-13 8.6-1.2 11.8-4.4 13-13z" fill="currentColor" />
      <path d="M38 28c.6 4.3 2.2 5.9 6.5 6.5-4.3.6-5.9 2.2-6.5 6.5-.6-4.3-2.2-5.9-6.5-6.5 4.3-.6 5.9-2.2 6.5-6.5z" fill="currentColor" opacity=".55" />
      <circle cx="9" cy="38" r="2.6" fill="currentColor" opacity=".35" />
    </svg>
  );
}
