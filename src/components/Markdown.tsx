/* Tiny, safe markdown: ## headings, paragraphs, - lists, | tables |, **bold**, ![alt](https://image). No raw HTML. */
function inline(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((p, i) => (p.startsWith("**") && p.endsWith("**") ? <strong key={i}>{p.slice(2, -2)}</strong> : p));
}

export function Markdown({ text }: { text: string }) {
  const blocks = text.replace(/\r/g, "").split(/\n{2,}/);
  return (
    <div className="space-y-4 leading-relaxed text-moss/85">
      {blocks.map((b, i) => {
        const lines = b.split("\n");
        const out: React.ReactNode[] = [];
        let rest = lines;
        while (rest.length && /^#{1,3} /.test(rest[0])) {
          const h = rest[0].replace(/^#{1,3} /, "");
          out.push(<h2 key={`h${out.length}`} className="pt-2 font-serif text-2xl text-bark">{inline(h)}</h2>);
          rest = rest.slice(1);
        }
        if (!rest.length) return <div key={i}>{out}</div>;
        const img = rest.length === 1 ? rest[0].trim().match(/^!\[([^\]]*)\]\((https:\/\/[^)\s]+)\)$/) : null;
        if (img) {
          out.push(
            <a key="img" href={img[2]} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-2xl bg-white ring-1 ring-linen" title="Open full size">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img[2]} alt={img[1] || "Size chart"} className="h-auto w-full" loading="lazy" />
            </a>,
          );
        } else if (rest.every((l) => l.trim().startsWith("|"))) {
          const rows = rest.filter((l) => !/^\|\s*-/.test(l.trim())).map((l) => l.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim()));
          out.push(
            <div key="t" className="overflow-x-auto rounded-2xl ring-1 ring-linen">
              <table className="w-full text-sm">
                <thead className="bg-paper text-left text-bark">
                  <tr>{rows[0].map((c, k) => <th key={k} className="px-4 py-2 font-semibold">{c}</th>)}</tr>
                </thead>
                <tbody>
                  {rows.slice(1).map((r, k) => (
                    <tr key={k} className="border-t border-linen bg-white">{r.map((c, j) => <td key={j} className="px-4 py-2">{inline(c)}</td>)}</tr>
                  ))}
                </tbody>
              </table>
            </div>,
          );
        } else if (rest.every((l) => /^\s*[-*] /.test(l))) {
          out.push(<ul key="l" className="list-disc space-y-1 pl-5">{rest.map((l, k) => <li key={k}>{inline(l.replace(/^\s*[-*] /, ""))}</li>)}</ul>);
        } else {
          out.push(<p key="p" className="whitespace-pre-line">{inline(rest.join("\n"))}</p>);
        }
        return <div key={i} className="space-y-3">{out}</div>;
      })}
    </div>
  );
}
