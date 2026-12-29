import { formatIsoTimestamp } from '~/common/date'
import { type Kolonne, Oversiktstabell } from './Oversiktstabell'

export type Brev = {
  id: string
  brevkode: string
  sprakKode: string | null
  opprettet: string
  brevBestilt: string | null
  ignorert: boolean
  journalpostId: string | null
  eksternReferanseId: string
}

const kolonner: Kolonne<Brev>[] = [
  ['Brevkode', (rad) => rad.brevkode],
  ['Språkkode', (rad) => rad.sprakKode],
  ['Opprettet', (rad) => formatIsoTimestamp(rad.opprettet)],
  ['Status', (rad) => (rad.ignorert ? 'Ignorert' : rad.brevBestilt ? 'Bestilt' : 'Ikke bestilt')],
  ['Bestilt', (rad) => formatIsoTimestamp(rad.brevBestilt)],
  ['Journalpost-ID', (rad) => rad.journalpostId],
  ['Ekstern referanse-ID', (rad) => rad.eksternReferanseId],
]

export function BrevbestillingerTabell({ tittel, rader }: { tittel: string; rader: Brev[] }) {
  return <Oversiktstabell tittel={tittel} rader={rader} kolonner={kolonner} />
}
