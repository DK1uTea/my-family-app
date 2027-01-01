'use client'

import { Pencil, Power } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { OptionMenu } from '@/shared/components/ui/option-menu'
import type { Tenant } from '../(hooks)/use-tenants'

type Props = {
  tenant: Tenant
  busy: boolean
  onEdit?: (tenant: Tenant) => void
  onStatus?: (tenant: Tenant) => void
}

export function TenantRowActions({ tenant, busy, onEdit, onStatus }: Props) {
  const t = useTranslations('tenantManagement')

  return (
    <OptionMenu
      triggerLabel={t('rowActions', { name: tenant.name })}
      items={[
        {
          key: 'edit', label: t('edit'), icon: <Pencil aria-hidden="true" />,
          hidden: !onEdit, onClick: () => onEdit?.(tenant),
        },
        {
          key: 'status', label: t(tenant.isActive ? 'deactivate' : 'activate'), icon: <Power aria-hidden="true" />,
          hidden: !onStatus, onClick: () => onStatus?.(tenant), disabled: busy,
        },
      ]}
    />
  )
}
