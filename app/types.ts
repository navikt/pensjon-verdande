import type { AldeBehandlingState } from './alderspensjon/forstegangsbehandling/types'
import type { BrevTidsserieDatapunkt, TidsserieDatapunkt } from './analyse/types'

export interface PageResponse<T> {
  content: T[]
  pageable: {
    pageNumber: number
    pageSize: number
  }
  last: boolean
  totalElements: number
  totalPages: number
  first: boolean
  size: number
  number: number
  numberOfElements: number
}

export enum Behandlingstatus {
  OPPRETTET = 'OPPRETTET',
  UNDER_BEHANDLING = 'UNDER_BEHANDLING',
  FULLFORT = 'FULLFORT',
  STOPPET = 'STOPPET',
  DEBUG = 'DEBUG',
}

export type BehandlingDto = {
  level: number | null
  behandlingSerieId: string | null
  behandlingId: number
  type: string
  uuid: string
  funksjonellIdentifikator: string
  forrigeBehandlingId: number | null
  sisteKjoring: string
  utsattTil: string | null
  ferdig: string | null
  slettes: string | null
  stoppet: string | null
  stoppBegrunnelse: string | null
  stoppetAv: string | null
  opprettet: string
  opprettetAv: string | null
  planlagtStartet: string | null
  ansvarligTeam: string | null
  status: string
  prioritet: number
  erStartet: boolean
  muligeKontrollpunkt: KontrollpunktDecode[]

  fnr?: string | null
  sakId?: number | null
  sakType?: string | null
  kravId?: number | null
  kravGjelder?: string | null
  vedtakId?: number | null
  journalpostId?: string | null
  kibanaUrl?: string
  feilmelding?: string | null
  kravBehandlendeEnhetId?: string | null
  kravBehandlendeEnhetNavn?: string | null
  sakEnhetId?: string | null
  sakEnhetNavn?: string | null
  gruppeId?: string | null

  matchedVerdiTypes?: string[]
  matchedVerdiTypeDecodes?: string[]

  parametere: Record<string, string | null>

  debugJson: string | null

  erAldeBehandling?: boolean
  erUkjentBehandlingstype?: boolean

  harUkjenteAktivitetstyper?: boolean
  ukjenteAktivitetstyper?: string[]
  nesteAktivitetType?: string | null
  nesteAktivitetAldeState?: AldeBehandlingState | null

  _links?: HalLinks
}

export type BehandlingSerieDTO = {
  behandlingSerieId: string
  behandlingCode: string
  regelmessighet: string
  opprettetAv: string
  opprettet: string
  startDato: string | null
  sluttDato: string | null
  behandlinger: BehandlingInfoDTO[]
}

export type BehandlingInfoDTO = {
  behandlingId: number
  status: string
  behandlingSerieId: string
  behandlingCode: string
  planlagtStartet: string
}

export type PatchBehandlingDto = {
  ansvarligTeam: string
}

export type KontrollpunktDecode = {
  kontrollpunkt: string
  decode: string
}

export type DetaljertFremdriftDTO = {
  ferdig: number
  totalt: number
  behandlingerDetaljertFremdrift: BehandlingDetaljertFremdriftDTO[]
}

export type BehandlingDetaljertFremdriftDTO = {
  level: number
  behandlingCode: string
  ferdig: number
  totalt: number
  debug: number
  fullfort: number
  opprettet: number
  stoppet: number
  underBehandling: number
  feilende: number
}

export type IkkeFullforteAktiviteterDTO = {
  aktivitetOppsummering: GjenværendeAktivitetOppsummering[]
}

export type GjenværendeAktivitetOppsummering = {
  behandling: string
  aktivitet: string
  erUkjentAktivitetstype?: boolean
  status: string
  antall: number
}
export type BehandlingKjoringDTO = {
  behandlingKjoringId: number
  traceId?: string | null
  behandlingId: number
  aktivitetId: number | null
  startet: string
  avsluttet: string
  correlationId: string
  feilmelding: string | null
  stackTrace: string | null
  aktivitetType: string | null
  aldeStartState: AldeBehandlingState | null
  aldeEndState: AldeBehandlingState | null

  _links?: HalLinks
}

export type AktivitetDTO = {
  aktivitetId: number
  type: string
  typekode: string
  erUkjentAktivitetstype?: boolean
  opprettet: string
  uuid: string
  funksjonellIdentifikator: string
  antallGangerKjort: number
  sisteAktiveringsdato: string
  status: string
  utsattTil: string | null
  ventPaForegaendeAktiviteter: boolean
  aldeMetadata?: {
    friendlyName: string
    handlerName?: string | null
  }
  aldeStatus?: {
    state: string
    harValideringsfeil: boolean
  } | null
  sisteKjoring?: {
    behandlingKjoringId: number
    startet: string
    avsluttet: string
    feilet: boolean
  } | null
}

export type BehandlingerPage = {
  content: BehandlingDto[]

  pageable: string
  totalPages: number
  totalElements: number
  last: boolean
  first: boolean
  numberOfElements: number
  number: number
  size: number
  empty: boolean

  behandlingStatuser: string[]
  behandlingTyper: string[]

  sort: PageSort
}

export type PageSort = {
  unsorted: boolean
  sorted: boolean
  empty: boolean
}

