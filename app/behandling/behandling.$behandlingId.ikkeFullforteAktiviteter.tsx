import { Alert, Skeleton } from '@navikt/ds-react'
import { Suspense } from 'react'
import { Await, useRouteLoaderData } from 'react-router'
import invariant from 'tiny-invariant'
import IkkeFullforteAktiviteter from '~/components/behandling/IkkeFullforteAktiviteter'
import { getIkkeFullforteAktiviteter } from '~/services/behandling.server'
import type { Route } from './+types/behandling.$behandlingId.ikkeFullforteAktiviteter'
import type { loader as behandlingLoader } from './behandling.$behandlingId'

export const loader = async ({ params, request }: Route.LoaderArgs) => {
  invariant(params.behandlingId, 'Missing behandlingId param')

  const ikkeFullforteAktiviteter = getIkkeFullforteAktiviteter(request, +params.behandlingId)

  return {
    ikkeFullforteAktiviteter: ikkeFullforteAktiviteter,
  }
}

export default function IkkeFullforteAktiviteterRoute({ loaderData }: Route.ComponentProps) {
  const { ikkeFullforteAktiviteter } = loaderData
  const behandling = useRouteLoaderData<typeof behandlingLoader>('behandling/behandling.$behandlingId')?.behandling

  return (
    <Suspense fallback={<Skeleton variant="text" width="100%" />}>
      <Await
        resolve={ikkeFullforteAktiviteter}
        errorElement={
          <Alert variant="warning">
            Uferdige aktiviteter kunne ikke lastes. Dette kan skyldes tregt svar fra tjenesten. Forsøk å laste siden på
            nytt.
          </Alert>
        }
      >
        {(it) => (
          <IkkeFullforteAktiviteter
            ikkeFullforteAktiviteter={it}
            erBehandlingFullfort={behandling?.status === 'FULLFORT'}
          />
        )}
      </Await>
    </Suspense>
  )
}
