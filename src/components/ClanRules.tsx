interface Props {
  markdown: string
}

export function ClanRules({ markdown }: Props) {
  const blocks = markdown.split('\n')
  return (
    <section className="panel space-y-2 rounded-2xl p-5">
      {blocks.map((line, index) => {
        if (line.startsWith('# ')) return <h2 key={index} className="font-display text-2xl text-cyan-200">{line.slice(2)}</h2>
        if (line.startsWith('- ')) return <p key={index} className="pl-4 text-slate-200">• {line.slice(2)}</p>
        if (!line.trim()) return <div key={index} className="h-2" />
        return <p key={index}>{line}</p>
      })}
    </section>
  )
}