export type BehandlingManuellDto = {
  id: string // UUID
  aktivitetId: number
  aktivitetType?: string | null
  opprettet: string

  sakId: number
  kravId?: number | null
  kategori: string
  kategoriDekode: string
  beskrivelse: string

  fagomrade: string
  fagomradeDekode: string
  oppgavekode: string
  oppgavekodeDekode: string

  aktivFra: string
  aktivTil?: string | null

  oppgaveId?: number | null
  oppgaveOpprettet: string | null

  isFerdig: boolean
}

export type BehandlingManuellPage = {
  content: BehandlingManuellDto[]

  pageable: string
  totalPages: number
  totalElements: number
  last: boolean
  first: boolean
  numberOfElements: number
  number: number
  size: number
  empty: boolean

  sort: PageSort
}

export type BehandlingAntall = {
  navn: string
  behandlingType: string | undefined | null
  antall: number
}

export type DatoAntall = {
  dato: string
  antall: number
}

export type SchedulerStatusResponse = {
  schedulerEnabled: boolean
  schedulerLocal: boolean
  deaktiverteBehandlingstyper: string[]
}

export type SchedulerStyringDto = {
  erAktiv: boolean
  endretAv: string | null
  endretDato: string | null
}

export type BehandlingSchedulerStyringDto = {
  behandlingCode: string
  erAktiv: boolean
  maksSamtidige: number | null
  endretAv: string | null
  endretDato: string | null
}

export type BehandlingSchedulerStyringAuditDto = {
  behandlingCode: string
  handling: string
  gammelVerdi: string | null
  nyVerdi: string | null
  utfortAv: string
  utfortDato: string
}

export type DashboardResponse = {
  totaltAntallBehandlinger: number
  feilendeBehandlinger: number
  antallUferdigeBehandlinger: number
  ukjenteBehandlingstyper: string[]
  behandlingAntall: BehandlingAntall[]
  aktivitetDatapunkter: TidsserieDatapunkt[]
  brevDatapunkter: BrevTidsserieDatapunkt[]
}

export type TotaltAntallBehandlingerResponse = {
  totaltAntallBehandlinger: number
}

export type BehandlingAntallResponse = {
  behandlingAntall: BehandlingAntall[]
}

export type FeilendeBehandlingerResponse = {
  feilendeBehandlinger: number
}

export type UkjenteBehandlingstyperResponse = {
  ukjenteBehandlingstyper: string[]
}

export type AntallUferdigeBehandlingerResponse = {
  antallUferdigeBehandlinger: number
}

export type OpprettetPerDagResponse = {
  opprettetPerDag: DatoAntall[]
}

export interface HalLink {
  href: string
  type: string
}

export interface HalLinks {
  [s: string]: HalLink | HalLink[]
}

export type OmregningRequest = {
  ansvarligTeam: string
  omregningsstrategi?: string
  behandlingsnokkel: string
  beskrivelse: string
  omregningstidspunkt: string
  omregneAFP: boolean
  behandleApneKrav: boolean
  brukFaktoromregning: boolean
  opprettAlleOppgaver: boolean
  sjekkYtelseFraAvtaleland: boolean
  kravGjelder: string
  kravArsak: string
  toleransegrenseSett: string
  oppgaveSett: string
  oppgavePrefiks: string
  skalSletteIverksettingsoppgaver: boolean
  skalSamordne: boolean
  skalDistribuereUforevedtak: boolean
  sendBrevBerorteSaker: boolean
  prioritet: string
  regelendringBerortSakAuto: boolean
  skalBrukeKjoreplan: boolean
  brevstrategi: string
  brevkoderSoker: { [key: string]: string }
  brevkoderBerorteSaker: { [key: string]: string }
}
export type OmregningInit = {
  toleransegrenser: string[]
  oppgaveSett: string[]
  batchbrevtyper: string[]
  brevstrategier: Record<string, string>
  omregningsstrategier?: Record<string, string>
}
export type OmregningInput = {
  saker: string[]
}
export type OmregningSakerPage = {
  content: OmregningInputSaker[] | null
  pageable: {
    pageNumber: number
  }
  last: boolean
  totalPages: number
  totalElements: number
  size: number
  number: 0
  first: boolean
  numberOfElements: number
  empty: boolean
}
export type OmregningInputSaker = {
  sakId: string
  sakType: string
}
export type OmregningBehandlingsnoekler = {
  behandlingsnoekkel: string[]
}

export type BehandlingManuellOpptellingDto = {
  behandlingType: string
  kategori: string
  kategoriDecode: string
  antall: number
}

export type BehandlingManuellOpptellingResponse = {
  behandlingManuellOpptelling: BehandlingManuellOpptellingDto[]
}

export type RelatertFamilieBehandling = {
  behandlingId: number
  behandlingCode: string
  gruppeSekvens: number
  status: string
}

export type ReguleringsomregningUttrekkRequest = {
  reguleringsdato: string
  fullstendigUttrekk: boolean
}

export type ReguleringsomregningOrkestreringRequest = {
  antallFamilier: number
  kjorOnline: boolean
  brukKjoreplan: boolean
  skalSamordne: boolean
}

export type ReguleringsomregningSakerPage = {
  content: ReguleringsomregningInputSaker[] | null
  pageable: {
    pageNumber: number
  }
  last: boolean
  totalPages: number
  totalElements: number
  size: number
  number: 0
  first: boolean
  numberOfElements: number
  empty: boolean
}

export type ReguleringsomregningInputSaker = {
  sakId: string
  sakType: string
}
