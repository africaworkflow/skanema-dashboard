'use client'
import { useEffect, useRef, useState, useCallback } from 'react'
import { useParams } from 'next/navigation'
import { Phone, Navigation, ChevronsRight, Check, CheckCircle2, MessageCircle, Loader2 } from 'lucide-react'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'https://api.skanema.com'
const DISPLAY = { fontFamily: 'Montserrat, Inter, sans-serif' }
const money = (n) => Number(n || 0).toLocaleString('fr-FR').replace(/[  ]/g, ' ')
const hour  = (d) => (d ? new Date(d).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : '')

// Course confiée au livreur du marchand : le client, l'itinéraire, le contenu du sac, le montant à encaisser,
// puis un geste (glisser) pour confirmer la livraison. Aucun compte : tout tient dans le lien.
export default function CoursePage() {
  const { token } = useParams()
  const [course,  setCourse]  = useState(null)
  const [invalid, setInvalid] = useState('')     // lien inconnu ou expiré
  const [error,   setError]   = useState('')
  const [busy,    setBusy]    = useState(false)
  const [calling, setCalling] = useState(false)

  const call = useCallback(async (path, method = 'GET') => {
    const res  = await fetch(`${API_URL}/api/public/course/${encodeURIComponent(token)}${path}`, { method, cache: 'no-store' })
    const data = await res.json().catch(() => ({}))
    if (!res.ok || !data.success) { const e = new Error(data.message || 'Connexion impossible. Réessayez.'); e.status = res.status; throw e }
    return data.course
  }, [token])

  const load = useCallback(() => call('').then((c) => { setCourse(c); setInvalid('') }).catch((e) => {
    if (e.status === 404) setInvalid(e.message); else setError(e.message)
  }), [call])
  useEffect(() => { load() }, [load])

  const act = async (path) => {
    setBusy(true); setError('')
    try { setCourse(await call(path, 'POST')); return true }
    catch (e) { setError(e.message); if (e.status === 404) setInvalid(e.message); else load(); return false }
    finally { setBusy(false) }
  }

  if (invalid) return (
    <Screen tone="dark">
      <p className="text-2xl font-extrabold" style={DISPLAY}>Ce lien n'est plus valable</p>
      <p className="text-[15px] text-slate-300">Demandez un nouveau lien au restaurant.</p>
    </Screen>
  )
  if (!course) return (
    <Screen tone="dark">
      {error ? <><p className="text-[15px] text-slate-200">{error}</p><button onClick={load} className="mt-2 min-h-[48px] px-6 rounded-2xl bg-white text-slate-900 text-[15px] font-semibold">Réessayer</button></>
             : <Loader2 className="animate-spin text-white" size={28} aria-label="Chargement" />}
    </Screen>
  )

  if (course.state === 'cancelled') return (
    <Screen tone="dark">
      <p className="text-2xl font-extrabold" style={DISPLAY}>Course annulée</p>
      <p className="text-[15px] text-slate-300">{course.restaurant} a annulé la commande {course.number}.</p>
    </Screen>
  )

  if (course.state === 'delivered') return (
    <div className="flex flex-col bg-green-700 text-white" style={{ minHeight: '100dvh' }}>
      <div className="flex-1 flex flex-col items-center justify-center gap-3.5 p-6 text-center">
        <div aria-hidden="true" className="w-24 h-24 rounded-full bg-white text-green-700 flex items-center justify-center"><Check size={48} strokeWidth={2.6} /></div>
        <p className="text-[28px] font-extrabold" style={DISPLAY}>Course livrée</p>
        <p className="text-base">{hour(course.deliveredAt)} · {course.cash ? `${money(course.amount)} FCFA encaissés` : `déjà payée par ${course.paidWith}`}</p>
        <p className="text-sm text-green-100">{course.number} · {course.customer}</p>
        {error && <p role="alert" className="text-sm bg-white/15 rounded-xl px-4 py-2">{error}</p>}
      </div>
      {course.canUndo && (
        <div className="px-4 text-center" style={{ paddingBottom: 'max(24px, env(safe-area-inset-bottom))' }}>
          <button onClick={() => act('/undo')} disabled={busy} className="min-h-[44px] px-4 text-sm font-medium underline disabled:opacity-60">Annuler, la course n'est pas livrée</button>
        </div>
      )}
    </div>
  )

  // ── Course à livrer ──
  const maps = `https://www.google.com/maps/dir/?api=1&destination=${course.latitude},${course.longitude}&dir_action=navigate`
  return (
    <div className="relative flex flex-col bg-slate-900 text-slate-900 mx-auto" style={{ minHeight: '100dvh', maxWidth: 480 }}>
      <header className="px-[22px] pt-[22px] pb-11 text-white flex flex-col gap-[22px]">
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm font-medium text-slate-300 truncate">{course.restaurant}</span>
          <span className="text-xs font-semibold tracking-wide px-3 py-1.5 rounded-full bg-slate-800 text-slate-200 flex-shrink-0">{course.number}</span>
        </div>
        {course.cash ? (
          <div>
            <p className="text-[13px] font-semibold tracking-wider text-amber-400">À ENCAISSER EN ESPÈCES</p>
            <p className="mt-1.5 text-[46px] font-extrabold leading-none" style={{ ...DISPLAY, letterSpacing: '-1px' }}>{money(course.amount)} <span className="text-xl font-bold text-slate-300" style={{ letterSpacing: 0 }}>FCFA</span></p>
          </div>
        ) : (
          <div>
            <p className="text-[13px] font-semibold tracking-wider text-green-400">RIEN À ENCAISSER</p>
            <p className="mt-1.5 flex items-center gap-3"><span className="text-[40px] font-extrabold leading-none" style={{ ...DISPLAY, letterSpacing: '-0.8px' }}>Déjà payé</span><CheckCircle2 size={34} className="text-green-400" aria-hidden="true" /></p>
            <p className="mt-2 text-sm text-slate-300">{money(course.amount)} FCFA par {course.paidWith}</p>
          </div>
        )}
      </header>

      <main className="flex-1 -mt-6 bg-white rounded-t-[28px] px-5 pt-6 pb-4 flex flex-col gap-5">
        <section aria-label="Trajet" className="flex gap-3.5">
          <div aria-hidden="true" className="flex flex-col items-center pt-[5px]">
            <span className="w-3 h-3 rounded-full border-[3px] border-slate-400" />
            <span className="flex-1 w-0.5 my-1" style={{ background: 'repeating-linear-gradient(#cbd5e1 0 4px, transparent 4px 8px)' }} />
            <span className="w-3.5 h-3.5 rounded-full bg-slate-900" />
          </div>
          <div className="flex-1 min-w-0 flex flex-col gap-[18px]">
            <div>
              <p className="text-xs font-semibold tracking-wide text-slate-500">DÉPART</p>
              <p className="mt-0.5 text-[15px] font-medium text-slate-700">{course.restaurant}</p>
            </div>
            <div>
              <p className="text-xs font-semibold tracking-wide text-slate-500">LIVRER À</p>
              <p className="mt-0.5 text-xl font-bold tabular-nums break-words" style={DISPLAY}>{course.name || course.phoneText}</p>
              {course.zone && <p className="mt-0.5 text-[15px] text-slate-700">{course.zone}</p>}
              {course.name && <p className="mt-0.5 text-[15px] text-slate-600 tabular-nums">{course.phoneText}</p>}
            </div>
          </div>
        </section>

        <div className="grid grid-cols-2 gap-2.5">
          <button type="button" onClick={() => setCalling(true)} className="flex items-center justify-center gap-2 min-h-[52px] rounded-2xl bg-slate-100 text-slate-900 text-[15px] font-semibold active:scale-[0.98] transition-transform"><Phone size={18} aria-hidden="true" /> Appeler</button>
          <a href={maps} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 min-h-[52px] rounded-2xl bg-slate-900 text-white text-[15px] font-semibold active:scale-[0.98] transition-transform"><Navigation size={18} aria-hidden="true" /> Itinéraire</a>
        </div>

        <section aria-label="Commande" className="border-t border-slate-200 pt-[18px]">
          <p className="text-xs font-semibold tracking-wide text-slate-500">DANS LE SAC · {course.items.reduce((n, i) => n + (i.quantity || 0), 0)} {course.items.reduce((n, i) => n + (i.quantity || 0), 0) > 1 ? 'ARTICLES' : 'ARTICLE'}</p>
          <ul className="mt-3 flex flex-col gap-2.5 text-[15px]">
            {course.items.map((it, i) => (
              <li key={i} className="flex items-center gap-3">
                <span className="flex-shrink-0 w-[30px] h-[30px] rounded-[10px] bg-slate-100 flex items-center justify-center text-sm font-bold">{it.quantity}</span>
                <span className="min-w-0">{it.name}{it.options && <span className="text-slate-500"> · {it.options}</span>}</span>
              </li>
            ))}
          </ul>
        </section>
      </main>

      <footer className="sticky bottom-0 bg-white px-4 pt-2.5" style={{ paddingBottom: 'max(20px, env(safe-area-inset-bottom))' }}>
        {error && <p role="alert" className="mb-2 px-4 py-2.5 rounded-xl bg-red-50 text-sm text-red-700">{error}</p>}
        <SlideToConfirm label={course.cash ? 'Glisser : livrée et encaissée' : 'Glisser : course livrée'} busy={busy} onConfirm={() => act('/delivered')} />
      </footer>

      {calling && (
        <div className="fixed inset-0 z-50 flex flex-col justify-end">
          <button type="button" aria-label="Fermer" onClick={() => setCalling(false)} className="absolute inset-0 bg-slate-900/60" />
          <div role="dialog" aria-modal="true" aria-label="Appeler le client" className="relative bg-white rounded-t-[28px] px-4 pt-[22px] flex flex-col gap-2.5 mx-auto w-full" style={{ maxWidth: 480, paddingBottom: 'max(22px, env(safe-area-inset-bottom))' }}>
            <div className="px-1.5 pb-1.5">
              <p className="text-lg font-bold" style={DISPLAY}>{course.name ? `Appeler ${course.name}` : 'Appeler le client'}</p>
              <p className="mt-0.5 text-sm text-slate-600 tabular-nums">{course.phoneText}</p>
            </div>
            <a href={`tel:+${course.phone}`} onClick={() => setCalling(false)} className="flex items-center gap-3.5 min-h-[60px] px-[18px] rounded-2xl bg-slate-900 text-white text-base font-semibold"><Phone size={20} aria-hidden="true" /> Appel normal</a>
            <a href={`https://wa.me/${course.phone}`} target="_blank" rel="noopener noreferrer" onClick={() => setCalling(false)} className="flex items-center gap-3.5 min-h-[60px] px-[18px] rounded-2xl bg-green-700 text-white text-base font-semibold"><MessageCircle size={20} aria-hidden="true" /> Appel WhatsApp</a>
            <button type="button" onClick={() => setCalling(false)} className="min-h-[48px] rounded-2xl text-slate-600 text-[15px] font-semibold">Annuler</button>
          </div>
        </div>
      )}
    </div>
  )
}

