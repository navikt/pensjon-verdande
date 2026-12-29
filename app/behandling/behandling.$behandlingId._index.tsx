import invariant from 'tiny-invariant'
import { BehandlingKjoringerTable } from '~/components/kjoringer-table/BehandlingKjoringerTable'
import { apiGet } from '~/services/api.server'
import { getBehandling } from '~/services/behandling.server'
import type { BehandlingKjoringDTO, PageResponse } from '~/types'
import type { Route } from './+types/behandling.$behandlingId._index'

const DEFAULT_PAGE_SIZE = 100

export const loader = async ({ params, request, url }: Route.LoaderArgs) => {
  invariant(params.behandlingId, 'Missing behandlingId param')

  const { searchParams } = url
  const page = Math.max(0, parseInt(searchParams.get('page') ?? '0', 10) || 0)
  const size = Math.max(
    1,
    Math.min(parseInt(searchParams.get('size') ?? String(DEFAULT_PAGE_SIZE), 10) || DEFAULT_PAGE_SIZE, 1000),
  )
  const sortKey = searchParams.get('sortKey') ?? 'startet'
  const sort = `${sortKey},${searchParams.get('sortDir') === 'ascending' ? 'asc' : 'desc'}`

  const [behandling, kjoringerPage] = await Promise.all([
    getBehandling(request, params.behandlingId),
    apiGet<PageResponse<BehandlingKjoringDTO>>(
      `/api/behandling/${encodeURIComponent(params.behandlingId)}/kjoringer?page=${page}&size=${size}&sort=${encodeURIComponent(sort)}`,
      request,
    ),
  ])

  return {
    kjoringerPage,
    erAldeKjoring: !!behandling.erAldeBehandling,
  }
}

export default function BehandlingKjoringer({ loaderData }: Route.ComponentProps) {
  const { kjoringerPage, erAldeKjoring } = loaderData

  return <BehandlingKjoringerTable kjoringerPage={kjoringerPage} erAldeKjoring={erAldeKjoring} />
}
