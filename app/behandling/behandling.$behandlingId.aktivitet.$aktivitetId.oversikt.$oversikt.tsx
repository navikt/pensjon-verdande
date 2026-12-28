import { BodyShort, Pagination, VStack } from '@navikt/ds-react'
import { useSearchParams } from 'react-router'
import type { BehandlingAuditDTO } from '~/audit/audit.types'
import { apiGet } from '~/services/api.server'
import type { PageResponse } from '~/types'
import type { Route } from './+types/behandling.$behandlingId.aktivitet.$aktivitetId.oversikt.$oversikt'
import { type Brev, BrevbestillingerTabell } from './aktivitet-oversikt/BrevbestillingerTabell'
import { ManuelleOppgaverTabell, type Oppgave } from './aktivitet-oversikt/ManuelleOppgaverTabell'
import { RevisjonsloggTabell } from './aktivitet-oversikt/RevisjonsloggTabell'

const titler = {
  manuelleOppgaver: 'Manuelle oppgaver',
  brevbestillinger: 'Brevbestillinger',
  audit: 'Revisjonslogg',
}

export const loader = async ({ params: { behandlingId, aktivitetId, oversikt }, request, url }: Route.LoaderArgs) => {
  const side = url.searchParams.get('page')
  const query = new URLSearchParams({ page: side && /^\d{1,9}$/.test(side) ? side : '0' })
  const sti = `/api/behandling/${encodeURIComponent(behandlingId)}/aktiviteter/${encodeURIComponent(aktivitetId)}`

  switch (oversikt) {
    case 'manuelleOppgaver':
      return { oversikt, side: await apiGet<PageResponse<Oppgave>>(`${sti}/${oversikt}?${query}`, request) }
    case 'brevbestillinger':
      return { oversikt, side: await apiGet<PageResponse<Brev>>(`${sti}/${oversikt}?${query}`, request) }
    case 'audit':
      return { oversikt, side: await apiGet<PageResponse<BehandlingAuditDTO>>(`${sti}/${oversikt}?${query}`, request) }
    default:
      throw new Response(null, { status: 404 })
  }
}

export const meta = ({ loaderData }: Route.MetaArgs) => [
  { title: `${loaderData ? titler[loaderData.oversikt] : 'Aktivitet'} | Verdande` },
]

export default function AktivitetOversikt({ loaderData }: Route.ComponentProps) {
  const { oversikt, side } = loaderData
  const [, setSearchParams] = useSearchParams()
  const tittel = titler[oversikt]

  return (
    <VStack gap="space-12" padding="space-16">
      {side.content.length === 0 ? (
        <BodyShort>
          {side.totalElements === 0 ? 'Ingen registreringer for denne aktiviteten.' : 'Ingen treff på denne siden.'}
        </BodyShort>
      ) : oversikt === 'manuelleOppgaver' ? (
        <ManuelleOppgaverTabell tittel={tittel} rader={side.content} />
      ) : oversikt === 'brevbestillinger' ? (
        <BrevbestillingerTabell tittel={tittel} rader={side.content} />
      ) : (
        <RevisjonsloggTabell tittel={tittel} rader={side.content} />
      )}
      {side.totalPages > 1 && (
        <Pagination
          size="small"
          page={Math.min(side.number + 1, side.totalPages)}
          count={side.totalPages}
          onPageChange={(page) => setSearchParams({ page: String(page - 1) }, { preventScrollReset: true })}
          prevNextTexts
        />
      )}
    </VStack>
  )
}
