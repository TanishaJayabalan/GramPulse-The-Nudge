import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { PlusCircle, ClipboardList, Clock, Smile, ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { StatCard } from '@/components/StatCard'
import { VisitCard } from '@/components/VisitCard'
import { useAuth } from '@/features/auth/AuthContext'
import { visitsApi, dashboardApi } from '@/services/api'
import { capitalize } from '@/lib/utils'

export function FieldWorkerDashboard() {
  const { user } = useAuth()

  const { data: visits = [], isLoading } = useQuery({
    queryKey: ['visits'],
    queryFn: () => visitsApi.list(),
  })

  const { data: overview } = useQuery({
    queryKey: ['dashboard-overview'],
    queryFn: () => dashboardApi.overview(),
  })

  const recentVisits = visits.filter((v) => v.status === 'completed').slice(0, 5)
  const draftVisits = visits.filter((v) => v.status === 'draft')

  return (
    <div className="space-y-8">
      <div className="relative overflow-hidden rounded-2xl bg-primary p-6 sm:p-8 text-primary-foreground">
        <div className="relative z-10 max-w-lg">
          <p className="text-sm opacity-80 mb-1">Welcome back,</p>
          <h1 className="text-2xl sm:text-3xl font-bold mb-3">{user.name}</h1>
          <p className="text-sm opacity-90 mb-6 leading-relaxed">
            Document your field observations and let AI transform them into structured
            debriefs for your team.
          </p>
          <Link to="/visits/new">
            <Button variant="secondary" size="lg" className="gap-2">
              <PlusCircle className="h-5 w-5" />
              New Visit
            </Button>
          </Link>
        </div>
        <div className="absolute -right-8 -bottom-8 h-48 w-48 rounded-full bg-white/10" />
        <div className="absolute right-12 top-4 h-24 w-24 rounded-full bg-white/5" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          title="Total Visits"
          value={overview?.total_visits ?? visits.length}
          icon={ClipboardList}
        />
        <StatCard
          title="Pending Reviews"
          value={overview?.pending_reviews ?? draftVisits.length}
          icon={Clock}
        />
        <StatCard
          title="Avg Sentiment"
          value={capitalize(overview?.avg_sentiment ?? 'neutral')}
          subtitle={`Score: ${((overview?.avg_sentiment_score ?? 0.5) * 100).toFixed(0)}%`}
          icon={Smile}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-base">Recent Visits</CardTitle>
            <Link to="/visits">
              <Button variant="ghost" size="sm" className="gap-1 text-xs">
                View all <ArrowRight className="h-3 w-3" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {isLoading ? (
              <p className="text-sm text-muted-foreground py-4 text-center">Loading...</p>
            ) : recentVisits.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center">
                No completed visits yet.
              </p>
            ) : (
              recentVisits.map((visit) => <VisitCard key={visit.id} visit={visit} />)
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Draft Visits</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {draftVisits.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-sm text-muted-foreground mb-4">No drafts in progress.</p>
                <Link to="/visits/new">
                  <Button size="sm" className="gap-2">
                    <PlusCircle className="h-4 w-4" />
                    Start a Visit
                  </Button>
                </Link>
              </div>
            ) : (
              draftVisits.map((visit) => <VisitCard key={visit.id} visit={visit} />)
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
