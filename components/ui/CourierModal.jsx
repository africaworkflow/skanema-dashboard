'use client'
import { useEffect, useState, useCallback } from 'react'
import QRCode from 'qrcode'
import { X, Bike, Loader2, AlertTriangle, ExternalLink } from 'lucide-react'
import { courierLink } from '@/lib/api'
import { formatPhone } from '@/components/ui/YangoQrModal'

const isComputer = () => typeof window !== 'undefined' && !!window.matchMedia?.('(hover: hover) and (pointer: fine)').matches

// Confier une commande au livreur du marchand : on choisit le livreur (s'il y en a plusieurs), puis WhatsApp
// s'ouvre sur sa conversation avec la course prête à envoyer. Sans livreur enregistré, WhatsApp demande le contact.
// Sur téléphone, WhatsApp s'ouvre directement. Sur ordinateur : QR code à scanner, ou WhatsApp de l'ordinateur.
export function CourierModal({ order, couriers = [], onClose }) {
  const [picked,  setPicked]  = useState(couriers.length === 1 ? couriers[0] : null)
  const [wa,      setWa]      = useState('')     // lien WhatsApp prêt (conversation + message)
  const [svg,     setSvg]     = useState('')
  const [error,   setError]   = useState('')
  const needsChoice = couriers.length > 1 && !picked
  const computer = isComputer()

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const prepare = useCallback(async () => {
    setError(''); setWa(''); setSvg('')
    try {
      const res  = await courierLink(order._id)
      const link = `https://wa.me/${picked ? picked.phone : ''}?text=${encodeURIComponent(res.data.message)}`
      setWa(link)
      if (computer) QRCode.toString(link, { type: 'svg', margin: 1, errorCorrectionLevel: 'L' }).then(setSvg).catch(() => setSvg(''))
      else { window.location.href = link; setTimeout(onClose, 800) }
    } catch (e) { setError(e.response?.data?.message || 'Impossible de préparer la course. Vérifiez votre connexion et réessayez.') }
  }, [order._id, picked, computer, onClose])

  useEffect(() => { if (!needsChoice) prepare() }, [needsChoice, prepare])

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-labelledby="courier-send-title" className="bg-white rounded-2xl w-full max-w-sm p-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between mb-4">
          <div className="min-w-0">
            <h2 id="courier-send-title" className="text-base font-semibold text-gray-900">Envoyer au livreur</h2>
            <p className="text-xs text-gray-500 mt-0.5">{order.orderNumber}</p>
          </div>
          <button onClick={onClose} aria-label="Fermer" className="p-1.5 -mt-1 -mr-1 rounded-lg hover:bg-gray-100 text-gray-400"><X size={15} /></button>
        </div>

        {needsChoice ? (
          <ul className="space-y-2">
            {couriers.map((c) => (
              <li key={c.phone}>
                <button onClick={() => setPicked(c)} className="w-full flex items-center gap-3 px-3.5 py-3 rounded-xl border border-gray-200 hover:border-gray-900 hover:bg-gray-50 text-left transition-colors">
                  <span className="w-9 h-9 rounded-xl bg-gray-50 flex items-center justify-center flex-shrink-0"><Bike size={16} className="text-gray-500" /></span>
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-gray-900 truncate">{c.name}</span>
                    <span className="block text-xs text-gray-400 tabular-nums">{formatPhone(c.phone)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : error ? (
          <div className="space-y-3">
            <div className="flex items-center gap-2 bg-red-50 border border-red-100 rounded-lg px-3 py-2.5">
              <AlertTriangle size={13} className="text-red-500 flex-shrink-0" /><p className="text-xs text-red-600">{error}</p>
            </div>
            <button onClick={prepare} className="btn-primary w-full">Réessayer</button>
          </div>
        ) : !wa || !computer ? (
          <div className="flex justify-center py-10"><Loader2 size={22} className="animate-spin text-gray-300" aria-label="Préparation de la course" /></div>
        ) : (
          <>
            <div className="mx-auto w-56 h-56 rounded-xl border border-gray-100 p-2 flex items-center justify-center">
              {svg
                ? <div className="w-full h-full [&>svg]:w-full [&>svg]:h-full" role="img" aria-label="QR code de la course pour WhatsApp" dangerouslySetInnerHTML={{ __html: svg }} />
                : <div className="w-full h-full bg-gray-50 rounded-lg animate-pulse" />}
            </div>
            <p className="text-xs text-gray-500 text-center mt-3">
              {picked
                ? <>Scannez avec votre téléphone : WhatsApp s'ouvre sur la conversation de <b className="text-gray-900">{picked.name}</b>.</>
                : <>Scannez avec votre téléphone : WhatsApp s'ouvre, choisissez le livreur.</>}
            </p>
            <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-ghost w-full mt-4 flex items-center justify-center gap-2 text-xs">
              <ExternalLink size={13} /> Ouvrir WhatsApp sur cet ordinateur
            </a>
            {couriers.length > 1 && (
              <button onClick={() => { setPicked(null); setWa(''); setSvg('') }} className="w-full mt-2 text-xs text-gray-500 underline">Choisir un autre livreur</button>
            )}
          </>
        )}
      </div>
    </div>
  )
}
