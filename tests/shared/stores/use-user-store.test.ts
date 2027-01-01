import { renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { useHasPermission, useUserStore } from '@/shared/stores/use-user-store'

describe('user permissions', () => {
  beforeEach(() => useUserStore.setState(useUserStore.getInitialState()))

  it('denies access until the permissions have loaded', () => {
    const { result } = renderHook(() => useHasPermission('events.edit'))
    expect(result.current).toBe(false)
  })

  it('grants wildcard access', () => {
    useUserStore.getState().setPermissions(['*'])
    const { result } = renderHook(() => useHasPermission('events.edit'))
    expect(result.current).toBe(true)
  })

  it.each([
    ['events.edit', true],
    ['events', false],
    [['events.read', 'events.edit'], true],
    [['events.read', 'events.delete'], false],
  ] as const)('checks exact permissions for %j', (key, permitted) => {
    useUserStore.getState().setPermissions(['events.edit'])
    const { result } = renderHook(() => useHasPermission(typeof key === 'string' ? key : [...key]))
    expect(result.current).toBe(permitted)
  })

  it('clears the profile, preferences, permissions and navbar on reset', () => {
    const state = useUserStore.getState()
    state.setUser({ id: 'member' })
    state.setPreferences({ appearance: 'dark' })
    state.setPermissions(['*'])
    state.setNavbar(['event-timeline'])

    state.reset()

    expect(useUserStore.getState()).toEqual(useUserStore.getInitialState())
  })
})
