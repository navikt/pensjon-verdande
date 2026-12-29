import type { BehandlingAuditDTO } from '~/audit/audit.types'
import { formatIsoTimestamp } from '~/common/date'
import { decodeAktivitetStatus, decodeBehandlingStatus } from '~/common/decode'
import { linkifyText } from '~/common/linkifyText'
import { type Kolonne, Oversiktstabell } from './Oversiktstabell'

const kolonner: Kolonne<BehandlingAuditDTO>[] = [
  ['Tidspunkt', (rad) => formatIsoTimestamp(rad.tidspunkt)],
  ['Navident', (rad) => rad.navident],
  ['Type', (rad) => rad.handlingType],
  ['Handling', (rad) => rad.handlingDekode],
  ['Behandlingsstatus', (rad) => decodeBehandlingStatus(rad.behandlingStatus)],
  ['Aktivitetsstatus', (rad) => rad.aktivitetstatus && decodeAktivitetStatus(rad.aktivitetstatus)],
  ['Kjørings-ID', (rad) => rad.kjoringId],
  ['Begrunnelse', (rad) => rad.begrunnelse && linkifyText(rad.begrunnelse)],
  ['Issue', (rad) => rad.issue && linkifyText(rad.issue)],
]

export function RevisjonsloggTabell({ tittel, rader }: { tittel: string; rader: BehandlingAuditDTO[] }) {
  return <Oversiktstabell tittel={tittel} rader={rader} kolonner={kolonner} />
}
