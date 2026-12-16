import React, { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  Box,
  Camera,
  CheckCircle2,
  FileImage,
  Loader2,
  PackageCheck,
  Plus,
  ShieldCheck,
} from 'lucide-react'
import PageHeader from '../components/PageHeader'
import { CardSkeleton, EmptyState, ErrorState } from '../components/StateFeedback'
import { CargoContainerLogo, ShipClassLogo } from '../components/MaritimeIcons'
import { useCoastFlow } from '../store/CoastFlowContext'
import api from '../lib/api'
import Button from '../components/ui/Button'
import { motion } from 'framer-motion'
import { staggerContainer, staggerItem } from '../utils/motion'

const emptyForm = {
  type: '',
  description: '',
  quantity: 1,
  unit: 'units',
  weight: '',
  container_id: '',
  seal_number: '',
  high_value: false,
  container_type: 'standard',
}

export default function CargoPage() {
  const { vessels, openCargoLayout } = useCoastFlow()
  const [searchParams] = useSearchParams()
  const queryMmsi = searchParams.get('mmsi')

  const [selectedMmsi, setSelectedMmsi] = useState(queryMmsi || vessels[0]?.mmsi || '')
  const [cargo, setCargo] = useState([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [showForm, setShowForm] = useState(false)
  const [uploadingId, setUploadingId] = useState(null)

  useEffect(() => {
    if (queryMmsi) setSelectedMmsi(queryMmsi)
    else if (!selectedMmsi && vessels[0]?.mmsi) setSelectedMmsi(vessels[0].mmsi)
  }, [queryMmsi, vessels, selectedMmsi])

  const selectedVessel = vessels.find((vessel) => vessel.mmsi === selectedMmsi)

  const loadCargo = async () => {
    if (!selectedMmsi) return
    setLoading(true)
    setError(null)
    try {
      const payload = await api.getVesselCargo(selectedMmsi)
      setCargo(payload.cargo || [])
    } catch (loadError) {
      setError(loadError.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadCargo()
  }, [selectedMmsi])

  useEffect(() => {
    if (!selectedMmsi) return undefined
    const handleCargoUpdated = (event) => {
      const keys = event?.detail?.keys || []
      if (
        keys.length === 0 ||
        keys.includes(selectedMmsi) ||
        (selectedVessel?.id && keys.includes(selectedVessel.id))
      ) {
        api
          .getVesselCargo(selectedMmsi)
          .then((payload) => setCargo(payload.cargo || []))
          .catch(() => {})
      }
    }
    window.addEventListener('coastflow:cargo-updated', handleCargoUpdated)
    return () => window.removeEventListener('coastflow:cargo-updated', handleCargoUpdated)
  }, [selectedMmsi, selectedVessel?.id])

  const updateForm = (key, value) => setForm((current) => ({ ...current, [key]: value }))

  const addCargo = async (event) => {
    event.preventDefault()
    if (!selectedMmsi || !form.type.trim() || !form.weight) return
    setSaving(true)
    setError(null)
    try {
      const payload = await api.addVesselCargo(selectedMmsi, {
        ...form,
        vessel_id: selectedVessel?.id || selectedMmsi,
        type: form.type.trim(),
        description: form.description.trim() || null,
        quantity: Number(form.quantity),
        weight: Number(form.weight),
        container_id: form.container_id.trim() || null,
        seal_number: form.seal_number.trim() || null,
        container_type: form.container_type || 'standard',
      })
      setCargo((current) => [...current, payload])
      window.dispatchEvent(
        new CustomEvent('coastflow:cargo-updated', {
          detail: { keys: [selectedVessel?.id, selectedMmsi].filter(Boolean) },
        }),
      )
      setForm(emptyForm)
      setShowForm(false)
    } catch (saveError) {
      setError(saveError.message)
    } finally {
      setSaving(false)
    }
  }

  const uploadEvidence = async (cargoId, file) => {
    if (!file) return
    setUploadingId(cargoId)
    setError(null)
    try {
      const payload = await api.uploadCargoEvidence(cargoId, file)
      setCargo((current) =>
        current.map((item) =>
          item.id === cargoId ? { ...item, images: [...(item.images || []), payload] } : item,
        ),
      )
    } catch (uploadError) {
      setError(uploadError.message)
    } finally {
      setUploadingId(null)
    }
  }

  return (
    <motion.div
      variants={staggerContainer}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      <motion.div variants={staggerItem}>
        <PageHeader
          title="Cargo Manifest & 3D Bay"
          description="Inspect container manifests, verify strict 1-to-quantity slot placement, and upload pre-loading evidence."
          breadcrumbs={[{ label: 'Cargo' }]}
          icon={PackageCheck}
          actions={
            selectedVessel && (
              <Button
                variant="primary"
                size="md"
                onClick={() => openCargoLayout(selectedVessel)}
              >
                <Box className="h-4 w-4" />
                View Cargo Layout
              </Button>
            )
          }
        />
      </motion.div>

      <motion.div variants={staggerItem} className="maritime-card flex flex-wrap items-end justify-between gap-4 p-5">
        <label className="cmd-label block min-w-[16rem] flex-1">
          Selected Vessel
          <select
            value={selectedMmsi}
            onChange={(event) => setSelectedMmsi(event.target.value)}
            className="maritime-input mt-1.5 w-full py-2.5 text-sm font-normal"
          >
            <option value="">Select a tracked vessel</option>
            {vessels.map((vessel) => (
              <option key={vessel.mmsi} value={vessel.mmsi}>
                {vessel.name} · MMSI {vessel.mmsi}
              </option>
            ))}
          </select>
        </label>

        <Button
          type="button"
          variant="secondary"
          size="lg"
          disabled={!selectedMmsi}
          onClick={() => setShowForm((current) => !current)}
        >
          <Plus className="h-4 w-4 text-teal-600 dark:text-[#00e5c7]" /> Add Cargo Item
        </Button>
      </motion.div>

      {!selectedMmsi && (
        <motion.div variants={staggerItem}>
          <EmptyState
            icon={PackageCheck}
            title="No live vessels available"
            description="Wait for live AIS vessel reports or select a vessel to manage its manifest and 3D bay layout."
          />
        </motion.div>
      )}

      {selectedVessel && (
        <motion.div variants={staggerItem} className="maritime-card flex flex-wrap items-center gap-4 p-4">
          <div className="flex items-center gap-3">
            <ShipClassLogo vessel={selectedVessel} size={42} className="shrink-0" />
            <div>
              <div className="font-display text-sm font-bold text-slate-900 dark:text-[#eef2f7]">
                {selectedVessel.name}
              </div>
              <div className="font-telemetry text-xs text-slate-500 dark:text-[#7a8699]">
                MMSI {selectedVessel.mmsi} · Destination {selectedVessel.destination_port || 'Not reported'}
              </div>
            </div>
          </div>
          <div className="ml-auto flex flex-wrap items-center gap-3">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => openCargoLayout(selectedVessel)}
            >
              View 3D Cargo Layout
            </Button>
            <div className="font-telemetry telemetry-value flex items-center gap-1.5 text-xs font-medium">
              <ShieldCheck className="h-4 w-4 text-teal-600 dark:text-[#00e5c7]" /> Evidence ledger active
            </div>
          </div>
        </motion.div>
      )}

      {showForm && (
        <form onSubmit={addCargo} className="maritime-card p-5">
          <div className="font-display mb-4 text-sm font-bold text-slate-900 dark:text-[#eef2f7]">
            Add Cargo Manifest Record
          </div>
          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Item type *" value={form.type} onChange={(v) => updateForm('type', v)} placeholder="e.g. Groceries" />
            <Field label="Description" value={form.description} onChange={(v) => updateForm('description', v)} placeholder="Contents and handling notes" />
            <Field label="Quantity (slots) *" type="number" value={form.quantity} onChange={(v) => updateForm('quantity', v)} />
            <Field label="Unit" value={form.unit} onChange={(v) => updateForm('unit', v)} placeholder="unit" />
            <Field label="Weight (kg) *" type="number" value={form.weight} onChange={(v) => updateForm('weight', v)} />
            <label className="cmd-label block">
              Container class
              <select
                value={form.container_type}
                onChange={(e) => updateForm('container_type', e.target.value)}
                className="maritime-input mt-1.5 w-full py-2 font-normal"
              >
                <option value="standard">Standard</option>
                <option value="refrigerated">Refrigerated</option>
                <option value="hazardous">Hazardous</option>
              </select>
            </label>
            <Field label="Container / pallet ID" value={form.container_id} onChange={(v) => updateForm('container_id', v)} />
            <Field label="Seal number" value={form.seal_number} onChange={(v) => updateForm('seal_number', v)} />
            <label className="flex items-center gap-2 self-end pb-2 text-xs font-medium text-amber-600 dark:text-[#ffb020]">
              <input
                type="checkbox"
                checked={form.high_value}
                onChange={(e) => updateForm('high_value', e.target.checked)}
              />
              High-value / do not omit
            </label>
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <Button type="button" variant="secondary" size="md" onClick={() => setShowForm(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="md"
              loading={saving}
              disabled={!form.type || !form.weight}
            >
              Save Inventory Item
            </Button>
          </div>
        </form>
      )}

      {error && <ErrorState title="Cargo request error" message={error} onRetry={loadCargo} />}

      {loading ? (
        <CardSkeleton count={4} />
      ) : (
        <motion.div variants={staggerItem} className="grid gap-4 md:grid-cols-2">
          {cargo.map((item) => (
            <CargoCard
              key={item.id}
              item={item}
              uploading={uploadingId === item.id}
              onUpload={(file) => uploadEvidence(item.id, file)}
            />
          ))}
          {selectedMmsi && cargo.length === 0 && (
            <div className="col-span-full">
              <EmptyState
                icon={FileImage}
                title="No cargo items recorded for this vessel"
                description="Add manifest items above before loading containers into the vessel's bay grid."
              />
            </div>
          )}
        </motion.div>
      )}
    </motion.div>
  )
}

function Field({ label, value, onChange, type = 'text', placeholder }) {
  return (
    <label className="cmd-label block">
      {label}
      <input
        type={type}
        min={type === 'number' ? '1' : undefined}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="maritime-input mt-1.5 w-full py-2 font-normal"
      />
    </label>
  )
}

function CargoCard({ item, uploading, onUpload }) {
  const fileInputRef = useRef(null)
  const slotLabels = (item.assigned_slots || []).map((slot) => `B${slot.bay}-R${slot.row}-T${slot.tier}`)

  return (
    <article
      className={`maritime-card p-5 ${
        item.high_value ? 'border-amber-500/45 dark:border-[#ffb020]/35' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <CargoContainerLogo
            containerType={item.container_type}
            highValue={item.high_value}
            size={42}
            className="shrink-0"
          />
          <div className="min-w-0">
            <div className="font-display flex flex-wrap items-center gap-2 text-sm font-bold text-slate-900 dark:text-[#eef2f7]">
              {item.type}
              <span className="font-telemetry rounded border border-slate-200 bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-600 dark:border-white/[0.08] dark:bg-[#1a212b] dark:text-[#a8b3c4]">
                {item.container_type || 'standard'}
              </span>
              {item.high_value && (
                <span className="font-telemetry rounded border border-amber-500/30 bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:border-[#ffb020]/35 dark:bg-[#ffb020]/10 dark:text-[#ffb020]">
                  HIGH VALUE
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-[#7a8699]">
              {item.description || 'No description provided'}
            </p>
          </div>
        </div>
        <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-600 dark:text-[#00e5c7]" />
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
        <Info label="Quantity" value={`${item.quantity} ${item.unit}`} />
        <Info label="Weight" value={`${item.weight} kg`} />
        <Info label="Container / pallet" value={item.container_id || 'Not recorded'} />
        <Info label="Seal" value={item.seal_number || 'Not recorded'} />
      </div>

      {slotLabels.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[10px]">
          <span className="cmd-label mr-1">
            Assigned slots:
          </span>
          {slotLabels.map((label) => (
            <span
              key={label}
              className="font-telemetry telemetry-value rounded border border-teal-500/30 bg-teal-500/10 px-1.5 py-0.5 font-semibold dark:border-[#00e5c7]/25 dark:bg-[#00e5c7]/[0.07]"
            >
              {label}
            </span>
          ))}
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {item.images?.map((image) => (
          <a
            key={image.id}
            href={image.url}
            target="_blank"
            rel="noreferrer"
            className="group relative h-16 w-16 overflow-hidden rounded-lg border border-slate-300 bg-[#07090d] dark:border-white/[0.1]"
          >
            <img
              src={image.url}
              alt={image.filename}
              className="h-full w-full object-cover transition group-hover:scale-105"
            />
          </a>
        ))}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => {
            onUpload(e.target.files?.[0])
            e.target.value = ''
          }}
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          aria-label="Upload cargo evidence"
          className="inline-flex items-center gap-1.5 rounded-xl border border-dashed border-slate-300 px-3 py-2 text-[11px] font-medium text-slate-600 transition hover:border-teal-500 hover:text-teal-600 dark:border-white/[0.15] dark:text-[#7a8699] dark:hover:border-[#00e5c7]/50 dark:hover:text-[#00e5c7]"
        >
          {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Camera className="h-3.5 w-3.5" />}
          {uploading ? 'Uploading...' : 'Add photo'}
        </button>
      </div>
    </article>
  )
}

function Info({ label, value }) {
  return (
    <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-2.5 dark:border-white/[0.07] dark:bg-[#07090d]">
      <div className="cmd-label">{label}</div>
      <div className="font-telemetry mt-1 truncate font-medium text-slate-800 dark:text-[#eef2f7]">
        {value}
      </div>
    </div>
  )
}
