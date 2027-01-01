import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AxiosError, AxiosHeaders } from 'axios'
import { NextIntlClientProvider } from 'next-intl'
import { render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AppInitializer } from '@/features/auth/(components)/app-initializer'
import { apiProxy, clientLogout } from '@/lib/api'
import messages from '@/messages/en.json'
import { useUserStore } from '@/shared/stores/use-user-store'

vi.mock('@/lib/api', () => ({ apiProxy: { get: vi.fn() }, clientLogout: vi.fn() }))

function renderInitializer() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <QueryClientProvider client={client}>
        <AppInitializer><p>Protected content</p></AppInitializer>
      </QueryClientProvider>
    </NextIntlClientProvider>,
  )
}

function responseError(status: number) {
  const config = { headers: new AxiosHeaders() }
  return new AxiosError('Request failed', undefined, config, undefined, {
    status, statusText: '', headers: {}, data: {}, config,
  })
}

describe('AppInitializer', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    useUserStore.setState(useUserStore.getInitialState())
  })

  it('keeps protected content hidden while the session is loading', () => {
    vi.mocked(apiProxy.get).mockImplementation(() => new Promise(() => {}))
    renderInitializer()
    expect(screen.queryByText('Protected content')).not.toBeInTheDocument()
  })

  it('shows full-page maintenance for an upstream outage', async () => {
    vi.mocked(apiProxy.get).mockRejectedValue(responseError(503))
    renderInitializer()
    expect(await screen.findByText(messages.common.maintenance.title)).toBeVisible()
    expect(screen.queryByText('Protected content')).not.toBeInTheDocument()
  })

  it('keeps protected content hidden while a 401 redirects to login', async () => {
    vi.mocked(apiProxy.get).mockRejectedValue(responseError(401))
    renderInitializer()
    await waitFor(() => expect(clientLogout).toHaveBeenCalledOnce())
    expect(screen.queryByText('Protected content')).not.toBeInTheDocument()
  })

  it.each([403, 404, undefined])('renders an error fallback for status %s', async (status) => {
    vi.mocked(apiProxy.get).mockRejectedValue(status ? responseError(status) : new Error('Offline'))
    renderInitializer()
    expect(await screen.findByRole('heading', { name: messages.common.error.title })).toBeVisible()
    expect(screen.queryByText('Protected content')).not.toBeInTheDocument()
    expect(clientLogout).not.toHaveBeenCalled()
  })
})
