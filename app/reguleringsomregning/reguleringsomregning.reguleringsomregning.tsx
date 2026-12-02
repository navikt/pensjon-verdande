import { redirect } from 'react-router'
import { apiPost } from '~/services/api.server'
import type { ReguleringsomregningRequest } from '~/types'
import type { Route } from './+types/reguleringsomregning.reguleringsomregning'

export const action = async ({ request }: Route.ActionArgs) => {
  const formData = await request.formData()
  const reguleringsdato = formData.get('reguleringsomregningstidspunkt')
  const prioritet = formData.get('prioritet')

  if (typeof reguleringsdato !== 'string' || !reguleringsdato || typeof prioritet !== 'string' || !prioritet) {
    throw new Response('Reguleringsdato og prioritet må fylles ut', { status: 400 })
  }

  const reguleringsomregningRequest: ReguleringsomregningRequest = {
    reguleringsdato,
    prioritet,
    fullstendigUttrekk: formData.get('fullstendigUttrekk') === 'true',
  }

  const response = (await apiPost<{ behandlingId: number }>(
    '/api/behandling/reguleringsomregning/opprett',
    reguleringsomregningRequest,
    request,
  )) as { behandlingId: number }

  return redirect(`/behandling/${response.behandlingId}`)
}
