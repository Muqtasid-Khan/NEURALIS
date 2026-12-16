import { SECTIONS } from '../data/sections'
export default function Planned({ path }: { path: string }) {
  const s = SECTIONS.find(x => x.path === path)!
  return (
    <section className="max-w-3xl mx-auto px-6 py-16">
      <h1 className="font-display text-4xl mb-3">{s.title}</h1>
      <p className="mb-6" style={{color:'var(--muted)'}}>{s.summary}</p>
      <p className="border rounded p-4" style={{borderColor:'var(--line)',background:'var(--panel)'}}>
        This section is not built yet. It is scheduled for Phase {s.phase}; see the Readiness page for live status.
      </p>
    </section>
  )
}
