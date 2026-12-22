import { data } from 'react-router'
import { isDataWithNormalizedError } from '~/common/error'
import { apiGet } from '~/services/api.server'
import { logger } from '~/services/logger.server'
import type { Route } from './+types/utplukketsaker'
import type { UtplukketSakerResponse } from './opptjening.types'

export async function loader({ request }: Route.LoaderArgs) {
  try {
    return await apiGet<UtplukketSakerResponse>('/api/opptjening/utplukketsaker', request)
  } catch (error) {
    const feil = 'Kunne ikke hente utplukkede saker.'
    if (isDataWithNormalizedError(error)) {
      return data({ feil }, { status: error.data.status })
    }
    if (error instanceof Error) {
      logger.error(`Henting av utplukkede saker feilet: ${error.name}`)
      return data({ feil }, { status: 500 })
    }
    throw error
  }
}
