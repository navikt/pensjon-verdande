import { formatIsoTimestamp } from '~/common/date'
import type { BehandlingManuellDto } from '~/types'
import { type Kolonne, Oversiktstabell } from './Oversiktstabell'

export type Oppgave = Omit<
  BehandlingManuellDto,
  'aktivitetId' | 'aktivitetType' | 'kategori' | 'fagomrade' | 'oppgavekode'
>

const kolonner: Kolonne<Oppgave>[] = [
  ['Opprettet', (rad) => formatIsoTimestamp(rad.opprettet)],
  ['SakId', (rad) => rad.sakId],
  ['KravId', (rad) => rad.kravId],
  ['Kategori', (rad) => rad.kategoriDekode],
  ['Beskrivelse', (rad) => rad.beskrivelse],
  ['Fagområde', (rad) => rad.fagomradeDekode],
  ['Oppgavekode', (rad) => rad.oppgavekodeDekode],
  ['Aktiv fra', (rad) => rad.aktivFra],
  ['Aktiv til', (rad) => rad.aktivTil],
  ['OppgaveId', (rad) => rad.oppgaveId],
  ['Oppgave opprettet', (rad) => formatIsoTimestamp(rad.oppgaveOpprettet)],
]

export function ManuelleOppgaverTabell({ tittel, rader }: { tittel: string; rader: Oppgave[] }) {
  return <Oversiktstabell tittel={tittel} rader={rader} kolonner={kolonner} />
}