function Screen({ children }) {
  return <div className="flex flex-col items-center justify-center gap-3 p-8 text-center bg-slate-900 text-white" style={{ minHeight: '100dvh' }}>{children}</div>
}

// Bouton à glisser : il faut pousser le curseur jusqu'au bout pour confirmer ; lâché avant, il revient.
function SlideToConfirm({ label, busy, onConfirm }) {
  const track = useRef(null)
  const start = useRef(0)
  const [x,    setX]    = useState(0)
  const [drag, setDrag] = useState(false)
  const [held, setHeld] = useState(false)   // curseur gardé au bout pendant l'envoi
  const max = () => Math.max(0, (track.current?.clientWidth || 0) - 64)

  const confirm = async () => {
    setDrag(false); setHeld(true); setX(max())
    const ok = await onConfirm()
    if (!ok) { setHeld(false); setX(0) }
  }
  const down = (e) => { if (busy || held) return; e.currentTarget.setPointerCapture?.(e.pointerId); start.current = e.clientX; setDrag(true) }
  const move = (e) => { if (drag) setX(Math.min(max(), Math.max(0, e.clientX - start.current))) }
  const up   = () => { if (!drag) return; if (x >= max() * 0.9) confirm(); else { setDrag(false); setX(0) } }
  const key  = (e) => { if ((e.key === 'Enter' || e.key === ' ') && !busy && !held) { e.preventDefault(); confirm() } }
  const ease = drag ? 'none' : 'transform .25s ease, width .25s ease'

  return (
    <div ref={track} className="relative h-16 rounded-full bg-slate-900 overflow-hidden select-none">
      <div aria-hidden="true" className="absolute left-0 top-0 h-16 rounded-full bg-green-700" style={{ width: x + 64, transition: ease }} />
      <div aria-hidden="true" className="absolute inset-0 flex items-center justify-center pl-[52px] text-white text-[15px] font-semibold" style={{ opacity: Math.max(0, 1 - x / 150) }}>{label}</div>
      <button type="button" aria-label={`${label.replace('Glisser : ', 'Glisser pour confirmer : ')}`} disabled={busy && !held}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={key}
        className="absolute left-1 top-1 w-14 h-14 rounded-full bg-white text-slate-900 flex items-center justify-center cursor-grab active:cursor-grabbing"
        style={{ transform: `translateX(${x}px)`, transition: ease, touchAction: 'none' }}>
        {held ? <Loader2 size={22} className="animate-spin" aria-hidden="true" /> : <ChevronsRight size={24} strokeWidth={2.4} aria-hidden="true" />}
      </button>
    </div>
  )
}
