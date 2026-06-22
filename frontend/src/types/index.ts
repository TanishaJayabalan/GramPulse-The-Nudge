export type UserRole = 'field_worker' | 'manager'

export interface User {
  id: number
  name: string
  role: UserRole
}

export interface VisitImage {
  id: number
  visit_id: number
  image_url: string
  ai_observation?: string
  created_at: string
}

export interface VisitAudio {
  id: number
  visit_id: number
  audio_url: string
  duration?: number
  created_at: string
}

export interface AIDebrief {
  id: number
  visit_id: number
  summary?: string
  key_findings: string[]
  blockers: string[]
  sentiment?: string
  sentiment_confidence?: number
  followups: string[]
  issue_categories: string[]
  created_at: string
}

export interface FieldVisit {
  id: number
  title: string
  location_name?: string
  latitude?: number
  longitude?: number
  district?: string
  state?: string
  program_area?: string
  visit_date?: string
  stakeholders?: string
  raw_notes?: string
  transcript?: string
  status: string
  created_by?: number
  created_at: string
  updated_at: string
  images: VisitImage[]
  audio_files: VisitAudio[]
  debrief?: AIDebrief
}

export interface DebriefInput {
  notes: string
  transcript: string
  location: string
  program_area: string
  image_observations: string[]
}

export interface DebriefOutput {
  summary: string
  key_findings: string[]
  blockers: string[]
  sentiment: string
  sentiment_confidence: number
  followups: string[]
  issue_categories: string[]
}

export interface EmergingAlert {
  id: number
  title: string
  description?: string
  severity: string
  affected_districts: string[]
  created_at: string
}

export interface DashboardOverview {
  total_visits: number
  active_districts: number
  emerging_issues: number
  avg_sentiment: string
  avg_sentiment_score: number
  pending_reviews: number
  ai_insights: string[]
}

export interface SentimentTrendPoint {
  date: string
  positive: number
  neutral: number
  negative: number
}

export interface IssueCategoryCount {
  category: string
  count: number
}

export interface MapDistrictData {
  district: string
  state: string
  latitude: number
  longitude: number
  visit_count: number
  avg_sentiment: string
}

export interface RecentDebriefItem {
  id: number
  visit_id: number
  title: string
  district?: string
  sentiment?: string
  summary?: string
  created_at: string
}
