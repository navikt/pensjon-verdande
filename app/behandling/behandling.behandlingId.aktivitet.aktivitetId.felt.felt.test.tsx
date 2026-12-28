// @vitest-environment jsdom
import { act, fireEvent, render as renderClient, screen, waitFor } from '@testing-library/react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createMemoryRouter, data, Outlet, RouterProvider, useLoaderData } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiGet, apiGetRawStringOrUndefined, apiPost } from '~/services/api.server'
import Felt, { action, loader, shouldRevalidate } from './behandling.$behandlingId.aktivitet.$aktivitetId.felt.$felt'

vi.mock('~/services/api.server', () => ({
  apiGet: vi.fn(),
  apiGetRawStringOrUndefined: vi.fn(),
  apiPost: vi.fn(),
}))

const aktivitetPath = '/behandling/123/aktivitet/456'
const vurderingApiPath = `/api${aktivitetPath}/alde/vurdering`
const params = { behandlingId: '123', aktivitetId: '456', felt: 'alde-vurdering' }
const feltPath = `${aktivitetPath}/felt/alde-vurdering`
const url = `http://localhost${feltPath}`

function lagInnsynsrouter() {
  return createMemoryRouter(
    [
      {
        id: 'felt',
        path: '/behandling/:behandlingId/aktivitet/:aktivitetId/felt/:felt',
        loader: (args) => loader(args as Parameters<typeof loader>[0]),
        action: (args) => action(args as Parameters<typeof action>[0]),
        shouldRevalidate,
        Component: () => <Felt {...({ params, loaderData: useLoaderData() } as Parameters<typeof Felt>[0])} />,
      },
    ],
    {
      initialEntries: [feltPath],
      hydrationData: { loaderData: { felt: { felt: 'vurdering', innsyn: null } } },
    },
  )
}

function sendBegrunnelse() {
  const begrunnelse = screen.getByLabelText('Begrunnelse')
  fireEvent.change(begrunnelse, { target: { value: 'Kontrollerer vurderingen' } })
  const form = begrunnelse.closest('form')
  if (!form) throw new Error('Mangler begrunnelsesskjema')
  fireEvent.submit(form)
}

async function render(felt = params.felt) {
  const feltParams = { ...params, felt }
  const request = new Request(`http://localhost${aktivitetPath}/felt/${felt}`)
  const loaderData = await loader({ request, params: feltParams } as Parameters<typeof loader>[0])
  const props = { loaderData, params: feltParams } as Parameters<typeof Felt>[0]
  const router = createMemoryRouter([
    {
      element: (
        <>
          <nav>Aktivitetsfaner</nav>
          <Outlet />
        </>
      ),
      children: [{ path: '/', element: <Felt {...props} /> }],
    },
  ])
  return renderToStaticMarkup(<RouterProvider router={router} />)
}

