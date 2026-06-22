import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation } from '@tanstack/react-query'
import { ArrowLeft, Sparkles, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { LocationMap } from '@/components/LocationMap'
import { VoiceRecorder } from '@/features/visits/VoiceRecorder'
import { ImageUpload, ImagePreview } from '@/features/visits/ImageUpload'
import { visitsApi, aiApi } from '@/services/api'
import { useAuth } from '@/features/auth/AuthContext'

const PROGRAM_AREAS = [
  'Water & Sanitation',
  'Agriculture & Livelihood',
  'Healthcare Outreach',
  'Education Access',
  "Women's Empowerment",
  'Financial Inclusion',
]

const DISTRICTS = [
  'Tumkur', 'Hassan', 'Kolar', 'Mysuru', 'Mandya',
  'Chitradurga', 'Davanagere', 'Shimoga', 'Bellary', 'Raichur',
]

const DISTRICT_COORDS: Record<string, [number, number]> = {
  Tumkur: [13.3409, 77.1010],
  Hassan: [13.0072, 76.0962],
  Kolar: [13.1360, 78.1290],
  Mysuru: [12.2958, 76.6394],
  Mandya: [12.5218, 76.8951],
  Chitradurga: [14.2251, 76.3980],
  Davanagere: [14.4644, 75.9218],
  Shimoga: [13.9299, 75.5681],
  Bellary: [15.1394, 76.9214],
  Raichur: [16.2076, 77.3463],
}

export function CreateVisitPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [form, setForm] = useState({
    title: '',
    program_area: '',
    visit_date: new Date().toISOString().split('T')[0],
    district: '',
    state: 'Karnataka',
    stakeholders: '',
    location_name: '',
    latitude: 12.9716,
    longitude: 77.5946,
    raw_notes: '',
    transcript: '',
  })
  const [images, setImages] = useState<ImagePreview[]>([])
  const [processing, setProcessing] = useState(false)

  const createMutation = useMutation({
    mutationFn: visitsApi.create,
  })

  const updateField = (field: string, value: string | number) => {
    setForm((prev) => ({ ...prev, [field]: value }))
    if (field === 'district' && typeof value === 'string') {
      const coords = DISTRICT_COORDS[value]
      if (coords) {
        setForm((prev) => ({
          ...prev,
          district: value,
          latitude: coords[0],
          longitude: coords[1],
          location_name: `${value}, Karnataka`,
        }))
      }
    }
  }

  const handleLocationSelect = (lat: number, lng: number) => {
    setForm((prev) => ({ ...prev, latitude: lat, longitude: lng }))
  }

  const handleRecordingComplete = async (blob: Blob, duration: number) => {
    try {
      const { transcript } = await aiApi.transcribe(blob)
      setForm((prev) => ({
        ...prev,
        transcript: prev.transcript ? `${prev.transcript}\n${transcript}` : transcript,
        raw_notes: prev.raw_notes ? `${prev.raw_notes}\n${transcript}` : transcript,
      }))
    } catch {
      setForm((prev) => ({
        ...prev,
        transcript: prev.transcript + '\n[Voice note recorded]',
      }))
    }
  }

  const handleSaveDraft = async () => {
    const visit = await createMutation.mutateAsync({
      ...form,
      visit_date: new Date(form.visit_date).toISOString(),
      status: 'draft',
      created_by: user.id,
    })
    if (images.length > 0) {
      await visitsApi.uploadImages(visit.id, images.map((i) => i.file))
    }
    navigate(`/visits/${visit.id}/edit`)
  }

  const handleGenerateDebrief = async () => {
    setProcessing(true)
    try {
      const visit = await createMutation.mutateAsync({
        ...form,
        visit_date: new Date(form.visit_date).toISOString(),
        status: 'processing',
        created_by: user.id,
      })

      if (images.length > 0) {
        await visitsApi.uploadImages(visit.id, images.map((i) => i.file))
      }

      const debrief = await aiApi.generateDebrief({
        notes: form.raw_notes,
        transcript: form.transcript,
        location: form.location_name || form.district,
        program_area: form.program_area,
        image_observations: images.map((i) => i.observation || '').filter(Boolean),
      })

      sessionStorage.setItem(`debrief-${visit.id}`, JSON.stringify(debrief))
      navigate(`/visits/${visit.id}/debrief`)
    } catch (err) {
      alert('Failed to generate debrief. Please try again.')
    } finally {
      setProcessing(false)
    }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold">Create Field Visit</h1>
          <p className="text-sm text-muted-foreground">
            Document your observations from the field
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Visit Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title">Visit Title</Label>
            <Input
              id="title"
              placeholder="e.g., Water Scarcity Assessment - Tumkur"
              value={form.title}
              onChange={(e) => updateField('title', e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="program_area">Program Area</Label>
              <select
                id="program_area"
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={form.program_area}
                onChange={(e) => updateField('program_area', e.target.value)}
              >
                <option value="">Select program area</option>
                {PROGRAM_AREAS.map((a) => (
                  <option key={a} value={a}>{a}</option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="visit_date">Date</Label>
              <Input
                id="visit_date"
                type="date"
                value={form.visit_date}
                onChange={(e) => updateField('visit_date', e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="district">District</Label>
              <select
                id="district"
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={form.district}
                onChange={(e) => updateField('district', e.target.value)}
              >
                <option value="">Select district</option>
                {DISTRICTS.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="state">State</Label>
              <Input
                id="state"
                value={form.state}
                onChange={(e) => updateField('state', e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="stakeholders">Stakeholders</Label>
            <Input
              id="stakeholders"
              placeholder="e.g., Village Panchayat, SHG Leaders, 15 community members"
              value={form.stakeholders}
              onChange={(e) => updateField('stakeholders', e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Location</CardTitle>
          <CardDescription>Search district or click on the map to set coordinates</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="location_name">Location Name</Label>
            <Input
              id="location_name"
              placeholder="Village or block name"
              value={form.location_name}
              onChange={(e) => updateField('location_name', e.target.value)}
            />
          </div>
          <LocationMap
            latitude={form.latitude}
            longitude={form.longitude}
            onLocationSelect={handleLocationSelect}
            height="280px"
          />
          <p className="text-xs text-muted-foreground">
            Coordinates: {form.latitude.toFixed(4)}, {form.longitude.toFixed(4)}
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Voice Recording</CardTitle>
          <CardDescription>Record observations — transcript auto-fills notes</CardDescription>
        </CardHeader>
        <CardContent>
          <VoiceRecorder onRecordingComplete={handleRecordingComplete} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Images</CardTitle>
          <CardDescription>Upload photos — AI generates observations and tags</CardDescription>
        </CardHeader>
        <CardContent>
          <ImageUpload
            images={images}
            onImagesChange={setImages}
            onAnalyze={(file) => aiApi.analyzeImage(file, form.program_area)}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Notes</CardTitle>
        </CardHeader>
        <CardContent>
          <Textarea
            placeholder="Additional field observations..."
            rows={6}
            value={form.raw_notes}
            onChange={(e) => updateField('raw_notes', e.target.value)}
          />
        </CardContent>
      </Card>

      <div className="flex flex-col sm:flex-row gap-3 pb-8">
        <Button
          variant="outline"
          className="flex-1"
          onClick={handleSaveDraft}
          disabled={!form.title || createMutation.isPending}
        >
          Save as Draft
        </Button>
        <Button
          className="flex-1 gap-2"
          onClick={handleGenerateDebrief}
          disabled={!form.title || processing}
        >
          {processing ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Generating Debrief...
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" />
              Generate AI Debrief
            </>
          )}
        </Button>
      </div>
    </div>
  )
}
