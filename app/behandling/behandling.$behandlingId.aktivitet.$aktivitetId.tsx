import { useLocation, useOutletContext } from 'react-router'
import invariant from 'tiny-invariant'
import AktivitetCard from '~/behandling/AktivitetCard'
import type { MeResponse } from '~/brukere/brukere'
import { replaceTemplates } from '~/common/replace-templates'
import { subdomain } from '~/common/utils'
import { getAktivitet, getBehandling } from '~/services/behandling.server'
import { env, isAldeLinkEnabled } from '~/services/env.server'
import type { Route } from './+types/behandling.$behandlingId.aktivitet.$aktivitetId'

export const loader = async ({ params, request, url }: Route.LoaderArgs) => {
  invariant(params.behandlingId, 'Missing behandlingId param')
  const aktivitetId = params.aktivitetId
  invariant(aktivitetId, 'Missing aktivitetId param')

  const [behandling, aktivitet] = await Promise.all([
    getBehandling(request, params.behandlingId),
    getAktivitet(request, params.behandlingId, aktivitetId),
  ])

  if (!aktivitet) {
    throw new Response('Not Found', { status: 404 })
  }

  let aldeAktivitetUrl: string | undefined
  if (isAldeLinkEnabled && behandling.erAldeBehandling && aktivitet.aldeStatus && aktivitet.aldeMetadata?.handlerName) {
    const behandlingUrl = replaceTemplates(env.aldeBehandlingUrlTemplate, {
      behandlingId: behandling.behandlingId,
      subdomain: subdomain(url),
    })
    if (!behandlingUrl.includes('{')) {
      aldeAktivitetUrl = `${behandlingUrl}/aktivitet/${aktivitet.aktivitetId}`
    }
  }

  return { behandling, aktivitet, aldeAktivitetUrl, nowIso: new Date().toISOString() }
}

export default function Behandling({ loaderData }: Route.ComponentProps) {
  const location = useLocation()
  const me = useOutletContext<MeResponse>()

  return <AktivitetCard {...loaderData} pathname={location.pathname} me={me} />
}
