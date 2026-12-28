import { describe, expect, it, vi } from 'vitest'

vi.mock('~/services/auth.server', () => ({
  requireAccessToken: vi.fn().mockResolvedValue('test-token'),
}))

vi.mock('~/services/env.server', () => ({
  env: { penUrl: 'http://pen-test', aldeBehandlingUrlTemplate: '', psakSakUrlTemplate: '' },
  isAldeLinkEnabled: false,
  isDevelopment: false,
}))

const mockGetBehandling = vi.fn()

vi.mock('~/services/behandling.server', () => ({
  getBehandling: mockGetBehandling,
}))

const mockApiGet = vi.fn()

vi.mock('~/services/api.server', () => ({
  apiGet: mockApiGet,
}))

const { loader } = await import('./behandling.$behandlingId._index')
const { loader: aktivitetKjoringerLoader } = await import('./behandling.$behandlingId.aktivitet.$aktivitetId.kjoringer')
const { loader: aktivitetOversiktLoader } = await import(
  './behandling.$behandlingId.aktivitet.$aktivitetId.oversikt.$oversikt'
)

const loaderArgs = (url: string) =>
  ({
    request: new Request(url),
    url: new URL(url),
    params: { behandlingId: '123' },
    context: {},
    pattern: '/behandling/:behandlingId',
  }) as Parameters<typeof loader>[0]

describe('behandling kjøringer loader', () => {
  it('laster kjøringer med default paginering', async () => {
    mockGetBehandling.mockResolvedValueOnce({ behandlingId: 123, erAldeBehandling: false })
    mockApiGet.mockResolvedValueOnce({ content: [], totalPages: 0, number: 0 })

    await loader(loaderArgs('http://localhost/behandling/123'))

    expect(mockApiGet).toHaveBeenCalledWith(
      '/api/behandling/123/kjoringer?page=0&size=100&sort=startet%2Cdesc',
      expect.any(Request),
    )
  })

  describe('aktivitetsoversikter', () => {
    it.each(['manuelleOppgaver', 'brevbestillinger', 'audit'])(
      'henter %s bare for aktiviteten i stien',
      async (oversikt) => {
        const request = new Request(
          `http://localhost/behandling/123/aktivitet/456/oversikt/${oversikt}?page=1&aktivitetId=789&behandlingId=999`,
        )
        const side = { content: [], totalElements: 0, totalPages: 0, number: 1 }
        mockApiGet.mockResolvedValueOnce(side)

        await expect(
          aktivitetOversiktLoader({
            request,
            url: new URL(request.url),
            params: { behandlingId: '123', aktivitetId: '456', oversikt },
          } as Parameters<typeof aktivitetOversiktLoader>[0]),
        ).resolves.toEqual({ oversikt, side })
        expect(mockApiGet).toHaveBeenLastCalledWith(`/api/behandling/123/aktiviteter/456/${oversikt}?page=1`, request)
      },
    )
  })

  it('videresender page og size fra URL', async () => {
    mockGetBehandling.mockResolvedValueOnce({ behandlingId: 123, erAldeBehandling: false })
    mockApiGet.mockResolvedValueOnce({ content: [], totalPages: 0, number: 0 })

    await loader(loaderArgs('http://localhost/behandling/123?page=2&size=50'))

    expect(mockApiGet).toHaveBeenCalledWith(
      '/api/behandling/123/kjoringer?page=2&size=50&sort=startet%2Cdesc',
      expect.any(Request),
    )
  })

  it('videresender sort fra URL', async () => {
    mockGetBehandling.mockResolvedValueOnce({ behandlingId: 123, erAldeBehandling: false })
    mockApiGet.mockResolvedValueOnce({ content: [], totalPages: 0, number: 0 })

    await loader(loaderArgs('http://localhost/behandling/123?sortKey=startet&sortDir=descending'))

    expect(mockApiGet).toHaveBeenCalledWith(
      '/api/behandling/123/kjoringer?page=0&size=100&sort=startet%2Cdesc',
      expect.any(Request),
    )
  })

  it('laster en sortert side fra endepunktet for den valgte aktiviteten', async () => {
    const url = new URL(
      'http://localhost/behandling/123/aktivitet/456/kjoringer?page=1&size=50&sortKey=feilmelding&sortDir=ascending',
    )
    const request = new Request('http://localhost/behandling/123/aktivitet/456/kjoringer.data?page=2')
    const side = { content: [], totalElements: 0, totalPages: 0, number: 1 }
    mockApiGet.mockResolvedValueOnce(side)

    await expect(
      aktivitetKjoringerLoader({
        request,
        url,
        params: { behandlingId: '123', aktivitetId: '456' },
      } as Parameters<typeof aktivitetKjoringerLoader>[0]),
    ).resolves.toEqual(side)
    expect(mockApiGet).toHaveBeenLastCalledWith(
      '/api/behandling/123/aktiviteter/456/kjoringer?page=1&size=50&sort=feilmelding%2Casc',
      request,
    )
  })
})
