import { getBehandlinger } from '~/services/behandling.server'

export const MIGRERING_TYPE = 'AfpPrivatSoknadMigreringBatchBehandling'

export async function finnUfullfortMigrering(request: Request) {
  // Sjekk hele historikken, uavhengig av siden og sorteringen operatøren ser.
  for (let page = 0; ; page++) {
    const behandlinger = await getBehandlinger(request, {
      behandlingType: MIGRERING_TYPE,
      page,
      size: 100,
      sort: 'opprettet,desc',
    })
    const ufullfort = behandlinger.content.find((behandling) => behandling.status !== 'FULLFORT')
    if (ufullfort) return ufullfort
    if (behandlinger.last) return null
  }
}
