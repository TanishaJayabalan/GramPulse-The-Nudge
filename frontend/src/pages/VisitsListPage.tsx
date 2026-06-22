import { useQuery } from '@tanstack/react-query'
import { VisitCard } from '@/components/VisitCard'
import { visitsApi } from '@/services/api'

export function VisitsListPage() {
  const { data: visits = [], isLoading } = useQuery({
    queryKey: ['visits'],
    queryFn: () => visitsApi.list(),
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">All Visits</h1>
        <p className="text-sm text-muted-foreground">{visits.length} total visits</p>
      </div>
      {isLoading ? (
        <p className="text-muted-foreground text-center py-12">Loading...</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {visits.map((visit) => (
            <VisitCard key={visit.id} visit={visit} />
          ))}
        </div>
      )}
    </div>
  )
}
