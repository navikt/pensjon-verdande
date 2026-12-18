import { data } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { apiPost } from '~/services/api.server'
import { getBehandlinger } from '~/services/behandling.server'
import { mockBehandlingDto, mockBehandlingerPage } from '../../.storybook/mocks/data'
import { action, loader, shouldRevalidate } from './afp-privat-soknad-migrering'
import { finnUfullfortMigrering, MIGRERING_TYPE } from './migrering.server'

vi.mock('~/services/api.server', () => ({ apiPost: vi.fn() }))
vi.mock('~/services/behandling.server', () => ({ getBehandlinger: vi.fn() }))

const request = (confirmed = true) => {
  const body = new FormData()
  if (confirmed) body.set('bekreft', 'start')
  return new Request('http://localhost/afp-privat-soknad-migrering', { method: 'POST', body })
}
const actionArgs = (req: Request) =>
  ({ request: req, params: {}, context: {}, pattern: '/afp-privat-soknad-migrering' }) as Parameters<typeof action>[0]
const loaderArgs = (url = 'http://localhost/afp-privat-soknad-migrering') =>
  ({ ...actionArgs(new Request(url)) }) as Parameters<typeof loader>[0]

afterEach(() => vi.resetAllMocks())

describe('oppstart av AFP-migrering', () => {
  it('starter uten request-body og videresender til behandlingen', async () => {
    vi.mocked(apiPost).mockResolvedValue({ behandlingId: 99 })
    const req = request()
    const result = await action(actionArgs(req))
    expect(apiPost).toHaveBeenCalledWith('/api/afpprivat/soknad/migrering/start', undefined, req)
    expect(result).toBeInstanceOf(Response)
    if (!(result instanceof Response)) throw new Error('Forventet redirect')
    expect(result.headers.get('Location')).toBe('/behandling/99')
  })

  it('krever bekreftelse før oppstart', async () => {
    expect(await action(actionArgs(request(false)))).toMatchObject({ init: { status: 400 } })
    expect(apiPost).not.toHaveBeenCalled()
  })

  it('viser konflikt lokalt og revaliderer historikken', async () => {
    vi.mocked(apiPost).mockRejectedValue(data({ status: 409 }, { status: 409 }))
    const result = await action(actionArgs(request()))
    expect(result).toMatchObject({ init: { status: 409 } })
    expect(
      shouldRevalidate({
        actionStatus: 409,
        defaultShouldRevalidate: false,
      } as Parameters<typeof shouldRevalidate>[0]),
    ).toBe(true)
  })

  it.each([403, 500, 504])('lar HTTP %s gå til eksisterende feilvisning', async (status) => {
    const error = data({ status }, { status })
    vi.mocked(apiPost).mockRejectedValue(error)
    await expect(action(actionArgs(request()))).rejects.toBe(error)
  })

  it.each([undefined, { behandlingId: 0 }, { behandlingId: -1 }])(
    'avviser ugyldig oppstartsrespons %s',
    async (response) => {
      vi.mocked(apiPost).mockResolvedValue(response)
      await expect(action(actionArgs(request()))).rejects.toMatchObject({ init: { status: 502 } })
    },
  )
})

describe('migreringshistorikk', () => {
  it('bruker fast behandlingstype og holder sperren uavhengig av valgt side', async () => {
    const ufullfort = mockBehandlingDto({ status: 'STOPPET' })
    vi.mocked(getBehandlinger).mockImplementation(async (_request, options) =>
      mockBehandlingerPage(options.size === 100 ? [ufullfort] : []),
    )
    const result = await loader(loaderArgs('http://localhost/afp-privat-soknad-migrering?page=3&status=FULLFORT'))
    expect(result.ufullfort).toEqual(ufullfort)
    expect(getBehandlinger).toHaveBeenCalledWith(expect.any(Request), {
      behandlingType: MIGRERING_TYPE,
      status: 'FULLFORT',
      page: 3,
      size: 5,
      sort: 'opprettet,desc',
    })
  })

  it('søker videre etter eldre ufullførte kjøringer', async () => {
    const ufullfort = mockBehandlingDto({ status: 'DEBUG' })
    vi.mocked(getBehandlinger)
      .mockResolvedValueOnce(mockBehandlingerPage([mockBehandlingDto({ status: 'FULLFORT' })], { last: false }))
      .mockResolvedValueOnce(mockBehandlingerPage([ufullfort], { last: true }))
    expect(await finnUfullfortMigrering(new Request('http://localhost'))).toEqual(ufullfort)
    expect(getBehandlinger).toHaveBeenLastCalledWith(expect.any(Request), {
      behandlingType: MIGRERING_TYPE,
      page: 1,
      size: 100,
      sort: 'opprettet,desc',
    })
  })

  it('tillater ny start når alle kjøringer er fullført', async () => {
    vi.mocked(getBehandlinger).mockResolvedValue(
      mockBehandlingerPage([mockBehandlingDto({ status: 'FULLFORT' })], { last: true }),
    )
    expect(await finnUfullfortMigrering(new Request('http://localhost'))).toBeNull()
  })

  it('skjuler ikke feil ved henting av historikk', async () => {
    const error = new Error('PEN er utilgjengelig')
    vi.mocked(getBehandlinger).mockRejectedValue(error)
    await expect(loader(loaderArgs())).rejects.toBe(error)
  })

  it.each(['page=-1', 'page=abc', 'size=0', 'size=101'])('avviser ugyldig paginering: %s', async (query) => {
    await expect(loader(loaderArgs(`http://localhost/afp-privat-soknad-migrering?${query}`))).rejects.toMatchObject({
      init: { status: 400 },
    })
    expect(getBehandlinger).not.toHaveBeenCalled()
  })
})
