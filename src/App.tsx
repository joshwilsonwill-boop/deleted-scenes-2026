import { useEffect, useMemo, useRef, useState } from 'react'
import NumberFlow from '@number-flow/react'
import { motion, AnimatePresence, useReducedMotion } from 'motion/react'
import BezierEasing from 'bezier-easing'
import LiquidGlass from 'liquid-glass-react'
import { DndContext, PointerSensor, KeyboardSensor, useSensor, useSensors, closestCenter, type DragEndEvent } from '@dnd-kit/core'
import { SortableContext, useSortable, verticalListSortingStrategy, arrayMove, sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Switch } from '@animate-ui/react/primitives/radix-ui/switch'
import data from '../data/clips.json'
import { ShinyButton } from './components/magicui/shiny-button'
import { BorderBeam } from './components/magicui/border-beam'
import SplitTextRaw from './components/reactbits/SplitText'
import AuroraRaw from './components/reactbits/Aurora'
// Vendored JSX components: prop types are inferred, cast at the boundary only.
const SplitText = SplitTextRaw as React.ComponentType<any>
const Aurora = AuroraRaw as React.ComponentType<any>
import { Button as AffectButton } from './components/affectui/button'
import { Badge as AffectBadge } from './components/affectui/badge'
import { Card as AffectCard } from './components/affectui/card'

// Bezier Easing (actual npm package): custom easing functions driving Motion transitions.
const slamEase = BezierEasing(0.22, 1.4, 0.36, 1)
const springEase = BezierEasing(0.34, 1.56, 0.64, 1)

type Clip = (typeof data.clips)[number] & { proofLinks?: { label: string; url: string }[]; consentNote?: string }
const clips = data.clips as Clip[]
const byId = (id: string) => clips.find(c => c.id === id)!
const pos = (c: Clip) => clips.length < 2 ? 0 : clips.indexOf(c) / (clips.length - 1) * 80

function SortableRow({ clip, kept, onToggle }: { clip: Clip; kept: boolean; onToggle: (id: string, v: boolean) => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: clip.id })
  return (
    <div ref={setNodeRef} className="row" style={{ transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.55 : 1, zIndex: isDragging ? 2 : undefined }}>
      <button className="grip" aria-label={`Drag to reorder ${clip.title}`} {...attributes} {...listeners}>::</button>
      <Switch.Root checked={kept} onCheckedChange={v => onToggle(clip.id, v)} aria-label={`Keep ${clip.title} in your cut`}
        className="relative h-[27px] w-[46px] shrink-0 cursor-pointer rounded-full border border-white/20 bg-white/15 transition-colors data-[state=checked]:bg-[#b5e61d] [&[data-state=checked]]:data-[red=true]:bg-[#ff453a]"
        data-red={!clip.highlight}>
        <Switch.Thumb className="block h-[21px] w-[21px] translate-x-[2px] rounded-full bg-white shadow data-[state=checked]:translate-x-[21px]" />
      </Switch.Root>
      <span><b>{clip.highlight ? '' : 'RED '}{clip.title}</b><br />
        <span className="small">{clip.date} · {clip.status}{clip.pendingConsent ? ' · pending consent' : ''}</span></span>
    </div>
  )
}

