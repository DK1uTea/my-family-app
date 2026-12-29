'use client'

import Image from 'next/image'
import { useTranslations } from 'next-intl'
import { AlignJustifyIcon } from 'lucide-react'
import { useSidebar } from '@/shared/components/ui/sidebar'
import { Button } from '@/shared/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/shared/components/ui/avatar'
import { getUserInitials } from '@/lib/utils'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/components/ui/dropdown-menu'
import { IconUserSettings } from '@/shared/components/common/icons'
import { AppBreadcrumbs } from './app-breadcrumbs'
import { Link } from '@/i18n/navigation'
import { useUserStore } from '@/shared/stores/use-user-store'

export function AppHeader() {
  const tCommon = useTranslations('common')
  const tNav = useTranslations('navigation')
  const { toggleSidebar } = useSidebar()

  return (
    <header className="sticky top-0 z-20 flex shrink-0 items-center gap-3 border-b border-border bg-background-header px-6 py-3">
      {/* Mobile: logo */}
      <div className="md:hidden">
        <Image src="/images/logo_green.png" alt={tCommon('logoAlt')} width={800} height={143} priority className="object-contain w-auto h-15" />
      </div>

      {/* Desktop: breadcrumbs */}
      <div className="hidden flex-1 md:flex">
        <AppBreadcrumbs />
      </div>
      <div className="flex-1 md:hidden" />

      {/* Right actions */}
      <div className="flex items-center gap-4">
        {/* Avatar — desktop only */}
        <div className="hidden md:block">
          <UserMenu userSettingsLabel={tNav('userSettings')} />
        </div>

        {/* Sidebar trigger — mobile only */}
        <Button
          data-sidebar="trigger"
          data-slot="sidebar-trigger"
          variant="light-gray"
          className="md:hidden size-10 rounded-md p-0"
          onClick={toggleSidebar}
        >
          <AlignJustifyIcon className="size-5" />
          <span className="sr-only">{tCommon('toggleSidebar')}</span>
        </Button>
      </div>
    </header>
  )
}

function UserMenu({ userSettingsLabel }: { userSettingsLabel: string }) {
  const user = useUserStore(state => state.user)
  const displayName = user.name || [user.firstName, user.lastName].filter(Boolean).join(' ') || user.email || ''
  const initials = getUserInitials(displayName || user.email)
  const menuLabel = [initials, userSettingsLabel].filter(Boolean).join(' ')

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" aria-label={menuLabel} className="relative rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
          <Avatar className="size-10">
            <AvatarImage src={user.avatar || undefined} alt={displayName || user.email || userSettingsLabel} />
            <AvatarFallback>{initials}</AvatarFallback>
          </Avatar>
          <span className="absolute bottom-0 right-0 size-2.5 rounded-full border-2 border-background bg-primary" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <div className="flex items-center gap-3 p-3">
          <Avatar className="size-10">
            <AvatarImage src={user.avatar || undefined} alt={displayName || user.email || userSettingsLabel} />
            <AvatarFallback>{initials}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{displayName || '-'}</p>
            <p className="truncate text-xs text-muted-foreground">{user.email || '-'}</p>
          </div>
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/settings">
            <IconUserSettings className="size-4" />
            {userSettingsLabel}
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
