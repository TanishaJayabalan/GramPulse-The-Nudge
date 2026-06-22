import { useQuery } from '@tanstack/react-query'
import {
  MapPin,
  AlertTriangle,
  TrendingUp,
  Smile,
  ClipboardList,
  Lightbulb,
} from 'lucide-react'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from 'recharts'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { StatCard } from '@/components/StatCard'
import { LocationMap } from '@/components/LocationMap'
import { dashboardApi, aiApi } from '@/services/api'
import { capitalize, formatDate, getSentimentColor } from '@/lib/utils'
import { Link } from 'react-router-dom'

const SENTIMENT_COLORS = {
  positive: '#4CAF50',
  neutral: '#F59E0B',
  negative: '#EF4444',
}

export function ManagerDashboard() {
  const { data: overview, isLoading: overviewLoading } = useQuery({
    queryKey: ['dashboard-overview'],
    queryFn: () => dashboardApi.overview(),
  })

  const { data: sentimentTrend = [] } = useQuery({
    queryKey: ['dashboard-sentiment'],
    queryFn: () => dashboardApi.sentiment(),
  })

  const { data: issues = [] } = useQuery({
    queryKey: ['dashboard-issues'],
    queryFn: () => dashboardApi.issues(),
  })

  const { data: mapData = [] } = useQuery({
    queryKey: ['dashboard-map'],
    queryFn: () => dashboardApi.map(),
  })

  const { data: recentDebriefs = [] } = useQuery({
    queryKey: ['dashboard-recent'],
    queryFn: () => dashboardApi.recentDebriefs(),
  })

  const { data: alerts = [] } = useQuery({
    queryKey: ['emerging-alerts'],
    queryFn: () => aiApi.getEmergingAlerts(),
  })

  const chartData = sentimentTrend.map((d) => ({
    date: formatDate(d.date),
    positive: d.positive,
    neutral: d.neutral,
    negative: d.negative,
  }))

  const mapMarkers = mapData.map((d) => ({
    lat: d.latitude,
    lng: d.longitude,
    label: d.district,
    size: d.visit_count,
    color:
      d.avg_sentiment === 'positive'
        ? '#4CAF50'
        : d.avg_sentiment === 'negative'
          ? '#EF4444'
          : '#D9A441',
  }))

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold">Manager Dashboard</h1>
        <p className="text-muted-foreground mt-1">
          Organizational intelligence across all field visits
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Visits"
          value={overviewLoading ? '...' : overview?.total_visits ?? 0}
          icon={ClipboardList}
        />
        <StatCard
          title="Active Districts"
          value={overviewLoading ? '...' : overview?.active_districts ?? 0}
          icon={MapPin}
        />
        <StatCard
          title="Emerging Issues"
          value={overviewLoading ? '...' : overview?.emerging_issues ?? 0}
          icon={AlertTriangle}
        />
        <StatCard
          title="Avg Sentiment"
          value={overviewLoading ? '...' : capitalize(overview?.avg_sentiment ?? 'neutral')}
          subtitle={`${((overview?.avg_sentiment_score ?? 0.5) * 100).toFixed(0)}% confidence`}
          icon={Smile}
        />
      </div>

      {overview?.ai_insights && overview.ai_insights.length > 0 && (
        <Card className="border-primary/20 bg-primary/5">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <Lightbulb className="h-5 w-5 text-accent" />
              <CardTitle className="text-base">AI Insights</CardTitle>
            </div>
            <CardDescription>Executive-level intelligence from field data</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              {overview.ai_insights.map((insight, i) => (
                <li key={i} className="flex gap-3 text-sm leading-relaxed">
                  <TrendingUp className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                  {insight}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {alerts.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-warning" />
            Emerging Issue Alerts
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {alerts.map((alert) => (
              <Card
                key={alert.id}
                className={`border-l-4 ${
                  alert.severity === 'high' ? 'border-l-error' : 'border-l-warning'
                }`}
              >
                <CardContent className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold text-sm">{alert.title}</h3>
                    <Badge variant={alert.severity === 'high' ? 'error' : 'warning'}>
                      {capitalize(alert.severity)}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {alert.description}
                  </p>
                  {alert.affected_districts.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-1">
                      {alert.affected_districts.map((d) => (
                        <Badge key={d} variant="outline" className="text-[10px]">
                          {d}
                        </Badge>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Sentiment Trend</CardTitle>
          </CardHeader>
          <CardContent>
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={260}>
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="positive"
                    stroke={SENTIMENT_COLORS.positive}
                    strokeWidth={2}
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="neutral"
                    stroke={SENTIMENT_COLORS.neutral}
                    strokeWidth={2}
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="negative"
                    stroke={SENTIMENT_COLORS.negative}
                    strokeWidth={2}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-12">
                No sentiment data available yet.
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Issue Category Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            {issues.length > 0 ? (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={issues} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis type="number" tick={{ fontSize: 11 }} />
                  <YAxis dataKey="category" type="category" tick={{ fontSize: 11 }} width={100} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#2F6F4F" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-12">
                No issue data available yet.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">District Activity</CardTitle>
          <CardDescription>Marker size reflects visit volume</CardDescription>
        </CardHeader>
        <CardContent>
          <LocationMap
            markers={mapMarkers}
            interactive={false}
            height="400px"
            latitude={13.5}
            longitude={76.5}
            zoom={7}
          />
          <div className="flex flex-wrap gap-4 mt-4 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-full bg-[#4CAF50]" /> Positive sentiment
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-full bg-[#D9A441]" /> Neutral sentiment
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-full bg-[#EF4444]" /> Negative sentiment
            </span>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Recent Debriefs</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {recentDebriefs.map((item) => (
              <Link
                key={item.id}
                to={`/visits/${item.visit_id}/debrief`}
                className="block rounded-lg border p-4 hover:border-primary/30 transition-colors"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <h3 className="font-medium text-sm truncate">{item.title}</h3>
                    <p className="text-xs text-muted-foreground line-clamp-2">{item.summary}</p>
                    <div className="flex gap-3 text-xs text-muted-foreground">
                      {item.district && <span>{item.district}</span>}
                      <span>{formatDate(item.created_at)}</span>
                    </div>
                  </div>
                  {item.sentiment && (
                    <span
                      className={`text-[10px] font-medium px-2 py-0.5 rounded-full border shrink-0 ${getSentimentColor(item.sentiment)}`}
                    >
                      {capitalize(item.sentiment)}
                    </span>
                  )}
                </div>
              </Link>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
