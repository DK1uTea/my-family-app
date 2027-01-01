import { Skeleton } from '@/shared/components/ui/skeleton'

export function EventDetailsSheetSkeleton({ message }: { message: string }) {
  return (
    <div className="space-y-4" role="status">
      <span className="sr-only">{message}</span>
      <Skeleton className="h-5 w-24 motion-reduce:animate-none" />
      <Skeleton className="h-16 w-full motion-reduce:animate-none" />
      <Skeleton className="h-5 w-40 motion-reduce:animate-none" />
    </div>
  )
}
