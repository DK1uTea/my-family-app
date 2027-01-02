'use client'

import { useTranslations } from 'next-intl'
import { useMe } from '../(hooks)/use-me'
import { LoadingIcon } from '@/shared/components/common/icons'
import { MaintenanceView } from '@/shared/components/common/maintenance'
import { Button } from '@/shared/components/ui/button'
import { useUserStore } from '@/shared/stores/use-user-store'

export function AppInitializer({ children }: { children: React.ReactNode }) {
  const t = useTranslations('common.error')
  const { isError, isPending, isUnauthorized, isMaintenance, isFetching, refetch } = useMe()
  const permissionsLoaded = useUserStore((state) => state.permissions !== null)

  if (isMaintenance) {
    return <MaintenanceView fullPage onRetry={() => refetch()} />
  }

  if (isError && !isUnauthorized) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background p-8 text-center">
        <h1 className="text-lg font-semibold">{t('title')}</h1>
        <p className="text-sm text-muted-foreground">{t('description')}</p>
        <Button type="button" isLoading={isFetching} onClick={() => { void refetch() }}>
          {t('retry')}
        </Button>
      </main>
    )
  }

  if (isPending || isUnauthorized || !permissionsLoaded) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <LoadingIcon className="size-10" />
      </div>
    )
  }

  return <>{children}</>
}