describe('Alde-innsyn for en aktivitet', () => {
  beforeEach(() => vi.resetAllMocks())

  it.each(['grunnlag', 'vurdering', 'alde-ukjent'])('avviser ukjent rutefelt %s før kall til PEN', async (felt) => {
    const request = new Request(`http://localhost${aktivitetPath}/felt/${felt}`, { method: 'POST' })
    const args = { request, params: { ...params, felt } }

    await expect(loader(args as Parameters<typeof loader>[0])).rejects.toThrow(`Ukjent felt '${felt}'`)
    await expect(action(args as Parameters<typeof action>[0])).rejects.toMatchObject({ status: 404 })
    expect(apiGet).not.toHaveBeenCalled()
    expect(apiGetRawStringOrUndefined).not.toHaveBeenCalled()
    expect(apiPost).not.toHaveBeenCalled()
  })

  it('ber om begrunnelse ved 422 og viser 403 i fanen uten å skjule navigasjonen', async () => {
    vi.mocked(apiGet).mockRejectedValueOnce(data({ status: 422 }, { status: 422 }))
    const html = await render()
    expect(html).toContain('Oppgi begrunnelse')
    expect(html).not.toContain('Begrunnelse for vurderingen')

    vi.mocked(apiGet).mockRejectedValueOnce(data({ status: 403 }, { status: 403 }))
    const avslag = await render()
    expect(avslag).toContain('Aktivitetsfaner')
    expect(avslag).toContain('Du har ikke tilgang til å se Alde-vurdering')
    expect(avslag).not.toContain('Oppgi begrunnelse')
  })

  it('returnerer tilgangsavslag til fanen dersom tilgangen er fjernet før innsending', async () => {
    vi.mocked(apiPost).mockRejectedValueOnce(data({ status: 403 }, { status: 403 }))
    const request = new Request(url, {
      method: 'POST',
      body: new URLSearchParams({ begrunnelse: 'Kontrollerer vurderingen' }),
    })
    await expect(action({ request, params } as Parameters<typeof action>[0])).resolves.toMatchObject({
      data: { avvist: true },
      init: { status: 403 },
    })
  })

  it.each([true, false])('erstatter gammelt POST-avslag ved ny innsynsstatus (har data: %s)', async (harData) => {
    vi.mocked(apiPost).mockRejectedValueOnce(data({ status: 403 }, { status: 403 }))
    if (harData) {
      vi.mocked(apiGet).mockResolvedValueOnce({ data: { resultat: 'Oppdatert vurdering' } })
    } else {
      vi.mocked(apiGet).mockRejectedValueOnce(data({ status: 422 }, { status: 422 }))
    }
    const router = lagInnsynsrouter()
    const view = renderClient(<RouterProvider router={router} />)
    try {
      sendBegrunnelse()
      const avslag = 'Du har ikke tilgang til å se Alde-vurdering for denne aktiviteten.'
      await screen.findByText(avslag)

      await act(async () => router.revalidate())

      expect(screen.queryByText(avslag)).toBeNull()
      if (harData) {
        expect(screen.getByText(/Oppdatert vurdering/)).toBeTruthy()
      } else {
        vi.mocked(apiPost).mockResolvedValueOnce({ data: { resultat: 'Vurdering fra POST' } })
        sendBegrunnelse()
        await screen.findByText(/Vurdering fra POST/)
        expect(apiGet).toHaveBeenCalledOnce()
      }
    } finally {
      view.unmount()
      router.dispose()
    }
  })

  it.each([422, 403])('håndterer loader-status %s som kommer mens POST pågår', async (status) => {
    const resultat = { data: 'Vurderingen etter innsending' }
    let fullforInnsending!: () => void
    const innsending = new Promise<typeof resultat>((resolve) => {
      fullforInnsending = () => resolve(resultat)
    })
    vi.mocked(apiPost).mockReturnValueOnce(innsending)
    vi.mocked(apiGet).mockRejectedValueOnce(data({ status }, { status })).mockResolvedValueOnce(resultat)
    const router = lagInnsynsrouter()
    const view = renderClient(<RouterProvider router={router} />)
    try {
      sendBegrunnelse()
      await waitFor(() => expect(apiPost).toHaveBeenCalledOnce())
      await act(async () => router.revalidate())
      expect(apiGet).toHaveBeenCalledOnce()

      await act(async () => fullforInnsending())

      if (status === 422) {
        await screen.findByText(/Vurderingen etter innsending/)
        expect(apiGet).toHaveBeenCalledTimes(2)
      } else {
        expect(screen.getByText(/Du har ikke tilgang/)).toBeTruthy()
        expect(screen.queryByText(/Vurderingen etter innsending/)).toBeNull()
        expect(apiGet).toHaveBeenCalledOnce()
      }
    } finally {
      view.unmount()
      router.dispose()
    }
  })

  it('sender bare gyldig begrunnelse til riktig felt', async () => {
    const oppgiBegrunnelse = (begrunnelse: string) => {
      const request = new Request(url, { method: 'POST', body: new URLSearchParams({ begrunnelse }) })
      return action({ request, params } as Parameters<typeof action>[0])
    }

    const avslag = await oppgiBegrunnelse('kort')
    expect('errors' in avslag && avslag.errors?.fieldErrors.begrunnelse).toBeTruthy()
    expect(apiPost).not.toHaveBeenCalled()
    vi.mocked(apiPost).mockResolvedValueOnce({ data: null })
    await oppgiBegrunnelse('  Kontrollerer vurderingen  ')
    expect(apiPost).toHaveBeenCalledWith(
      vurderingApiPath,
      { begrunnelse: 'Kontrollerer vurderingen' },
      expect.any(Request),
    )
  })

  it('bruker POST-resultatet uten et nytt innsynskall og tillater senere revalidering', async () => {
    const aldeInnsyn = { data: { resultat: false } }
    vi.mocked(apiPost).mockResolvedValueOnce(aldeInnsyn)
    vi.mocked(apiGet).mockResolvedValueOnce(aldeInnsyn)
    const router = lagInnsynsrouter()
    const mottattResultat = vi.fn()
    const unsubscribe = router.subscribe(({ fetchers }) => {
      const resultat = fetchers.get('innsyn')?.data
      if (resultat !== undefined) mottattResultat(resultat)
    })
    try {
      const formData = new FormData()
      formData.set('begrunnelse', 'Kontrollerer vurderingen')
      router.getFetcher('innsyn')
      await router.fetch('innsyn', 'felt', feltPath, { formMethod: 'POST', formData })

      expect(apiPost).toHaveBeenCalledOnce()
      expect(apiGet).not.toHaveBeenCalled()
      expect(mottattResultat).toHaveBeenCalledWith({ aldeInnsyn })

      await router.revalidate()
      expect(apiGet).toHaveBeenCalledOnce()
    } finally {
      unsubscribe()
      router.dispose()
    }
  })

  it('viser vurderingsmetadata, saksbehandlerens begrunnelse og innrykket JSON etter innsyn', async () => {
    vi.mocked(apiGet).mockResolvedValueOnce({
      vurderingstidspunkt: '2026-01-02T10:00:00',
      vurdertAv: 'Z000001',
      vurdertManuelt: false,
      vurderingErUtkast: true,
      begrunnelse: 'Saksbehandlerens første avsnitt.\n\nEt nytt avsnitt.',
      data: { resultat: false },
    })
    const html = await render()
    for (const text of ['Vurderingstidspunkt', 'Z000001', 'Vurdert manuelt', '>Nei<', 'Vurdering er utkast', '>Ja<']) {
      expect(html).toContain(text)
    }
    expect(html).toContain('<pre>{\n  &quot;resultat&quot;: false\n}</pre>')
    expect(html).toContain('Begrunnelse for vurderingen')
    expect(html).toContain('Saksbehandlerens første avsnitt.\n\nEt nytt avsnitt.')
    expect(html).not.toContain('Valideringsfeil')
    expect(html).not.toContain('Oppgi begrunnelse')
    expect(apiGetRawStringOrUndefined).not.toHaveBeenCalled()
    expect(apiGet).toHaveBeenCalledWith(vurderingApiPath, expect.any(Request))
  })

  it('viser alle valideringsfeil, inkludert duplikater, også uten lagrede vurderingsdata', async () => {
    const feltfeil = { melding: 'Datoen mangler', felt: 'perioder[2].fom' }
    vi.mocked(apiGet).mockResolvedValueOnce({
      data: null,
      validering: { feil: [feltfeil, { melding: 'Vurderingen er ufullstendig' }, feltfeil] },
    })
    const html = await render()
    expect(html).toContain('Valideringsfeil')
    expect(html).toContain('<code>perioder[2].fom: </code>Datoen mangler')
    expect(html.match(/Datoen mangler/g)).toHaveLength(2)
    expect(html).toContain('Vurderingen er ufullstendig')
    expect(html).toContain('Ingen lagrede data.')
  })

  it('viser grunnlagets metadata selv om JSON-data mangler', async () => {
    vi.mocked(apiGet).mockResolvedValueOnce({ grunnlagInnhentet: '2026-01-02T10:00:00', data: null })
    const html = await render('alde-grunnlag')
    expect(html).toContain('Grunnlag innhentet')
    expect(html).toContain('Ingen lagrede data.')
    expect(html).not.toContain('Vurderingstidspunkt')
    expect(apiGet).toHaveBeenCalledWith(`/api${aktivitetPath}/alde/grunnlag`, expect.any(Request))
  })
})
