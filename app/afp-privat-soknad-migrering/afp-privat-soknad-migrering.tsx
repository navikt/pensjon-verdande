import { BodyShort, Button, Dialog, Heading, LocalAlert, VStack } from '@navikt/ds-react'
import { useState } from 'react'
import { data, Link, redirect, type ShouldRevalidateFunction, useFetcher } from 'react-router'
import { decodeBehandlingStatus } from '~/common/decode'
import { toNormalizedError } from '~/common/error'
import BehandlingerTable from '~/components/behandlinger-table/BehandlingerTable'
import { apiPost } from '~/services/api.server'
import { getBehandlinger } from '~/services/behandling.server'
import type { Route } from './+types/afp-privat-soknad-migrering'
import { finnUfullfortMigrering, MIGRERING_TYPE } from './migrering.server'

export function meta(): Route.MetaDescriptors {
  return [{ title: 'AFP privat søknadsmigrering | Verdande' }]
}

export const shouldRevalidate: ShouldRevalidateFunction = ({ actionStatus, defaultShouldRevalidate }) =>
  actionStatus === 409 || defaultShouldRevalidate

export async function loader({ request }: Route.LoaderArgs) {
  const { searchParams } = new URL(request.url)
  const page = Number(searchParams.get('page') ?? 0)
  const size = Number(searchParams.get('size') ?? 5)
  if (!Number.isSafeInteger(page) || page < 0 || !Number.isSafeInteger(size) || size < 1 || size > 100) {
    throw data({ message: 'Ugyldig sidenummer eller sidestørrelse.' }, { status: 400 })
  }
  const [behandlinger, ufullfort] = await Promise.all([
    getBehandlinger(request, {
      behandlingType: MIGRERING_TYPE,
      status: searchParams.get('status'),
      page,
      size,
      sort: searchParams.get('sort') ?? 'opprettet,desc',
    }),
    finnUfullfortMigrering(request),
  ])
  return { behandlinger, ufullfort }
}

export async function action({ request }: Route.ActionArgs) {
  const formData = await request.formData()
  if (formData.get('bekreft') !== 'start') {
    return data({ feil: 'Du må bekrefte at du vil starte hele migreringen.' }, { status: 400 })
  }
  let response: { behandlingId: number } | undefined
  try {
    response = await apiPost<{ behandlingId: number }>('/api/afpprivat/soknad/migrering/start', undefined, request)
  } catch (error) {
    if (toNormalizedError(error)?.status !== 409) throw error
    return data(
      { feil: 'En ufullført migrering finnes allerede. Åpne den eksisterende behandlingen nedenfor.' },
      { status: 409 },
    )
  }
  if (!response || !Number.isSafeInteger(response.behandlingId) || response.behandlingId <= 0) {
    throw data(
      { message: 'PEN returnerte ingen gyldig behandlings-ID. Kontroller historikken før du prøver igjen.' },
      {
        status: 502,
      },
    )
  }
  return redirect(`/behandling/${response.behandlingId}`)
}

export default function AfpPrivatSoknadMigrering({ loaderData }: Route.ComponentProps) {
  const { behandlinger, ufullfort } = loaderData
  const [open, setOpen] = useState(false)
  const fetcher = useFetcher<typeof action>()
  const busy = fetcher.state !== 'idle'

  return (
    <VStack gap="space-24">
      <Heading level="1" size="large">
        AFP privat søknadsmigrering
      </Heading>
      <BodyShort>Migreringen henter søknader om privat AFP og lagrer søknadsopplysningene i PEN.</BodyShort>
      <VStack gap="space-16" align="start">
        {fetcher.data?.feil && (
          <LocalAlert status="error">
            <LocalAlert.Header>
              <LocalAlert.Title>Migreringen ble ikke startet</LocalAlert.Title>
            </LocalAlert.Header>
            <LocalAlert.Content>{fetcher.data.feil}</LocalAlert.Content>
          </LocalAlert>
        )}
        {ufullfort && (
          <LocalAlert status="warning">
            <LocalAlert.Header>
              <LocalAlert.Title>En migrering er ikke fullført</LocalAlert.Title>
            </LocalAlert.Header>
            <LocalAlert.Content>
              <Link to={`/behandling/${ufullfort.behandlingId}`}>Åpne behandling {ufullfort.behandlingId}</Link> (
              {decodeBehandlingStatus(ufullfort.status)}). Du kan ikke starte en ny migrering før denne er fullført.
            </LocalAlert.Content>
          </LocalAlert>
        )}
        <Dialog open={open && !ufullfort} onOpenChange={setOpen}>
          <Dialog.Trigger>
            <Button type="button" disabled={!!ufullfort || busy} loading={busy}>
              Start migrering
            </Button>
          </Dialog.Trigger>
          <Dialog.Popup>
            <Dialog.Header>
              <Dialog.Title>Start hele søknadsmigreringen?</Dialog.Title>
              <Dialog.Description>
                Migreringen behandler personopplysninger og lagrer søknadsopplysninger i PEN. Du kan ikke begrense
                utvalget.
              </Dialog.Description>
            </Dialog.Header>
            <Dialog.Body>
              <fetcher.Form method="post" id="start-afp-migrering" onSubmit={() => setOpen(false)}>
                <input type="hidden" name="bekreft" value="start" />
              </fetcher.Form>
            </Dialog.Body>
            <Dialog.Footer>
              <Dialog.CloseTrigger>
                <Button type="button" variant="secondary">
                  Avbryt
                </Button>
              </Dialog.CloseTrigger>
              <Button type="submit" form="start-afp-migrering" disabled={busy}>
                Bekreft og start
              </Button>
            </Dialog.Footer>
          </Dialog.Popup>
        </Dialog>
      </VStack>
      <section aria-labelledby="migreringskjoringer">
        <Heading id="migreringskjoringer" level="2" size="medium" spacing>
          Kjøringer
        </Heading>
        <BehandlingerTable
          behandlingerResponse={behandlinger}
          inkluderFortsett={false}
          visStatusSoek
          visBehandlingTypeSoek={false}
          visAnsvarligTeamSoek={false}
        />
      </section>
    </VStack>
  )
}
