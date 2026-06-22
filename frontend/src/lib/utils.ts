import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(date: string | Date): string {
  return new Date(date).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1)
}

export function getSentimentColor(sentiment: string | null | undefined): string {
  switch (sentiment?.toLowerCase()) {
    case 'positive':
      return 'text-success bg-success/10 border-success/20'
    case 'negative':
      return 'text-error bg-error/10 border-error/20'
    default:
      return 'text-warning bg-warning/10 border-warning/20'
  }
}
