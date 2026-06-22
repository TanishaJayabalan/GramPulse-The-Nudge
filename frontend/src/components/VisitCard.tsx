import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { formatDate, getSentimentColor, capitalize } from '@/lib/utils'
import { MapPin, Calendar } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { FieldVisit } from '@/types'

interface VisitCardProps {
  visit: FieldVisit
}

export function VisitCard({ visit }: VisitCardProps) {
  const href =
    visit.status === 'completed' && visit.debrief
      ? `/visits/${visit.id}/debrief`
      : visit.status === 'draft'
        ? `/visits/${visit.id}/edit`
        : `/visits/${visit.id}`

  return (
    <Link to={href}>
      <Card className="hover:border-primary/30 transition-colors cursor-pointer">
        <CardContent className="p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-2 min-w-0 flex-1">
              <h3 className="font-semibold text-sm leading-tight truncate">{visit.title}</h3>
              <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                {visit.district && (
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3 w-3" />
                    {visit.district}
                  </span>
                )}
                {visit.visit_date && (
                  <span className="flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    {formatDate(visit.visit_date)}
                  </span>
                )}
              </div>
            </div>
            <div className="flex flex-col items-end gap-1.5 shrink-0">
              <Badge
                variant={
                  visit.status === 'completed'
                    ? 'success'
                    : visit.status === 'draft'
                      ? 'warning'
                      : 'secondary'
                }
              >
                {capitalize(visit.status)}
              </Badge>
              {visit.debrief?.sentiment && (
                <span
                  className={`text-[10px] font-medium px-2 py-0.5 rounded-full border ${getSentimentColor(visit.debrief.sentiment)}`}
                >
                  {capitalize(visit.debrief.sentiment)}
                </span>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  )
}
