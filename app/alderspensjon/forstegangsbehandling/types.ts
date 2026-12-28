export type BehandlingStatus =
  | 'OPPRETTET'
  | 'UNDER_BEHANDLING'
  | 'FULLFORT'
  | 'STOPPET'
  | 'STOPPET_I_ALDE'
  | 'FEILENDE'
  | 'DEBUG'

export type BehandlingTypeCode = 'AUTO' | 'DEL_AUTO' | 'MAN'

export type AldeBehandlingStatus = 'VENTER_SAKSBEHANDLER' | 'VENTER_MASKINELL' | 'VENTER_ATTESTERING' | 'FULLFORT'

export type AldeBehandlingState =
  | 'HENT_GRUNNLAG'
  | 'PROSESSER_GRUNNLAG'
  | 'MANUELL_BEHANDLING'
  | 'PROSESSER_VURDERING'
  | 'SKIPPED'

export type Kontrollpunkt = {
  type: string
  status: string
}

export interface AlderspensjonssoknadDto {
  behandlingId: number
  uuid: string
  sisteKjoring: string // LocalDateTime ISO
  utsattTil: string | null
  opprettet: string // LocalDateTime ISO
  stoppet: string | null
  ferdig: string | null
  status: BehandlingStatus
  aldeStatus: AldeBehandlingStatus | null
  harUkjenteAktivitetstyper?: boolean
  nesteAktiviteter: string[] | null
  kontrollpunkter: Kontrollpunkt[]
  feilmelding: string | null
  stackTrace: string | null
  sakId: number
  kravId: number
  enhetId: string | null
  enhetsNavn: string | null
  behandlingstype: BehandlingTypeCode
  onsketVirkningsdato: string // LocalDate ISO
  erAldeBehandling: boolean | null
  erMuligAldeBehandling: boolean | null
  isVurderSamboerUnderBehandling: boolean
}
