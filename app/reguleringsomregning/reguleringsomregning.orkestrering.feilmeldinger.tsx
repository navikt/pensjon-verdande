import { apiGet } from '~/services/api.server'
import type { Route } from './+types/reguleringsomregning.orkestrering.feilmeldinger'

type ReguleringsomregningFamilieBehandlingFeilmeldingDetalj = {
  feilmelding: string
  antall: number
  eksempelBehandlingId: number
}

type ReguleringsomregningFamilieFeilmeldinger = {
  feilmeldinger: ReguleringsomregningFamilieBehandlingFeilmeldingDetalj[]
}

export const loader = async ({ request }: Route.LoaderArgs) => {
  return await apiGet<ReguleringsomregningFamilieFeilmeldinger>(
    '/api/behandling/reguleringsomregning/familie/feilmeldinger',
    request,
  )
}