export default function App() {
  const reduced = useReducedMotion()
  const [restored, setRestored] = useState(false)
  const [selected, setSelected] = useState('prometheus')
  const [kept, setKept] = useState<Set<string>>(() => new Set(clips.filter(c => c.highlight).map(c => c.id)))
  const [order, setOrder] = useState<string[]>(clips.map(c => c.id))
  const [scrub, setScrub] = useState(pos(byId('prometheus')))
  const [playing, setPlaying] = useState(false)
  const [shareLabel, setShareLabel] = useState('Copy share link')
  const [posterBusy, setPosterBusy] = useState(false)
  const [geminiNote, setGeminiNote] = useState('Saved real Gemini output pending. No fake AI output is shown here. Run Recut live after deploy with a server key, then save the real output with model and date before publishing.')
  const [geminiOut, setGeminiOut] = useState('Example format only, not a Gemini answer:\n{"keep":["prometheus","tellbreak"],"cut":["credentials"],"reasons":{}}')
  const [recutBusy, setRecutBusy] = useState(false)
  const playRef = useRef<number | null>(null)
  const sensors = useSensors(useSensor(PointerSensor), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }))

  useEffect(() => {
    const h = new URLSearchParams(location.hash.slice(1))
    const r = h.get('restored') === '1'; setRestored(r)
    const cut = h.get('cut'), ord = h.get('order')
    if (cut) setKept(new Set(cut.split(',')))
    else if (r) setKept(new Set(clips.map(c => c.id)))
    if (ord) { const o = ord.split(',').filter(id => clips.some(c => c.id === id)); clips.forEach(c => { if (!o.includes(c.id)) o.push(c.id) }); setOrder(o) }
  }, [])

  const syncHash = (k: Set<string>, o: string[], r: boolean) => {
    history.replaceState(null, '', '#cut=' + [...k].join(',') + '&order=' + o.join(',') + (r ? '&restored=1' : ''))
  }
  const wins = clips.filter(c => kept.has(c.id) && c.highlight).length
  const misses = clips.filter(c => !kept.has(c.id) && !c.highlight).length
  const visible = useMemo(() => clips.filter(c => restored || c.highlight), [restored])
  const sel = byId(selected)

  const select = (id: string) => { setSelected(id); setScrub(pos(byId(id))) }
  const toggle = (id: string, v: boolean) => {
    const k = new Set(kept); v ? k.add(id) : k.delete(id); setKept(k); syncHash(k, order, restored)
  }
  const restore = () => {
    const r = !restored; setRestored(r)
    const k = r ? new Set(clips.map(c => c.id)) : kept; if (r) setKept(k)
    syncHash(k, order, r); if (r) select('ai4elections')
  }
  const onDragEnd = (e: DragEndEvent) => {
    const { active, over } = e; if (!over || active.id === over.id) return
    const o = arrayMove(order, order.indexOf(String(active.id)), order.indexOf(String(over.id)))
    setOrder(o); syncHash(kept, o, restored)
  }
  const play = () => {
    if (playing) { if (playRef.current) clearInterval(playRef.current); setPlaying(false); return }
    setPlaying(true); let i = 0
    const v = [...visible].sort((a, b) => a.date.localeCompare(b.date))
    playRef.current = window.setInterval(() => {
      if (i >= v.length) { if (playRef.current) clearInterval(playRef.current); setPlaying(false); return }
      select(v[i++].id)
    }, 1400)
  }
  const share = async () => {
    setShareLabel('Copying'); syncHash(kept, order, restored)
    try { await navigator.clipboard.writeText(location.href); setShareLabel('Copied ✓') }
    catch { setShareLabel('Copy failed, link is in the address bar') }
    setTimeout(() => setShareLabel('Copy share link'), 2200)
  }
  const poster = () => {
    setPosterBusy(true)
    const cv = document.createElement('canvas'); cv.width = 1200; cv.height = 1600
    const x = cv.getContext('2d')!
    x.fillStyle = '#0a0908'; x.fillRect(0, 0, 1200, 1600); x.fillStyle = '#f4f1e8'; x.font = '900 120px sans-serif'
    x.fillText('DELETED', 70, 180); x.fillStyle = '#ff453a'; x.fillText('SCENES', 70, 310)
    x.font = '36px sans-serif'; let y = 430
    order.map(byId).filter(c => kept.has(c.id)).forEach(c => {
      x.fillStyle = c.highlight ? '#b5e61d' : '#ff453a'; x.fillRect(70, y - 28, 18, 18)
      x.fillStyle = '#f4f1e8'; x.fillText(c.month + '  ' + c.title.slice(0, 42), 110, y); y += 58
    })
    x.font = '28px sans-serif'; x.fillText('Joshua Wilson · 2026 · ' + kept.size + ' clips kept', 70, 1520)
    const a = document.createElement('a'); a.download = 'deleted-scenes-poster.png'; a.href = cv.toDataURL(); a.click()
    setTimeout(() => setPosterBusy(false), 900)
  }
  const recut = async () => {
    setRecutBusy(true); setGeminiOut('Calling Gemini...')
    try {
      const r = await fetch('/api/recut', { method: 'POST' }); const j = await r.json()
      setGeminiOut(JSON.stringify(j, null, 2)); setGeminiNote(j.label || 'Live Gemini output')
    } catch { setGeminiOut('Live recut unavailable locally. Fallback labelled: no AI answer faked.') }
    setRecutBusy(false)
  }
  const exam: [string, string][] = [
    ['What actually shipped?', clips.filter(c => c.status === 'shipped').map(c => c.title).join('; ') || 'Nothing labelled shipped.'],
    ['What did not work?', clips.filter(c => !c.highlight).map(c => c.title).join('; ')],
    ['What has no public proof?', clips.filter(c => !c.proofUrl && !c.proofLinks).length + ' of ' + clips.length + ' clips print no public proof or private proof.'],
  ]

  return (
    <>
      {!reduced && <div className="aurora-bg" aria-hidden="true"><Aurora colorStops={['#b5e61d', '#ff453a', '#ffb340']} amplitude={0.7} blend={0.6} /></div>}
      <div className="wrap">
        <header style={{ paddingTop: 42 }}>
          <div className="tc">REC 2026 · JOSHUA WILSON · LAGOS</div>
          <h1 aria-label="Deleted Scenes">
            <div className="title-a"><SplitText text="DELETED" tag="span" textAlign="left" trigger="load" effect="fade" className="w-full" delay={45} duration={0.9} /></div>
            <div className="title-b"><SplitText text="SCENES" tag="span" textAlign="left" trigger="load" effect="fade" className="w-full" delay={45} duration={0.9} /></div>
          </h1>
          <p className="sub">Every year in review is an edit. Here is mine, with the cut footage put back. Highlight reel first. Press one button and the red clips slam in between the wins.</p>
        </header>
        <div className="bar">
          <ShinyButton onClick={restore} className="!rounded-full !border-red-400/50 !bg-[#ff453a] px-5 py-3 font-extrabold text-white">
            {restored ? 'Hide deleted scenes' : 'Restore deleted scenes'}
          </ShinyButton>
          <AffectButton variant="primary" onClick={play}>{playing ? 'Pause' : 'Play reel'}</AffectButton>
          <AffectButton variant="secondary" onClick={share}>{shareLabel}</AffectButton>
          <AffectButton variant="ghost" loading={posterBusy} onClick={poster}>Export poster frame</AffectButton>
          <div className="stats" aria-label="Your edit counters">
            <div className="stat"><b><NumberFlow value={kept.size} /></b><span>clips in your cut</span></div>
            <div className="stat"><b><NumberFlow value={wins} /></b><span>wins kept</span></div>
            <div className="stat"><b><NumberFlow value={misses} /></b><span>misses hidden</span></div>
          </div>
        </div>
        <p className="small" aria-live="polite" style={{ paddingBottom: 14 }}>Your edit keeps {wins} wins and hides {misses} misses</p>
        <main>
          <section className="panel monitor" aria-live="polite">
            <BorderBeam size={90} duration={9} colorFrom="#b5e61d" colorTo="#ff453a" />
            <div>
              <div className="tc">TC {sel.date}</div>
              <div className="status">{sel.status} · {sel.track}{sel.pendingConsent ? ' · pending consent' : ''} <AffectBadge tone={sel.highlight ? 'success' : 'danger'} dot>{sel.highlight ? 'highlight' : 'deleted scene'}</AffectBadge></div>
              <motion.h2 key={sel.id} initial={reduced ? false : { opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55, ease: springEase }}>{sel.title}</motion.h2>
              <p>{sel.claim}</p>
            </div>
            <div>
              <input type="range" min={0} max={100} value={scrub} aria-label="Scrub playhead"
                style={{ ['--fill' as string]: scrub + '%' }}
                onChange={e => {
                  const v = Number(e.target.value); setScrub(v)
                  const sorted = [...visible].sort((a, b) => pos(a) - pos(b))
                  const c = sorted[Math.min(sorted.length - 1, Math.floor(v / 100 * sorted.length))]
                  if (c) setSelected(c.id)
                }} />
              {(['shipped', 'hackathons', 'voice', 'deleted'] as const).map(t => (
                <div className="track" key={t}><b>{t}</b><div className="lane">
                  <motion.div className="playhead" animate={{ left: scrub + '%' }} transition={{ duration: 0.45, ease: springEase }} />
                  <AnimatePresence>
                    {visible.filter(c => c.track === t).map((c, i) => (
                      <motion.button key={c.id} layout
                        initial={reduced ? false : { opacity: 0, y: -26, scale: 0.82, rotate: -2 }}
                        animate={{ opacity: kept.has(c.id) ? 1 : 0.2, y: 0, scale: 1, rotate: 0 }}
                        exit={{ opacity: 0, y: -18, scale: 0.85 }}
                        transition={{ duration: 0.7, delay: c.highlight ? 0 : i * 0.07, ease: slamEase }}
                        className={`clip ${c.track} ${kept.has(c.id) ? '' : 'off'} ${selected === c.id ? 'sel' : ''}`}
                        style={{ left: pos(c) + '%', width: '19%' }} title={c.title} onClick={() => select(c.id)}>
                        {c.month} {c.title}
                      </motion.button>
                    ))}
                  </AnimatePresence>
                </div></div>
              ))}
              <p className="small">Tracks: shipped, hackathons, voice, deleted. Click a clip to inspect it. Toggle clips below to cut your own version, drag rows to reorder your cut.</p>
            </div>
          </section>
          <aside className="grid">
            <section className="panel">
                <div className="liquid-wrap" style={{ marginBottom: 6 }}>
                  <LiquidGlass cornerRadius={999} displacementScale={42} blurAmount={0.08} saturation={140} aberrationIntensity={1.4} elasticity={0} padding="10px 20px">
                    <span aria-hidden="true">&nbsp;</span>
                  </LiquidGlass><span className="liquid-label">INSPECTOR · PROOF GAP</span>
                </div>
                {([['Claim', sel.claim], ['Receipt', sel.receipt], ['Outcome', sel.outcome], ['Gap', sel.gap]] as const).map(([k, v]) => (
                  <div className="kv" key={k}><b>{k}</b><p>{v}
                    {k === 'Receipt' && sel.proofUrl && <><br /><a href={sel.proofUrl}>{sel.proofUrl}</a></>}
                    {k === 'Receipt' && sel.proofLinks?.map(l => <span key={l.url}><br /><a href={l.url}>{l.label}</a></span>)}
                  </p></div>
                ))}
              </section>
            <section className="panel"><h3>Cut my year</h3>
              <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
                <SortableContext items={order} strategy={verticalListSortingStrategy}>
                  {order.map(id => <SortableRow key={id} clip={byId(id)} kept={kept.has(id)} onToggle={toggle} />)}
                </SortableContext>
              </DndContext>
            </section>
            <AffectCard className="panel"><h3>Three cuts compared</h3>
              <div className="small">
                <p><b>His cut:</b> {clips.filter(c => c.highlight).length} highlight clips, deleted scenes hidden.</p>
                <p><b>Gemini cut:</b> pending real run, not faked.</p>
                <p><b>Your cut:</b> {kept.size} of {clips.length} clips kept, in your dragged order.</p>
              </div>
            </AffectCard>
            <section className="panel"><h3>Gemini, rival editor</h3>
              <p className="small">{geminiNote}</p><pre>{geminiOut}</pre>
              <ShinyButton onClick={recut} className="!rounded-full px-5 py-2.5 font-bold">
                {recutBusy ? <><span className="spin" />Calling Gemini</> : 'Recut live with Gemini'}
              </ShinyButton>
            </section>
            <section className="panel"><h3>Examiner</h3>
              {exam.map(([q, a]) => <div className="kv" key={q}><b>{q}</b><p className="small">{a}</p></div>)}
              <p className="small">Local examiner, answers computed from clips.json and labelled as local. Live Gemini examiner uses the same evidence IDs and must say unresolved when proof is missing.</p>
            </section>
            <section className="panel"><h3>Voice test, pending recording</h3>
              <p className="small">English, Pidgin and Igbo narration clips are not recorded yet. This panel stays empty until Joshua records them. No AI voice will be passed off as his. Gemini transcript beside his correction goes here after recording.</p>
            </section>
          </aside>
        </main>
      </div>
    </>
  )
}
