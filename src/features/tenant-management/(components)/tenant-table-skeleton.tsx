import { Skeleton } from '@/shared/components/ui/skeleton'
import { TableCell, TableRow } from '@/shared/components/ui/table'

export function TenantTableSkeleton({ hasActions }: { hasActions: boolean }) {
  return Array.from({ length: 5 }, (_, row) => (
    <TableRow key={row} aria-hidden="true">
      {Array.from({ length: 5 }, (_, column) => (
        <TableCell key={column}><Skeleton className="h-5 w-full max-w-40" /></TableCell>
      ))}
      {hasActions ? <TableCell><Skeleton className="size-8" /></TableCell> : null}
    </TableRow>
  ))
}
