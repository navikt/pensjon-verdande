import { redirect } from 'react-router'
import { apiPost } from '~/services/api.server'
import type { ReguleringsomregningOrkestreringRequest } from '~/types'
import type { Route } from './+types/reguleringsomregning.orkestrering'

export const action = async ({ request }: Route.ActionArgs) => {
  const formData = await request.formData()
  const antallFamilierInput = formData.get('antallFamilier')
  const antallFamilier = Number(antallFamilierInput)

  if (
    typeof antallFamilierInput !== 'string' ||
    !Number.isSafeInteger(antallFamilier) ||
    antallFamilier <= 0 ||
    antallFamilier > 500_000
  ) {
    throw new Response('Antall familier må være et heltall mellom 1 og 500000', { status: 400 })
  }

  const orkestreringRequest: ReguleringsomregningOrkestreringRequest = {
    antallFamilier,
    kjorOnline: formData.get('kjorOnline') === 'true',
    brukKjoreplan: formData.get('brukKjoreplan') === 'true',
    skalSamordne: formData.get('skalSamordne') === 'true',
  }

  const response = await apiPost<{ behandlingId: number }>(
    '/api/behandling/reguleringsomregning/orkestrering/opprett',
    orkestreringRequest,
    request,
  )

  if (!response || !Number.isSafeInteger(response.behandlingId) || response.behandlingId <= 0) {
    throw new Response('Opprettelse av orkestrering returnerte ikke en gyldig behandlingId', { status: 502 })
  }

  return redirect(`/behandling/${response.behandlingId}`)
}
