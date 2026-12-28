import type { BehandlingKjoringDTO } from '~/types'

export function behandlingKjoringLogs(kjoring: Pick<BehandlingKjoringDTO, 'behandlingId' | 'behandlingKjoringId'>) {
  return `/behandling/${kjoring.behandlingId}/kjoring/${kjoring.behandlingKjoringId}/logs`
}
