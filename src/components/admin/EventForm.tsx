'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { addEvent, updateEvent } from '@/lib/admin-api'
import { Event } from '@/data/types'
import { ImageUpload } from '@/components/admin/ImageUpload'

interface EventFormProps {
    mode: 'create' | 'edit'
    initialData?: Partial<Event>
    eventId?: string
}

function slugify(text: string): string {
    return text
        .toLowerCase()
        .replace(/[äÄ]/g, 'ae').replace(/[öÖ]/g, 'oe').replace(/[üÜ]/g, 'ue').replace(/ß/g, 'ss')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
}

export function EventForm({ mode, initialData, eventId }: EventFormProps) {
    const [saving, setSaving] = useState(false)
    const [imagePath, setImagePath] = useState(initialData?.image || '')
    const [vatMode, setVatMode] = useState<Event['vatMode']>(initialData?.vatMode ?? '19')
    const [foodShare, setFoodShare] = useState(initialData?.vatFoodSharePercent ?? 50)
    const [priceEur, setPriceEur] = useState(initialData?.priceInCents ? (initialData.priceInCents / 100).toFixed(2) : '')
    const priceCents = Math.round((parseFloat(priceEur.replace(',', '.')) || 0) * 100)
    const vatLines = (() => {
        const split = (gross: number, rate: number, label: string) => {
            const net = rate > 0 ? Math.round(gross * 100 / (100 + rate)) : gross
            return { label, rate, gross, net, vat: gross - net }
        }
        if (vatMode === '7') return [split(priceCents, 7, 'Verpflegung / Menü')]
        if (vatMode === '0') return [split(priceCents, 0, 'Ohne MwSt.')]
        if (vatMode === 'mixed') {
            const food = Math.round(priceCents * foodShare / 100)
            return [split(food, 7, 'Menü-Anteil'), split(priceCents - food, 19, 'Ticket-Anteil')]
        }
        return [split(priceCents, 19, 'Ticket')]
    })()
    const fmt = (cents: number) => (cents / 100).toLocaleString('de-DE', { style: 'currency', currency: 'EUR' })
    const vatOptions: { value: Event['vatMode']; title: string; example: string }[] = [
        { value: '19', title: '19 % – nur Ticket', example: 'z. B. Konzert, Show, Krimi ohne Menü' },
        { value: '7', title: '7 % – inkl. Menü', example: 'z. B. Dinner, Buffet, Frühstück' },
        { value: 'mixed', title: 'Gemischt – Menü + Ticket', example: 'z. B. Show mit 3-Gänge-Menü' },
        { value: '0', title: 'Ohne MwSt.', example: 'nur wenn steuerfrei' },
    ]
    const router = useRouter()

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault()
        setSaving(true)

        const form = e.currentTarget
        const formData = new FormData(form)

        const eventData: Partial<Event> = {
            title: formData.get('title') as string,
            date: formData.get('date') as string,
            time: (formData.get('time') as string) || '',
            price: (formData.get('price') as string) || '',
            description: (formData.get('description') as string) || '',
            image: imagePath || '',
            website: (formData.get('website') as string) || '',
            imagePosition: (formData.get('imagePosition') as 'top' | 'center' | 'bottom') || 'center',
        }

        eventData.vatMode = (formData.get('vatMode') as Event['vatMode']) || '19'
        eventData.vatFoodSharePercent = parseInt((formData.get('vatFoodSharePercent') as string) || '50', 10)
        const maxSeatsRaw = formData.get('maxSeats') as string
        const priceInCentsRaw = formData.get('priceInCents') as string
        if (maxSeatsRaw) eventData.maxSeats = parseInt(maxSeatsRaw, 10)
        if (priceInCentsRaw) eventData.priceInCents = Math.round(parseFloat(priceInCentsRaw) * 100)

        try {
            if (mode === 'create') {
                const id = slugify(eventData.title || 'event')
                await addEvent({ ...eventData, id } as Event & { id: string })
            } else if (eventId) {
                await updateEvent(eventId, eventData)
            }
            router.push('/admin/events')
        } catch (err) {
            alert('Fehler beim Speichern: ' + (err as Error).message)
            setSaving(false)
        }
    }

    return (
        <Card className="mx-auto max-w-2xl">
            <CardHeader>
                <CardTitle>{mode === 'create' ? 'Neues Event erstellen' : 'Event bearbeiten'}</CardTitle>
            </CardHeader>
            <form onSubmit={handleSubmit}>
                <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="title">Titel *</Label>
                            <Input id="title" name="title" required defaultValue={initialData?.title} placeholder="z.B. Yoga im Krug" />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="date">Datum *</Label>
                            <Input id="date" name="date" required defaultValue={initialData?.date} placeholder="z.B. 24.04.2026" />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="time">Uhrzeit</Label>
                            <Input id="time" name="time" defaultValue={initialData?.time} placeholder="z.B. 18:00" />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="price">Preis (Anzeigetext)</Label>
                            <Input id="price" name="price" defaultValue={initialData?.price} placeholder="z.B. 15,00 EUR" />
                        </div>
                    </div>

                    <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 space-y-4">
                        <p className="text-sm font-semibold text-amber-900">Online-Buchung (optional)</p>
                        <p className="text-xs text-amber-700">Wenn beide Felder ausgefüllt sind, können Kunden online buchen und per Karte bezahlen.</p>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="maxSeats">Max. Plätze</Label>
                                <Input
                                    id="maxSeats"
                                    name="maxSeats"
                                    type="number"
                                    min="1"
                                    defaultValue={initialData?.maxSeats ?? ''}
                                    placeholder="z.B. 30"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="priceInCents">Preis pro Platz (EUR)</Label>
                                <Input
                                    id="priceInCents"
                                    name="priceInCents"
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={priceEur}
                                    onChange={(e) => setPriceEur(e.target.value)}
                                    placeholder="z.B. 15.00"
                                />
                            </div>
                        </div>
                        <div className="space-y-2">
                            <Label>Wie wird das Event versteuert? (für die Kundenrechnung)</Label>
                            <p className="text-xs text-amber-700">Einfach das Passende antippen. So erscheint es später auf der Rechnung.</p>
                            <input type="hidden" name="vatMode" value={vatMode} />
                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                {vatOptions.map((opt) => (
                                    <button key={opt.value} type="button" onClick={() => setVatMode(opt.value)}
                                        className={`rounded-lg border p-3 text-left transition ${vatMode === opt.value ? 'border-amber-600 bg-white ring-2 ring-amber-500' : 'border-amber-200 bg-white/60 hover:bg-white'}`}>
                                        <span className="block text-sm font-semibold text-amber-950">{vatMode === opt.value ? '● ' : '○ '}{opt.title}</span>
                                        <span className="block text-xs text-amber-700">{opt.example}</span>
                                    </button>
                                ))}
                            </div>
                        </div>
                        {vatMode === 'mixed' && (
                            <div className="space-y-2 rounded-lg bg-white/70 p-3">
                                <Label htmlFor="vatFoodSharePercent">Wie viel vom Preis ist das Menü? <strong>{foodShare} %</strong></Label>
                                <input id="vatFoodSharePercent" name="vatFoodSharePercent" type="range" min="0" max="100" step="5"
                                    value={foodShare} onChange={(e) => setFoodShare(parseInt(e.target.value, 10))}
                                    className="w-full accent-amber-700" />
                                <div className="flex justify-between text-xs text-amber-700"><span>0 % Menü</span><span>50 %</span><span>100 % Menü</span></div>
                                <p className="text-xs text-amber-700">Beispiel: Ticket 59 EUR, Menü ist ungefähr die Hälfte wert, dann 50 % einstellen.</p>
                            </div>
                        )}
                        {vatMode !== 'mixed' && <input type="hidden" name="vatFoodSharePercent" value={foodShare} />}
                        {priceCents > 0 && (
                            <div className="rounded-lg bg-white p-3 text-sm">
                                <p className="mb-2 font-semibold text-amber-950">Vorschau Rechnung pro Platz</p>
                                {vatLines.map((l) => (
                                    <div key={l.label} className="flex justify-between gap-2 py-0.5">
                                        <span>{l.label} ({l.rate} % MwSt.)</span>
                                        <span className="text-right">Netto {fmt(l.net)} · MwSt. {fmt(l.vat)} · <strong>{fmt(l.gross)}</strong></span>
                                    </div>
                                ))}
                                <div className="mt-2 flex justify-between border-t pt-2 font-semibold">
                                    <span>Gesamt</span><span>{fmt(priceCents)}</span>
                                </div>
                            </div>
                        )}
                    </div>

                    <ImageUpload
                        label="Event-Bild"
                        value={imagePath}
                        onChange={setImagePath}
                        folder="events"
                    />
                    <div className="space-y-2">
                        <Label htmlFor="imagePosition">Bildausrichtung</Label>
                        <select
                            id="imagePosition"
                            name="imagePosition"
                            defaultValue={initialData?.imagePosition ?? 'center'}
                            className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                        >
                            <option value="top">Oben (Gesicht/Kopf sichtbar)</option>
                            <option value="center">Mitte (Standard)</option>
                            <option value="bottom">Unten</option>
                        </select>
                        <p className="text-xs text-muted-foreground">Falls das Bild abgeschnitten wird, hier anpassen.</p>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="website">Website-Link (optional)</Label>
                        <Input id="website" name="website" type="url" defaultValue={initialData?.website} placeholder="https://www.beispiel.de" />
                        <p className="text-xs text-muted-foreground">Z.B. zur Website des Künstlers oder Veranstalters</p>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="description">Beschreibung</Label>
                        <Textarea id="description" name="description" rows={5} defaultValue={initialData?.description} placeholder="Beschreibung des Events..." />
                    </div>
                </CardContent>
                <CardFooter className="flex justify-between">
                    <Button variant="outline" type="button" asChild>
                        <Link href="/admin/events">Abbrechen</Link>
                    </Button>
                    <Button type="submit" disabled={saving}>
                        {saving ? 'Speichern...' : 'Speichern'}
                    </Button>
                </CardFooter>
            </form>
        </Card>
    )
}
