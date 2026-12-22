import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { stripDataSuffix } from '~/common/utils'

vi.mock('~/services/auth.server', () => ({
  requireAccessToken: vi.fn().mockResolvedValue('test-token'),
}))

vi.mock('~/services/env.server', () => ({
  env: { penUrl: 'http://pen-test' },
  isDevelopment: false,
}))

const { loader, action } = await import('./opptjening.arlig.omregning')
const { loader: utplukketSakerLoader } = await import('./utplukketsaker')

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

// I React Router 8 er `request.url` den rå, inngående URL-en (kan ha et internt `.data`-suffiks for
// client-side data-requests), mens loader-/action-argumentenes `url` alltid er normalisert av rammeverket.
// Vi simulerer den normaliseringen her med samme helper som brukes i runtime (auth.server.ts).
function normalizedUrl(request: Request) {
  const url = new URL(request.url)
  url.pathname = stripDataSuffix(url.pathname)
  return url
}

const loaderArgs = (request: Request) =>
  ({
    request,
    params: {},
    context: {},
    pattern: '/opptjening/arlig/omregning',
    url: normalizedUrl(request),
  }) as Parameters<typeof loader>[0]

const actionArgs = (request: Request) =>
  ({
    request,
    params: {},
    context: {},
    pattern: '/opptjening/arlig/omregning',
    url: normalizedUrl(request),
  }) as Parameters<typeof action>[0]

