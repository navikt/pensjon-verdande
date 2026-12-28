import { BodyShort, Box } from '@navikt/ds-react'
import { useOutletContext } from 'react-router'
import { BehandlingKjoringerTable } from '~/components/kjoringer-table/BehandlingKjoringerTable'
import { apiGet } from '~/services/api.server'
import type { BehandlingKjoringDTO, PageResponse } from '~/types'
import type { Route } from './+types/behandling.$behandlingId.aktivitet.$aktivitetId.kjoringer'
import type { AktivitetOutletContext } from './AktivitetCard'

const DEFAULT_PAGE_SIZE = 100

export const meta = () => [{ title: 'Aktivitetskjøringer | Verdande' }]

export const loader = ({ params, request, url }: Route.LoaderArgs) => {
  const { searchParams } = url
  const page = Math.max(0, parseInt(searchParams.get('page') ?? '0', 10) || 0)
  const size = Math.max(
    1,
    Math.min(parseInt(searchParams.get('size') ?? String(DEFAULT_PAGE_SIZE), 10) || DEFAULT_PAGE_SIZE, 1000),
  )
  const sortKey = searchParams.get('sortKey') ?? 'startet'
  const sort = `${sortKey},${searchParams.get('sortDir') === 'ascending' ? 'asc' : 'desc'}`

  return apiGet<PageResponse<BehandlingKjoringDTO>>(
    `/api/behandling/${encodeURIComponent(params.behandlingId)}/aktiviteter/${encodeURIComponent(params.aktivitetId)}/kjoringer?page=${page}&size=${size}&sort=${encodeURIComponent(sort)}`,
    request,
  )
}

export default function Aktivitetskjoringer({ loaderData }: Route.ComponentProps) {
  const { erAldeKjoring } = useOutletContext<AktivitetOutletContext>()
  if (loaderData.totalElements === 0) {
    return (
      <Box padding="space-16">
        <BodyShort>Ingen registrerte kjøringer for denne aktiviteten.</BodyShort>
      </Box>
    )
  }
  return <BehandlingKjoringerTable kjoringerPage={loaderData} erAldeKjoring={erAldeKjoring} aktivitetsavgrenset />
}
