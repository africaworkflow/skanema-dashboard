'use client'
import { useState } from 'react'
import { Bike, Plus, Pencil, Trash2, X, Loader2, AlertTriangle } from 'lucide-react'
import { updateZones } from '@/lib/api'
import { formatPhone } from '@/components/ui/YangoQrModal'

// Livreurs du marchand : nom et numéro WhatsApp. Depuis une commande, le marchand choisit l'un d'eux
// et WhatsApp s'ouvre directement sur sa conversation, avec la course prête à envoyer.
export function CouriersCard({ initial = [] }) {
  const [list,    setList]    = useState(initial)
  const [modal,   setModal]   = useState(false)
  const [editing, setEditing] = useState(null)
  const [form,    setForm]    = useState({ name: '', phone: '' })
  const [error,   setError]   = useState('')
  const [pageErr, setPageErr] = useState('')
  const [saving,  setSaving]  = useState(false)

  // Enregistre la liste entière ; en cas d'échec rien n'est changé à l'écran
  const save = async (next, onError) => {
    try { const res = await updateZones({ couriers: next }); setList(res.data.couriers || []); return true }
    catch (e) { onError(e.response?.data?.message || 'Impossible d\'enregistrer. Vérifiez votre connexion et réessayez.'); return false }
  }

  const openCreate = () => { setEditing(null); setForm({ name: '', phone: '' }); setError(''); setModal(true) }
  const openEdit = (c, i) => { setEditing(i); setForm({ name: c.name, phone: formatPhone(c.phone) }); setError(''); setModal(true) }
  const submit = async (e) => {
    e.preventDefault()
    if (!form.name.trim() || !form.phone.trim()) { setError('Le nom et le numéro sont obligatoires.'); return }
    setSaving(true); setError('')
    const entry = { name: form.name, phone: form.phone }
    const next = editing !== null ? list.map((c, i) => (i === editing ? entry : c)) : [...list, entry]
    if (await save(next, setError)) setModal(false)
    setSaving(false)
  }
  const remove = (i) => { setPageErr(''); save(list.filter((_, idx) => idx !== i), setPageErr) }

  return (
    <>
      <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-gray-50 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-gray-900">Vos livreurs</p>
            <p className="text-2xs text-gray-400 mt-0.5">Pour leur envoyer une course sur WhatsApp depuis une commande.</p>
          </div>
          {list.length > 0 && (
            <button onClick={openCreate} className="btn-ghost text-xs py-1.5 flex items-center gap-1.5 flex-shrink-0"><Plus size={13} /> Ajouter</button>
          )}
        </div>
        {pageErr && (
          <div className="flex items-center gap-2 bg-red-50 border-b border-red-100 px-5 py-2.5">
            <AlertTriangle size={13} className="text-red-500 flex-shrink-0" /><p className="text-xs text-red-600">{pageErr}</p>
          </div>
        )}
        {list.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center px-4">
            <Bike size={24} className="text-gray-200 mb-3" />
            <p className="text-sm text-gray-400">Aucun livreur enregistré.</p>
            <button onClick={openCreate} className="btn-primary flex items-center gap-1.5 mt-3"><Plus size={14} /> Ajouter un livreur</button>
          </div>
        ) : list.map((c, i) => (
          <div key={c.phone} className={`flex items-center gap-4 px-5 py-4 ${i < list.length - 1 ? 'border-b border-gray-50' : ''}`}>
            <div className="w-9 h-9 rounded-xl bg-gray-50 flex items-center justify-center flex-shrink-0"><Bike size={16} className="text-gray-400" /></div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate">{c.name}</p>
              <p className="text-xs text-gray-400 mt-0.5 tabular-nums">{formatPhone(c.phone)}</p>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              <button onClick={() => openEdit(c, i)} aria-label={`Modifier ${c.name}`} className="p-2 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-700 transition-colors"><Pencil size={14} /></button>
              <button onClick={() => remove(i)} aria-label={`Supprimer ${c.name}`} className="p-2 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-500 transition-colors"><Trash2 size={14} /></button>
            </div>
          </div>
        ))}
      </div>

      {modal && (
        <div className="fixed inset-0 bg-black/30 z-50 flex items-center justify-center p-4">
          <form onSubmit={submit} role="dialog" aria-modal="true" aria-labelledby="courier-title" className="bg-white rounded-2xl w-full max-w-sm p-6">
            <div className="flex items-center justify-between mb-5">
              <h2 id="courier-title" className="text-base font-semibold text-gray-900">{editing !== null ? 'Modifier le livreur' : 'Nouveau livreur'}</h2>
              <button type="button" onClick={() => setModal(false)} aria-label="Fermer" className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400"><X size={15} /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label htmlFor="courier-name" className="block text-xs font-medium text-gray-700 mb-1.5">Nom</label>
                <input id="courier-name" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="Modou" maxLength={40} autoFocus className="input" />
              </div>
              <div>
                <label htmlFor="courier-phone" className="block text-xs font-medium text-gray-700 mb-1.5">Numéro WhatsApp</label>
                <input id="courier-phone" type="tel" inputMode="tel" value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} placeholder="77 123 45 67" className="input" />
              </div>
              {error && (
                <div className="flex items-center gap-2 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
                  <AlertTriangle size={13} className="text-red-500 flex-shrink-0" />
                  <p className="text-xs text-red-600">{error}</p>
                </div>
              )}
              <div className="flex gap-3 pt-1">
                <button type="button" onClick={() => setModal(false)} className="btn-ghost flex-1">Annuler</button>
                <button type="submit" disabled={saving} className="btn-primary flex-1 flex items-center justify-center gap-2">
                  {saving && <Loader2 size={13} className="animate-spin" />}
                  {editing !== null ? 'Modifier' : 'Ajouter'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </>
  )
}
