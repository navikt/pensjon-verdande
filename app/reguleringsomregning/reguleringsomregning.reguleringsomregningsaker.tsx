import { apiPost } from '~/services/api.server'
import type { Route } from './+types/reguleringsomregning.reguleringsomregningsaker'

export const action = async ({ request }: Route.ActionArgs) => {
  const formData = await request.formData()
  const reguleringsomregnedeSaker = (formData.get('saksnummerListe') as string)
    .split('\n')
    .map((t: string) => t.trim())
    .filter((t: string) => t !== '')
    .map(Number)

  const requestPen: { saker: number[] } = {
    saker: reguleringsomregnedeSaker,
  }

  return await apiPost('/api/behandling/reguleringsomregning/input', requestPen, request)
}
