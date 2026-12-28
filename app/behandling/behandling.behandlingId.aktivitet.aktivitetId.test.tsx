import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter, Outlet, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getAktivitet, getBehandling } from '~/services/behandling.server'
import type { AktivitetDTO, BehandlingDto } from '~/types'
import Behandling, { loader } from './behandling.$behandlingId.aktivitet.$aktivitetId'

vi.mock('~/services/behandling.server', () => ({
  getAktivitet: vi.fn(),
  getBehandling: vi.fn(),
}))

vi.mock('~/services/env.server', () => ({
  env: { aldeBehandlingUrlTemplate: 'https://pensjon-alde-q2.{subdomain}.dev.nav.no/behandling/{behandlingId}' },
  isAldeLinkEnabled: true,
}))

const request = new Request('https://pensjon-verdande-q2.intern.dev.nav.no/behandling/123/aktivitet/456')
const behandling = { behandlingId: 123, type: 'FleksibelApSak', erAldeBehandling: true } as BehandlingDto
const tidspunkt = '2026-01-02T10:00:00'
const aktivitet: AktivitetDTO = {
  aktivitetId: 456,
  type: 'FleksibelApSakA406VurderSamboerAktivitet',
  typekode: 'FleksibelApSak_VurderSamboer',
  opprettet: tidspunkt,
  uuid: 'aktivitet-uuid',
  funksjonellIdentifikator: 'aktivitet-uuid',
  antallGangerKjort: 2,
  sisteAktiveringsdato: tidspunkt,
  status: 'UNDER_BEHANDLING',
  utsattTil: '3026-01-02T10:00:00',
  ventPaForegaendeAktiviteter: false,
}

async function render(
  aktivitet: AktivitetDTO,
  pathname = '/behandling/123/aktivitet/456',
  verdandeRoller: string[] = [],
) {
  vi.mocked(getAktivitet).mockResolvedValueOnce(aktivitet)
  const loaderData = await loader({
    request,
    url: new URL(request.url),
    params: { behandlingId: '123', aktivitetId: '456' },
  } as Parameters<typeof loader>[0])

  return renderToStaticMarkup(
    <MemoryRouter initialEntries={[pathname]}>
      <Routes>
        <Route element={<Outlet context={{ verdandeRoller }} />}>
          <Route
            path="*"
            element={
              <Behandling
                {...({
                  loaderData: { ...loaderData, nowIso: '2026-01-02T12:00:00Z' },
                } as Parameters<typeof Behandling>[0])}
              />
            }
          />
        </Route>
      </Routes>
    </MemoryRouter>,
  )
}

describe('Alde-status på aktivitetssiden', () => {
  beforeEach(() => {
    vi.mocked(getBehandling).mockResolvedValue(behandling)
  })

  it('viser valideringsfeil og lenker til Alde-aktiviteten uten å vise den interne ventedatoen', async () => {
    const html = await render({
      ...aktivitet,
      aldeStatus: {
        state: 'MANUELL_BEHANDLING',
        harValideringsfeil: true,
      },
      aldeMetadata: { friendlyName: 'Vurder samboer', handlerName: 'vurder-samboer' },
      sisteKjoring: {
        behandlingKjoringId: 789,
        startet: '2026-01-02T10:00:00+01:00',
        avsluttet: '2026-01-02T10:00:00+01:00',
        feilet: true,
      },
    })

    expect(html).toContain('Aktivitetsstatus')
    expect(html).toContain('Alde-tilstand')
    expect(html).toContain('Vurderingen feilet i validering.')
    expect(html).toContain('Kjøringen feilet')
    expect(html).toContain('Tid siden siste registrerte kjøring')
    expect(html).toContain('>3 t<')
    expect(html).toContain('href="https://pensjon-alde-q2.intern.dev.nav.no/behandling/123/aktivitet/456"')
    expect(html).toContain('target="_blank"')
    expect(html).toContain('Åpne i Alde')
    expect(html).toContain('>Alde-grunnlag<')
    expect(html).toContain('>Alde-vurdering<')
    expect(html).not.toContain('3026')
  })

  it('viser reell utsettelse ved venting på grunnlag, uten lenke for en bakgrunnsaktivitet', async () => {
    const html = await render({
      ...aktivitet,
      utsattTil: '2026-01-03T10:00:00',
      aldeStatus: { state: 'AVVENTER_GRUNNLAG', harValideringsfeil: false },
      aldeMetadata: { friendlyName: 'Vurder samboer', handlerName: null },
    })

    expect(html).toContain('Venter på grunnlag.')
    expect(html).toContain('Utsatt til')
    expect(html).toContain('Ingen registrert kjøring')
    expect(html).not.toContain('Åpne i Alde')
  })

  it('viser lagret typekode og ingen registrert kjøring når kjøringsraden mangler', async () => {
    const html = await render(aktivitet)

    expect(html).toContain('>FleksibelApSak_VurderSamboer<')
    expect(html).toContain('Ingen registrert kjøring')
    expect(html).not.toContain('Alde-tilstand')
    expect(html).not.toContain('Åpne i Alde')
    expect(html).not.toContain('>Alde-grunnlag<')
    expect(html).not.toContain('>Alde-vurdering<')
  })

  it('viser starttidspunktet for siste registrerte kjøring uten logglenke og uten Alde-status', async () => {
    const html = await render({
      ...aktivitet,
      sisteKjoring: {
        behandlingKjoringId: 789,
        startet: '2026-01-02T10:15:30+01:00',
        avsluttet: '2026-01-02T10:15:32+01:00',
        feilet: false,
      },
    })

    expect(html).toContain('Siste registrerte kjøring')
    expect(html).toContain('10:15:30')
    expect(html).not.toContain('href="/behandling/123/kjoring/789/logs"')
  })

  it('velger kjøringsfanen også for en ukjent aktivitet', async () => {
    const html = await render(
      { ...aktivitet, type: 'Alde_UkjentAktivitet', typekode: 'Alde_UkjentAktivitet', erUkjentAktivitetstype: true },
      '/behandling/123/aktivitet/456/kjoringer',
    )
    expect(html).toMatch(/<button[^>]*aria-selected="true"[^>]*>(?:(?!<\/button>).)*>Kjøringer</s)
  })

  it('viser begge Alde-navnene uavhengig av Alde-tilstand, og utelater et manglende handlernavn', async () => {
    const medHandler = await render({
      ...aktivitet,
      aldeMetadata: { friendlyName: 'Vurder samboer', handlerName: 'vurder-samboer' },
    })
    expect(medHandler).toContain('Visningsnavn i Alde')
    expect(medHandler).toContain('Vurder samboer')
    expect(medHandler).toContain('<code>vurder-samboer</code>')
    expect(medHandler).not.toContain('Åpne i Alde')

    const utenHandler = await render({ ...aktivitet, aldeMetadata: { friendlyName: 'Klargjør for attestering' } })
    expect(utenHandler).toContain('Klargjør for attestering')
    expect(utenHandler).not.toContain('Handlernavn i Alde')
  })

  it('viser oppgaver og brev til alle lesere, men revisjonsloggen bare til administratorer', async () => {
    const leser = await render(aktivitet)
    expect(leser).toContain('>Manuelle oppgaver<')
    expect(leser).toContain('>Brevbestillinger<')
    expect(leser).not.toContain('>Revisjonslogg<')

    const admin = await render(aktivitet, '/behandling/123/aktivitet/456/oversikt/audit', ['VERDANDE_ADMIN'])
    expect(admin).toMatch(/<button[^>]*aria-selected="true"[^>]*>(?:(?!<\/button>).)*>Revisjonslogg</s)
  })
})
