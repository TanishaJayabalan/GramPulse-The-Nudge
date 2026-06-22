const API_BASE = '/api'

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
    ...options,
  })
  if (!res.ok) {
    const error = await res.text()
    throw new Error(error || `Request failed: ${res.status}`)
  }
  return res.json()
}

export const visitsApi = {
  list: (params?: { status?: string; created_by?: number }) => {
    const query = new URLSearchParams()
    if (params?.status) query.set('status', params.status)
    if (params?.created_by) query.set('created_by', String(params.created_by))
    const qs = query.toString()
    return request<import('@/types').FieldVisit[]>(`/visits${qs ? `?${qs}` : ''}`)
  },
  get: (id: number) => request<import('@/types').FieldVisit>(`/visits/${id}`),
  create: (data: Partial<import('@/types').FieldVisit>) =>
    request<import('@/types').FieldVisit>('/visits', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  update: (id: number, data: Partial<import('@/types').FieldVisit>) =>
    request<import('@/types').FieldVisit>(`/visits/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  uploadImages: async (id: number, files: File[]) => {
    const form = new FormData()
    files.forEach((f) => form.append('files', f))
    const res = await fetch(`${API_BASE}/visits/${id}/images`, {
      method: 'POST',
      body: form,
    })
    if (!res.ok) throw new Error('Image upload failed')
    return res.json()
  },
  uploadAudio: async (id: number, file: Blob, duration: number) => {
    const form = new FormData()
    form.append('file', file, 'recording.webm')
    form.append('duration', String(duration))
    const res = await fetch(`${API_BASE}/visits/${id}/audio`, {
      method: 'POST',
      body: form,
    })
    if (!res.ok) throw new Error('Audio upload failed')
    return res.json()
  },
  saveDebrief: (id: number, data: import('@/types').DebriefOutput) =>
    request<import('@/types').AIDebrief>(`/visits/${id}/debrief`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
}

export const aiApi = {
  transcribe: async (file: Blob) => {
    const form = new FormData()
    form.append('file', file, 'recording.webm')
    const res = await fetch(`${API_BASE}/ai/transcribe`, { method: 'POST', body: form })
    if (!res.ok) throw new Error('Transcription failed')
    return res.json() as Promise<{ transcript: string }>
  },
  analyzeImage: async (file: File, context = '') => {
    const form = new FormData()
    form.append('file', file)
    form.append('context', context)
    const res = await fetch(`${API_BASE}/ai/image-analysis`, { method: 'POST', body: form })
    if (!res.ok) throw new Error('Image analysis failed')
    return res.json() as Promise<{ observation: string; concerns: string[]; tags: string[] }>
  },
  generateDebrief: (data: import('@/types').DebriefInput) =>
    request<import('@/types').DebriefOutput>('/ai/generate-debrief', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  getEmergingAlerts: () => request<import('@/types').EmergingAlert[]>('/ai/emerging-alerts'),
}

export const dashboardApi = {
  overview: () => request<import('@/types').DashboardOverview>('/dashboard/overview'),
  sentiment: () => request<import('@/types').SentimentTrendPoint[]>('/dashboard/sentiment'),
  issues: () => request<import('@/types').IssueCategoryCount[]>('/dashboard/issues'),
  map: () => request<import('@/types').MapDistrictData[]>('/dashboard/map'),
  recentDebriefs: () => request<import('@/types').RecentDebriefItem[]>('/dashboard/recent-debriefs'),
}
