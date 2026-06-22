import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Save, Plus, X, Loader2, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { visitsApi, aiApi } from '@/services/api'
import { capitalize, getSentimentColor } from '@/lib/utils'
import type { DebriefOutput } from '@/types'

const ISSUE_CATEGORIES = [
  'Water', 'Finance', 'Infrastructure', 'Agriculture',
  'Government Support', 'Healthcare', 'Education', 'Livelihood', 'Market Access',
]

export function DebriefPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const visitId = Number(id)

  const { data: visit, isLoading } = useQuery({
    queryKey: ['visit', visitId],
    queryFn: () => visitsApi.get(visitId),
    enabled: !!visitId,
  })

  const [debrief, setDebrief] = useState<DebriefOutput | null>(null)
  const [generating, setGenerating] = useState(false)

  useEffect(() => {
    if (visit?.debrief) {
      setDebrief({
        summary: visit.debrief.summary || '',
        key_findings: visit.debrief.key_findings || [],
        blockers: visit.debrief.blockers || [],
        sentiment: visit.debrief.sentiment || 'neutral',
        sentiment_confidence: visit.debrief.sentiment_confidence || 0.5,
        followups: visit.debrief.followups || [],
        issue_categories: visit.debrief.issue_categories || [],
      })
    } else {
      const cached = sessionStorage.getItem(`debrief-${visitId}`)
      if (cached) {
        setDebrief(JSON.parse(cached))
      }
    }
  }, [visit, visitId])

  const saveMutation = useMutation({
    mutationFn: (data: DebriefOutput) => visitsApi.saveDebrief(visitId, data),
    onSuccess: () => {
      sessionStorage.removeItem(`debrief-${visitId}`)
      queryClient.invalidateQueries({ queryKey: ['visits'] })
      queryClient.invalidateQueries({ queryKey: ['visit', visitId] })
      navigate('/')
    },
  })

  const handleGenerate = async () => {
    if (!visit) return
    setGenerating(true)
    try {
      const result = await aiApi.generateDebrief({
        notes: visit.raw_notes || '',
        transcript: visit.transcript || '',
        location: visit.location_name || visit.district || '',
        program_area: visit.program_area || '',
        image_observations: visit.images?.map((i) => i.ai_observation || '').filter(Boolean) || [],
      })
      setDebrief(result)
    } finally {
      setGenerating(false)
    }
  }

  const updateListItem = (
    field: 'key_findings' | 'blockers' | 'followups',
    index: number,
    value: string
  ) => {
    if (!debrief) return
    const updated = [...debrief[field]]
    updated[index] = value
    setDebrief({ ...debrief, [field]: updated })
  }

  const addListItem = (field: 'key_findings' | 'blockers' | 'followups') => {
    if (!debrief) return
    setDebrief({ ...debrief, [field]: [...debrief[field], ''] })
  }

  const removeListItem = (field: 'key_findings' | 'blockers' | 'followups', index: number) => {
    if (!debrief) return
    setDebrief({ ...debrief, [field]: debrief[field].filter((_, i) => i !== index) })
  }

  const toggleCategory = (cat: string) => {
    if (!debrief) return
    const cats = debrief.issue_categories.includes(cat)
      ? debrief.issue_categories.filter((c) => c !== cat)
      : [...debrief.issue_categories, cat]
    setDebrief({ ...debrief, issue_categories: cats })
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  if (!debrief) {
    return (
      <div className="max-w-2xl mx-auto text-center py-20 space-y-4">
        <p className="text-muted-foreground">No debrief generated yet.</p>
        <Button onClick={handleGenerate} disabled={generating} className="gap-2">
          {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          Generate Debrief
        </Button>
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold">AI Debrief</h1>
            <p className="text-sm text-muted-foreground">{visit?.title}</p>
          </div>
        </div>
        <Button
          onClick={() => saveMutation.mutate(debrief)}
          disabled={saveMutation.isPending}
          className="gap-2"
        >
          {saveMutation.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          Save Debrief
        </Button>
      </div>

      <p className="text-xs text-muted-foreground bg-muted/50 rounded-lg px-4 py-2">
        Review and edit the AI-generated debrief before saving. You remain in control of all content.
      </p>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <Textarea
            rows={4}
            value={debrief.summary}
            onChange={(e) => setDebrief({ ...debrief, summary: e.target.value })}
          />
        </CardContent>
      </Card>

      {(['key_findings', 'blockers', 'followups'] as const).map((field) => (
        <Card key={field}>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-base capitalize">
              {field === 'key_findings' ? 'Key Findings' : field === 'blockers' ? 'Blockers' : 'Suggested Follow-Ups'}
            </CardTitle>
            <Button variant="ghost" size="sm" onClick={() => addListItem(field)} className="gap-1">
              <Plus className="h-3 w-3" /> Add
            </Button>
          </CardHeader>
          <CardContent className="space-y-2">
            {debrief[field].map((item, i) => (
              <div key={i} className="flex gap-2">
                <Input
                  value={item}
                  onChange={(e) => updateListItem(field, i, e.target.value)}
                />
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => removeListItem(field, i)}
                  className="shrink-0"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      ))}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Community Sentiment</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {(['positive', 'neutral', 'negative'] as const).map((s) => (
              <button
                key={s}
                onClick={() => setDebrief({ ...debrief, sentiment: s })}
                className={`px-4 py-2 rounded-lg border text-sm font-medium transition-colors ${
                  debrief.sentiment === s
                    ? getSentimentColor(s)
                    : 'border-border text-muted-foreground hover:bg-muted'
                }`}
              >
                {capitalize(s)}
              </button>
            ))}
          </div>
          <div className="space-y-2">
            <Label>Confidence Score: {(debrief.sentiment_confidence * 100).toFixed(0)}%</Label>
            <input
              type="range"
              min="0"
              max="100"
              value={debrief.sentiment_confidence * 100}
              onChange={(e) =>
                setDebrief({ ...debrief, sentiment_confidence: Number(e.target.value) / 100 })
              }
              className="w-full accent-primary"
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Issue Categories</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {ISSUE_CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => toggleCategory(cat)}
                className={`transition-colors ${
                  debrief.issue_categories.includes(cat) ? '' : 'opacity-60'
                }`}
              >
                <Badge
                  variant={debrief.issue_categories.includes(cat) ? 'default' : 'outline'}
                  className="cursor-pointer"
                >
                  {cat}
                </Badge>
              </button>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
