import { redirect } from 'react-router'
import { apiPost } from '~/services/api.server'
import type { ReguleringsomregningUttrekkRequest } from '~/types'
import type { Route } from './+types/reguleringsomregning.uttrekk'

export const action = async ({ request }: Route.ActionArgs) => {
  const formData = await request.formData()
  const reguleringsdato = formData.get('reguleringsdato')

  if (typeof reguleringsdato !== 'string' || !reguleringsdato) {
    throw new Response('Reguleringsdato må fylles ut', { status: 400 })
  }

  const uttrekkRequest: ReguleringsomregningUttrekkRequest = {
    reguleringsdato,
    fullstendigUttrekk: formData.get('fullstendigUttrekk') === 'true',
  }

  const response = (await apiPost<{ behandlingId: number }>(
    '/api/behandling/reguleringsomregning/opprett',
    uttrekkRequest,
    request,
  )) as { behandlingId: number }

  if (!response || !Number.isSafeInteger(response.behandlingId) || response.behandlingId <= 0) {
    throw new Response('Opprettelse av uttrekk returnerte ikke en gyldig behandlingId', { status: 502 })
  }

  return redirect(`/behandling/${response.behandlingId}`)
}