describe('opptjening.arlig.omregning loader', () => {
  let fetchSpy: ReturnType<typeof vi.fn>

  beforeEach(() => {
    fetchSpy = vi.fn()
    vi.stubGlobal('fetch', fetchSpy)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('henter bare ekskluderte saker', async () => {
    fetchSpy.mockResolvedValueOnce(jsonResponse({ ekskluderteSaker: [{ sakId: '123', kommentar: 'test' }] }))

    const request = new Request('http://localhost/opptjening/arlig/omregning')
    const result = await loader(loaderArgs(request))

    expect(fetchSpy).toHaveBeenCalledOnce()
    const [url, init] = fetchSpy.mock.calls[0]
    expect(url).toBe('http://pen-test/api/opptjening/eksludertesaker')
    expect(init.headers).toMatchObject({ Authorization: 'Bearer test-token' })
    expect(init.signal).toBeInstanceOf(AbortSignal)
    expect(result.ekskluderteSaker).toEqual([{ sakId: '123', kommentar: 'test' }])
  })

  it('henter utplukkede saker fra ressursruten', async () => {
    const utplukketSaker = [{ sakId: '456', grunnlagType: 'INN_LON' }]
    fetchSpy.mockResolvedValueOnce(jsonResponse({ utplukketSaker }))

    const pattern = '/opptjening/arlig/omregning/utplukketsaker'
    const request = new Request(`http://localhost${pattern}`)
    const result = await utplukketSakerLoader({ ...loaderArgs(request), pattern })

    expect(fetchSpy).toHaveBeenCalledExactlyOnceWith(
      'http://pen-test/api/opptjening/utplukketsaker',
      expect.objectContaining({
        method: 'GET',
        headers: expect.objectContaining({ Authorization: 'Bearer test-token' }),
      }),
    )
    expect(result).toEqual({ utplukketSaker })
  })

  it('returnerer feil som data når utplukket ikke kan hentes', async () => {
    fetchSpy.mockResolvedValueOnce(jsonResponse({ detail: 'Ruten finnes ikke' }, 404))

    const pattern = '/opptjening/arlig/omregning/utplukketsaker'
    const request = new Request(`http://localhost${pattern}`)
    const result = await utplukketSakerLoader({ ...loaderArgs(request), pattern })

    expect(result).toMatchObject({
      data: { feil: 'Kunne ikke hente utplukkede saker.' },
      init: { status: 404 },
    })
  })
})

describe('opptjening.arlig.omregning action', () => {
  let fetchSpy: ReturnType<typeof vi.fn>

  beforeEach(() => {
    fetchSpy = vi.fn()
    vi.stubGlobal('fetch', fetchSpy)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('kjoerUttrekk oppretter uttrekk og redirecter', async () => {
    fetchSpy.mockResolvedValueOnce(jsonResponse({ behandlingId: 100 }))

    const formData = new FormData()
    formData.set('action', 'KJOER_UTTREKK')

    const request = new Request('http://localhost/opptjening/arlig/omregning', { method: 'POST', body: formData })
    const result = (await action(actionArgs(request))) as Response

    expect(fetchSpy).toHaveBeenCalledOnce()
    const [url, init] = fetchSpy.mock.calls[0]
    expect(url).toBe('http://pen-test/api/opptjening/arliguttrekk/opprett')
    expect(init.method).toBe('POST')
    expect(init.signal).toBeInstanceOf(AbortSignal)
    expect(result.status).toBe(302)
  })

  it.each([
    ['false', '/api/opptjening/arligendring/opprett'],
    ['true', '/api/opptjening/utplukketsaker/opprett'],
  ])('kjoerOmregning med begrensetUtplukk=%s sender opptjeningsar til %s', async (begrensetUtplukk, endepunkt) => {
    fetchSpy.mockResolvedValueOnce(jsonResponse({ behandlingId: 200 }))

    const formData = new FormData()
    formData.set('action', 'KJOER_OMREGNING')
    formData.set('opptjeningsar', '2025')
    formData.set('begrensetUtplukk', begrensetUtplukk)

    const request = new Request('http://localhost/opptjening/arlig/omregning', { method: 'POST', body: formData })
    const result = (await action(actionArgs(request))) as Response

    expect(fetchSpy).toHaveBeenCalledOnce()
    const [url, init] = fetchSpy.mock.calls[0]
    expect(url).toBe(`http://pen-test${endepunkt}`)
    expect(init.method).toBe('POST')
    expect(init.signal).toBeInstanceOf(AbortSignal)
    const sentBody = JSON.parse(init.body)
    expect(sentBody).toEqual({ opptjeningsar: 2025 })
    expect(result.status).toBe(302)
    expect(result.headers.get('Location')).toBe('/behandling/200')
  })

  it.each([
    { tilfelle: 'mangler', valg: [] },
    { tilfelle: 'er ugyldig', valg: ['ja'] },
    { tilfelle: 'er sendt flere ganger', valg: ['true', 'false'] },
  ])('avviser omregning uten backendkall når begrensetUtplukk $tilfelle', async ({ valg }) => {
    const formData = new FormData()
    formData.set('action', 'KJOER_OMREGNING')
    formData.set('opptjeningsar', '2025')
    for (const verdi of valg) formData.append('begrensetUtplukk', verdi)

    const request = new Request('http://localhost/opptjening/arlig/omregning', { method: 'POST', body: formData })

    await expect(action(actionArgs(request))).rejects.toMatchObject({ status: 400 })
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('ekskluderSaker sender sakIder og kommentar', async () => {
    fetchSpy.mockResolvedValueOnce(new Response(null, { status: 200 }))

    const formData = new FormData()
    formData.set('action', 'EKSKLUDER_SAKER')
    formData.set('ekskluderteSakIderText', '100\n200\n300')
    formData.set('kommentar', 'Testkommentar')

    const request = new Request('http://localhost/opptjening/arlig/omregning', { method: 'POST', body: formData })
    const result = (await action(actionArgs(request))) as Response

    expect(fetchSpy).toHaveBeenCalledOnce()
    const [url, init] = fetchSpy.mock.calls[0]
    expect(url).toBe('http://pen-test/api/opptjening/eksludertesaker/leggTil')
    expect(init.method).toBe('POST')
    expect(init.signal).toBeInstanceOf(AbortSignal)
    const sentBody = JSON.parse(init.body)
    expect(sentBody).toEqual({ sakIder: ['100', '200', '300'], kommentar: 'Testkommentar' })
    expect(result.status).toBe(302)
  })

  it('ekskluderSaker redirecter til normalisert url selv om request.url har .data-suffiks', async () => {
    fetchSpy.mockResolvedValueOnce(new Response(null, { status: 200 }))

    const formData = new FormData()
    formData.set('action', 'EKSKLUDER_SAKER')
    formData.set('ekskluderteSakIderText', '100')

    // Simulerer en client-side data-request, der React Router legger til .data på request.url.
    const request = new Request('http://localhost/opptjening/arlig/omregning.data', { method: 'POST', body: formData })
    const result = (await action(actionArgs(request))) as Response

    expect(result.status).toBe(302)
    expect(result.headers.get('Location')).toBe('/opptjening/arlig/omregning')
  })

  it('oppdaterSisteGyldigeOpptjeningsaar returnerer melding', async () => {
    fetchSpy.mockResolvedValueOnce(new Response(null, { status: 200 }))

    const formData = new FormData()
    formData.set('action', 'OPPDATER_SISTE_GYLDIGE_OPPTJENINGSAAR')
    formData.set('oppdaterOpptjeningsaar', '2025')

    const request = new Request('http://localhost/opptjening/arlig/omregning', { method: 'POST', body: formData })
    const result = await action(actionArgs(request))

    expect(fetchSpy).toHaveBeenCalledOnce()
    const [url] = fetchSpy.mock.calls[0]
    expect(url).toBe('http://pen-test/api/opptjening/opptjeningsaar/oppdater?opptjeningsar=2025')

    const parsed = JSON.parse(result as string)
    expect(parsed.melding).toContain('2025')
    expect(parsed.action).toBe('OPPDATER_SISTE_GYLDIGE_OPPTJENINGSAAR')
  })

  it('oppdaterSisteOmsorgGodskrivingsaar returnerer melding', async () => {
    fetchSpy.mockResolvedValueOnce(new Response(null, { status: 200 }))

    const formData = new FormData()
    formData.set('action', 'OPPDATER_GODSKRIVINGSAAR')
    formData.set('oppdaterOmsorgGodskrivingsaar', '2024')

    const request = new Request('http://localhost/opptjening/arlig/omregning', { method: 'POST', body: formData })
    const result = await action(actionArgs(request))

    expect(fetchSpy).toHaveBeenCalledOnce()
    const [url] = fetchSpy.mock.calls[0]
    expect(url).toContain('/api/opptjening/omsorggodskrivingsaar/oppdater?godskrivingsaar=2024')

    const parsed = JSON.parse(result as string)
    expect(parsed.melding).toContain('2024')
    expect(parsed.action).toBe('OPPDATER_GODSKRIVINGSAAR')
  })
})
