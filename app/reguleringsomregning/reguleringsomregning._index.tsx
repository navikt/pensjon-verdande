import { PlayIcon } from '@navikt/aksel-icons'
import {
  BodyShort,
  Box,
  Button,
  CheckboxGroup,
  FormSummary,
  HGrid,
  HStack,
  Link,
  Loader,
  Modal,
  MonthPicker,
  Pagination,
  Table,
  Tabs,
  Textarea,
  TextField,
  useMonthpicker,
  VStack,
} from '@navikt/ds-react'
import type React from 'react'
import { useEffect, useRef, useState } from 'react'
import type { ShouldRevalidateFunctionArgs } from 'react-router'
import { Link as ReactRouterLink, useFetcher, useSearchParams } from 'react-router'
import { useSortableTable } from '~/analyse/utils/useSortableTable'
import { fmtDateTime, formatIsoDate } from '~/common/date'
import { decodeBehandlingStatus } from '~/common/decode'
import OmregningCheckbox from '~/components/omregning/OmregningCheckbox'
import { apiGet } from '~/services/api.server'
import type { ReguleringsomregningSakerPage } from '~/types'
import type { Route } from './+types/reguleringsomregning._index'
import type { action as opprettOrkestrering } from './reguleringsomregning.orkestrering'
import type { loader as hentFeilmeldinger } from './reguleringsomregning.orkestrering.feilmeldinger'
import type { action as opprettUttrekk } from './reguleringsomregning.uttrekk'

type ReguleringsomregningStatus = {
  behandlingId: number
  opprettet: string
  status: string
}

type ReguleringsomregningUttrekkStatus = ReguleringsomregningStatus & {
  reguleringsdato: string
}

type ReguleringsomregningGrupperingStatus = ReguleringsomregningStatus & {
  antallSaker: number
  antallFamilier: number
}

type ReguleringsomregningUttrekkOgGrupperingStatus = {
  uttrekk: ReguleringsomregningUttrekkStatus | null
  gruppering: ReguleringsomregningGrupperingStatus | null
}

type ReguleringsomregningOrkestreringBehandlingDetalj = {
  behandlingId: number
  status: string
  kjoretidspunkt: string
  antallFamilier: number
}

type ReguleringsomregningOrkestreringStatus = {
  antallUbehandledeFamilier: number
  orkestreringerMedDetaljer: ReguleringsomregningOrkestreringBehandlingDetalj[]
}

type ReguleringsomregningFamilieBehandlingDetalj = {
  sakType: string
  kontrollpunkt: string | null
  status: string
  antall: number
}

type ReguleringsomregningFamilieStatus = {
  familieStatus: ReguleringsomregningFamilieBehandlingDetalj[]
}

const feilmeldingerRute = '/reguleringsomregning/orkestrering/feilmeldinger'

function getFamilieSortValue(rad: ReguleringsomregningFamilieBehandlingDetalj, kolonne: string) {
  switch (kolonne) {
    case 'sakType':
      return rad.sakType
    case 'kontrollpunkt':
      return rad.kontrollpunkt
    case 'status':
      return decodeBehandlingStatus(rad.status)
    case 'antall':
      return rad.antall
    default:
      return null
  }
}

export function meta(): Route.MetaDescriptors {
  return [{ title: 'Reguleringsomregning | Verdande' }]
}

export const loader = async ({ request }: Route.LoaderArgs) => {
  const { searchParams } = new URL(request.url)
  const page = searchParams.get('page') ?? '0'
  const size = searchParams.get('size') ?? '10'

  const [reguleringsomregningSakerPage, uttrekkOgGrupperingStatus, orkestreringStatus, { familieStatus }] =
    await Promise.all([
      apiGet<ReguleringsomregningSakerPage>(
        `/api/behandling/reguleringsomregning/input?page=${page}&size=${size}`,
        request,
      ),
      apiGet<ReguleringsomregningUttrekkOgGrupperingStatus>(
        '/api/behandling/reguleringsomregning/uttrekk/detaljer',
        request,
      ),
      apiGet<ReguleringsomregningOrkestreringStatus>(
        '/api/behandling/reguleringsomregning/orkestrering/detaljer',
        request,
      ),
      apiGet<ReguleringsomregningFamilieStatus>('/api/behandling/reguleringsomregning/familie/detaljer', request),
    ])

  return { reguleringsomregningSakerPage, uttrekkOgGrupperingStatus, orkestreringStatus, familieStatus }
}

export function shouldRevalidate({
  currentUrl,
  nextUrl,
  formMethod,
  defaultShouldRevalidate,
}: ShouldRevalidateFunctionArgs) {
  if (!formMethod && currentUrl.pathname === nextUrl.pathname) {
    const currentParams = new URLSearchParams(currentUrl.search)
    const nextParams = new URLSearchParams(nextUrl.search)
    if (currentParams.get('fane') !== nextParams.get('fane')) {
      currentParams.delete('fane')
      nextParams.delete('fane')
      if (currentParams.toString() === nextParams.toString()) {
        return false
      }
    }
  }
  return defaultShouldRevalidate
}

function Statusfelt({ navn, children }: { navn: string; children: React.ReactNode }) {
  return (
    <div>
      <BodyShort as="dt">
        <strong>{navn}</strong>
      </BodyShort>
      <BodyShort as="dd" style={{ marginInlineStart: 0 }}>
        {children}
      </BodyShort>
    </div>
  )
}

function Statusboks({
  tittel,
  detaljer,
  tommelding,
  children,
}: {
  tittel: string
  detaljer: ReguleringsomregningStatus | null
  tommelding: string
  children?: React.ReactNode
}) {
  return (
    <Box aria-live="polite" padding="space-12" borderRadius="8" borderWidth="1" borderColor="neutral-subtleA">
      <h2>{tittel}</h2>
      {detaljer ? (
        <HStack as="dl" gap="space-24" wrap>
          <Statusfelt navn="Opprettet">{fmtDateTime(detaljer.opprettet)}</Statusfelt>
          <Statusfelt navn="Status">{decodeBehandlingStatus(detaljer.status)}</Statusfelt>
          {children}
          {typeof detaljer.behandlingId === 'number' && (
            <Statusfelt navn="Behandling">
              <Link as={ReactRouterLink} to={`/behandling/${detaljer.behandlingId}`}>
                Gå til behandling
              </Link>
            </Statusfelt>
          )}
        </HStack>
      ) : (
        <BodyShort>{tommelding}</BodyShort>
      )}
    </Box>
  )
}

export default function Reguleringsomregning({ loaderData }: Route.ComponentProps) {
  const {
    reguleringsomregningSakerPage,
    uttrekkOgGrupperingStatus: { uttrekk, gruppering },
    orkestreringStatus: { antallUbehandledeFamilier, orkestreringerMedDetaljer },
    familieStatus,
  } = loaderData
  const {
    sort: familieSort,
    handleSort: sorterFamilier,
    sorted: sortertFamilieStatus,
  } = useSortableTable(familieStatus, 'sakType', 'ascending', getFamilieSortValue)
  const now = new Date()
  const uttrekkFetcher = useFetcher<typeof opprettUttrekk>()
  const oppretterUttrekk = uttrekkFetcher.state !== 'idle'
  const uttrekkRef = useRef<HTMLDialogElement>(null)
  const orkestreringFetcher = useFetcher<typeof opprettOrkestrering>()
  const oppretterOrkestrering = orkestreringFetcher.state !== 'idle'
  const orkestreringRef = useRef<HTMLDialogElement>(null)

  const [reguleringsdato, setReguleringsdato] = useState('')

  const [fullstendigUttrekk, setFullstendigUttrekk] = useState(true)
  const [kjorOnline, setKjorOnline] = useState(false)
  const [brukKjoreplan, setBrukKjoreplan] = useState(true)
  const [skalSamordne, setSkalSamordne] = useState(true)
  const [antallFamilier, setAntallFamilier] = useState('')
  const antallFamilierError =
    antallFamilier !== '' &&
    (!Number.isSafeInteger(Number(antallFamilier)) || Number(antallFamilier) <= 0 || Number(antallFamilier) > 500_000)
      ? 'Antall familier må være et heltall mellom 1 og 500000'
      : undefined
  const kanStarteOrkestrering = antallFamilier !== '' && antallFamilierError === undefined

  const [uttrekksdatoError, setUttrekksdatoError] = useState(false)
  const sakerFetcher = useFetcher()

  useEffect(() => {
    if (!oppretterUttrekk && uttrekkFetcher.data === true) {
      uttrekkRef.current?.close()
    }
  }, [oppretterUttrekk, uttrekkFetcher.data])

  useEffect(() => {
    if (!oppretterOrkestrering && orkestreringFetcher.data === true) {
      orkestreringRef.current?.close()
    }
  }, [oppretterOrkestrering, orkestreringFetcher.data])

  const handleUttrekkSubmit = (event: React.SubmitEvent<HTMLFormElement>) => {
    if (!kanStarteUttrekk || oppretterUttrekk) {
      event.preventDefault()
      return
    }
    if (!uttrekkRef.current?.open) {
      event.preventDefault()
      uttrekkRef.current?.showModal()
    }
  }

  const handleOrkestreringSubmit = (event: React.SubmitEvent<HTMLFormElement>) => {
    if (!kanStarteOrkestrering || oppretterOrkestrering) {
      event.preventDefault()
      return
    }
    if (!orkestreringRef.current?.open) {
      event.preventDefault()
      orkestreringRef.current?.showModal()
    }
  }

  function setMonthSelected(date: Date | undefined): Date | undefined {
    if (!date) {
      return undefined
    }
    const month = date.getMonth() + 1
    const year = date.getFullYear()
    const behandlingsmaned = year * 100 + month
    setReguleringsdato(behandlingsmaned.toString())
    return date
  }

  const { monthpickerProps, inputProps, selectedMonth } = useMonthpicker({
    onMonthChange: setMonthSelected,
    fromDate: new Date(`1 Oct ${now.getFullYear() - 10}`),
    toDate: new Date(`1 Oct ${now.getFullYear() + 1}`),
    onValidate: (val) => {
      setUttrekksdatoError(!val.isValidMonth)
    },
    required: true,
  })

  const kanStarteUttrekk = selectedMonth !== undefined && !uttrekksdatoError

  const [searchParams, setSearchParams] = useSearchParams()
  const fane = searchParams.get('fane')
  const aktivFane = fane === 'saker' || fane === 'orkestrering' || fane === 'oppsummering' ? fane : 'uttrekk'
  const reguleringsomregningsaker = reguleringsomregningSakerPage as ReguleringsomregningSakerPage
  const feilmeldingerFetcher = useFetcher<typeof hentFeilmeldinger>()
  const { load: lastFeilmeldinger } = feilmeldingerFetcher
  const feilmeldinger = feilmeldingerFetcher.data?.feilmeldinger
  const lasterFeilmeldinger = feilmeldingerFetcher.state === 'loading' || feilmeldinger === undefined

  useEffect(() => {
    if (aktivFane === 'orkestrering') {
      void lastFeilmeldinger(feilmeldingerRute)
    }
  }, [aktivFane, lastFeilmeldinger])

  const onFaneChange = (nyFane: string) => {
    if (nyFane === aktivFane) return

    const nextParams = new URLSearchParams(searchParams)
    nextParams.set('fane', nyFane)
    setSearchParams(nextParams, { replace: true, preventScrollReset: true })
  }

  const onPageChange = (page: number) => {
    searchParams.set('page', (page - 1).toString())
    searchParams.set('size', reguleringsomregningsaker?.size ? reguleringsomregningsaker.size.toString() : '10')
    setSearchParams(searchParams)
  }

  function sakerTilReguleringsomregningTabell() {
    if (reguleringsomregningsaker?.content) {
      return (
        <div>
          <Table size="medium" zebraStripes>
            <BodyShort as="caption" visuallyHidden>
              Omregninger
            </BodyShort>
            <Table.Header>
              <Table.Row>
                <Table.HeaderCell scope="col">SakId</Table.HeaderCell>
                <Table.HeaderCell scope="col">SakType</Table.HeaderCell>
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {reguleringsomregningsaker?.content?.map((sak) => {
                return (
                  <Table.Row key={sak.sakId}>
                    <Table.DataCell scope="row">{sak.sakId}</Table.DataCell>
                    <Table.DataCell scope="row">{sak.sakType}</Table.DataCell>
                  </Table.Row>
                )
              })}
            </Table.Body>
          </Table>
          <Pagination
            page={reguleringsomregningsaker.number + 1}
            onPageChange={onPageChange}
            count={reguleringsomregningsaker?.totalPages ? reguleringsomregningsaker.totalPages : 1}
            boundaryCount={1}
            siblingCount={1}
          />
        </div>
      )
    } else {
      return <Loader size="2xlarge" title="Laster data..." />
    }
  }

  return (
    <div>
      <h1>Regulering via omregningsbehandling</h1>
      <Box>Behandling for Reguleringsomregning av ytelser.</Box>
      <Tabs value={aktivFane} onChange={onFaneChange}>
        <Tabs.List>
          <Tabs.Tab value="uttrekk" label="Uttrekk" />
          <Tabs.Tab value="saker" label="Saker til Reguleringsomregning" />
          <Tabs.Tab
            value="orkestrering"
            label="Orkestrering"
            onClick={() => {
              if (aktivFane === 'orkestrering') {
                void lastFeilmeldinger(feilmeldingerRute)
              }
            }}
          />
          <Tabs.Tab value="oppsummering" label="Oppsummering" />
        </Tabs.List>

        <Tabs.Panel value="uttrekk">
          <br />
          <uttrekkFetcher.Form id="uttrekksskjema" action="uttrekk" method="post" onSubmit={handleUttrekkSubmit}>
            <VStack gap="space-24">
              <HGrid columns={3} gap="space-48">
                <Box>
                  <MonthPicker {...monthpickerProps}>
                    <MonthPicker.Input
                      {...inputProps}
                      label="Reguleringsdato"
                      error={uttrekksdatoError && 'Du må velge måned'}
                    />
                  </MonthPicker>
                  <input hidden type="text" name="reguleringsdato" value={reguleringsdato} readOnly />

                  <br />
                  <br />
                </Box>
                <Box>
                  <VStack gap="space-8">
                    <CheckboxGroup size={'medium'} legend={'Behandlingsparametere'} name={'behandlingsparametere'}>
                      <OmregningCheckbox
                        name={'fullstendigUttrekk'}
                        value={fullstendigUttrekk}
                        onChange={setFullstendigUttrekk}
                      >
                        Fullstendig uttrekk
                      </OmregningCheckbox>
                    </CheckboxGroup>
                  </VStack>
                </Box>
              </HGrid>
            </VStack>
          </uttrekkFetcher.Form>

          <Box>
            <br />
            <Button
              icon={<PlayIcon aria-hidden />}
              onClick={() => uttrekkRef.current?.showModal()}
              disabled={!kanStarteUttrekk || oppretterUttrekk}
            >
              Start nytt uttrekk
            </Button>

            <VStack gap="space-16" marginBlock="space-16">
              <Statusboks tittel="Siste uttrekk" detaljer={uttrekk} tommelding="Ingen uttrekk er opprettet ennå.">
                {uttrekk && <Statusfelt navn="Reguleringsdato">{formatIsoDate(uttrekk.reguleringsdato)}</Statusfelt>}
              </Statusboks>
              <Statusboks
                tittel="Siste gruppering"
                detaljer={gruppering}
                tommelding="Ingen gruppering er opprettet ennå."
              >
                {gruppering && (
                  <>
                    <Statusfelt navn="Antall saker">{gruppering.antallSaker.toLocaleString('nb-NO')}</Statusfelt>
                    <Statusfelt navn="Antall familier">{gruppering.antallFamilier.toLocaleString('nb-NO')}</Statusfelt>
                  </>
                )}
              </Statusboks>
            </VStack>

            <Modal
              ref={uttrekkRef}
              header={{ heading: 'Start uttrekk' }}
              size={'medium'}
              style={{
                minWidth: '1024px',
              }}
            >
              <Modal.Body>
                <FormSummary>
                  <FormSummary.Header>Du vil nå starte en behandling med følgende parametere</FormSummary.Header>
                  <FormSummary.Answers>
                    <FormSummary.Answer>
                      <FormSummary.Label>Reguleringsdato</FormSummary.Label>
                      <FormSummary.Value>{reguleringsdato}</FormSummary.Value>
                    </FormSummary.Answer>
                    <FormSummary.Answer>
                      <FormSummary.Label>Fullstendig uttrekk</FormSummary.Label>
                      <FormSummary.Value>{fullstendigUttrekk ? 'Ja' : 'Nei'}</FormSummary.Value>
                    </FormSummary.Answer>
                  </FormSummary.Answers>
                </FormSummary>
                Du kan ikke angre denne handlingen.
              </Modal.Body>
              <Modal.Footer>
                <Button form="uttrekksskjema" type="submit" disabled={oppretterUttrekk}>
                  {oppretterUttrekk ? 'Oppretter uttrekk …' : 'Start uttrekk'}
                </Button>
                <Button type="button" variant="secondary" onClick={() => uttrekkRef.current?.close()}>
                  Tilbake
                </Button>
              </Modal.Footer>
            </Modal>
          </Box>
        </Tabs.Panel>

        <Tabs.Panel value="saker">
          <div>
            <h2>Legg til saker</h2>
            <sakerFetcher.Form method="post" action="reguleringsomregningsaker">
              <Textarea
                label="Legg til saker. Oppgis med linjeskift."
                resize
                size="small"
                name="saksnummerListe"
                style={{ width: '30em' }}
              />
              <br />
              <Button variant="primary" loading={sakerFetcher.state !== 'idle'}>
                Legg til
              </Button>
            </sakerFetcher.Form>

            <h2>Saker til regulering</h2>
            {sakerTilReguleringsomregningTabell()}
          </div>
        </Tabs.Panel>

        <Tabs.Panel value="orkestrering">
          <br />
          <orkestreringFetcher.Form
            id="orkestreringsskjema"
            action="orkestrering"
            method="post"
            onSubmit={handleOrkestreringSubmit}
          >
            <VStack gap="space-24">
              <HStack as="dl">
                <Statusfelt navn="Antall ubehandlede familier">
                  {antallUbehandledeFamilier.toLocaleString('nb-NO')}
                </Statusfelt>
              </HStack>
              <CheckboxGroup size={'medium'} legend={'Orkestreringsparametere'}>
                <OmregningCheckbox name={'kjorOnline'} value={kjorOnline} onChange={setKjorOnline}>
                  Kjør online-kø mot oppdrag
                </OmregningCheckbox>
                <OmregningCheckbox name={'brukKjoreplan'} value={brukKjoreplan} onChange={setBrukKjoreplan}>
                  Bruk kjøreplan
                </OmregningCheckbox>
                <OmregningCheckbox name={'skalSamordne'} value={skalSamordne} onChange={setSkalSamordne}>
                  Send til samordning
                </OmregningCheckbox>
              </CheckboxGroup>
              <TextField
                label="Antall familier"
                name="antallFamilier"
                value={antallFamilier}
                onChange={(event) => setAntallFamilier(event.target.value)}
                error={antallFamilierError}
                style={{ width: '15em' }}
              />
            </VStack>
          </orkestreringFetcher.Form>
          <Box>
            <br />
            <Button
              icon={<PlayIcon aria-hidden />}
              onClick={() => orkestreringRef.current?.showModal()}
              disabled={!kanStarteOrkestrering || oppretterOrkestrering}
            >
              Start orkestrering
            </Button>

            <VStack gap="space-16" marginBlock="space-16">
              <h2>Orkestreringer</h2>
              {orkestreringerMedDetaljer.length === 0 ? (
                <BodyShort>Ingen orkestreringer er opprettet ennå.</BodyShort>
              ) : (
                orkestreringerMedDetaljer.map(({ behandlingId, status, kjoretidspunkt, antallFamilier }) => (
                  <Box
                    key={behandlingId}
                    padding="space-12"
                    borderRadius="8"
                    borderWidth="1"
                    borderColor="neutral-subtleA"
                  >
                    <HStack as="dl" gap="space-24" wrap>
                      <Statusfelt navn="Kjøretidspunkt">{fmtDateTime(kjoretidspunkt)}</Statusfelt>
                      <Statusfelt navn="Status">{decodeBehandlingStatus(status)}</Statusfelt>
                      <Statusfelt navn="Antall familier">{antallFamilier.toLocaleString('nb-NO')}</Statusfelt>
                      <Statusfelt navn="Behandling">
                        <Link as={ReactRouterLink} to={`/behandling/${behandlingId}`}>
                          Gå til behandling
                        </Link>
                      </Statusfelt>
                    </HStack>
                  </Box>
                ))
              )}
            </VStack>

            <VStack gap="space-16" marginBlock="space-16" style={{ maxWidth: '48rem' }} aria-busy={lasterFeilmeldinger}>
              <h2>Feilmeldinger</h2>
              {lasterFeilmeldinger && <Loader size="small" title="Laster feilmeldinger…" />}
              {feilmeldinger?.length === 0 && !lasterFeilmeldinger && (
                <BodyShort>Ingen feilmeldinger å vise.</BodyShort>
              )}
              {feilmeldinger && feilmeldinger.length > 0 && (
                <Table size="medium" zebraStripes>
                  <BodyShort as="caption" visuallyHidden>
                    Feilmeldinger for familiebehandlinger
                  </BodyShort>
                  <Table.Header>
                    <Table.Row>
                      <Table.HeaderCell scope="col">Feilmelding</Table.HeaderCell>
                      <Table.HeaderCell scope="col" align="right">
                        Antall
                      </Table.HeaderCell>
                    </Table.Row>
                  </Table.Header>
                  <Table.Body>
                    {feilmeldinger.map(({ feilmelding, antall, eksempelBehandlingId }) => (
                      <Table.Row key={feilmelding}>
                        <Table.DataCell style={{ overflowWrap: 'anywhere' }}>
                          <Link as={ReactRouterLink} to={`/behandling/${eksempelBehandlingId}`} inlineText>
                            {feilmelding}
                          </Link>
                        </Table.DataCell>
                        <Table.DataCell align="right">{antall.toLocaleString('nb-NO')}</Table.DataCell>
                      </Table.Row>
                    ))}
                  </Table.Body>
                </Table>
              )}
            </VStack>

            <Modal ref={orkestreringRef} header={{ heading: 'Start orkestrering' }} size={'medium'}>
              <Modal.Body>
                <FormSummary>
                  <FormSummary.Header>Du vil nå starte en behandling med følgende parametere</FormSummary.Header>
                  <FormSummary.Answers>
                    <FormSummary.Answer>
                      <FormSummary.Label>Antall familier</FormSummary.Label>
                      <FormSummary.Value>{antallFamilier}</FormSummary.Value>
                    </FormSummary.Answer>
                    <FormSummary.Answer>
                      <FormSummary.Label>Kjør online-kø mot oppdrag</FormSummary.Label>
                      <FormSummary.Value>{kjorOnline ? 'Ja' : 'Nei'}</FormSummary.Value>
                    </FormSummary.Answer>
                    <FormSummary.Answer>
                      <FormSummary.Label>Bruk kjøreplan</FormSummary.Label>
                      <FormSummary.Value>{brukKjoreplan ? 'Ja' : 'Nei'}</FormSummary.Value>
                    </FormSummary.Answer>
                    <FormSummary.Answer>
                      <FormSummary.Label>Send til samordning</FormSummary.Label>
                      <FormSummary.Value>{skalSamordne ? 'Ja' : 'Nei'}</FormSummary.Value>
                    </FormSummary.Answer>
                  </FormSummary.Answers>
                </FormSummary>
                Du kan ikke angre denne handlingen.
              </Modal.Body>
              <Modal.Footer>
                <Button form="orkestreringsskjema" type="submit" disabled={oppretterOrkestrering}>
                  {oppretterOrkestrering ? 'Oppretter orkestrering …' : 'Start orkestrering'}
                </Button>
                <Button type="button" variant="secondary" onClick={() => orkestreringRef.current?.close()}>
                  Tilbake
                </Button>
              </Modal.Footer>
            </Modal>
          </Box>
        </Tabs.Panel>
        <Tabs.Panel value="oppsummering" style={{ maxWidth: '48rem', overflowX: 'auto' }}>
          <h2>Familiebehandlinger</h2>
          {familieStatus.length === 0 ? (
            <BodyShort>Ingen familiebehandlinger å vise.</BodyShort>
          ) : (
            <Table size="medium" zebraStripes sort={familieSort} onSortChange={sorterFamilier}>
              <BodyShort as="caption" visuallyHidden>
                Oppsummering av familiebehandlinger
              </BodyShort>
              <Table.Header>
                <Table.Row>
                  <Table.ColumnHeader sortable sortKey="sakType">
                    Sakstype
                  </Table.ColumnHeader>
                  <Table.ColumnHeader sortable sortKey="kontrollpunkt">
                    Kontrollpunkt
                  </Table.ColumnHeader>
                  <Table.ColumnHeader sortable sortKey="status">
                    Status
                  </Table.ColumnHeader>
                  <Table.ColumnHeader sortable sortKey="antall" align="right">
                    Antall
                  </Table.ColumnHeader>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {sortertFamilieStatus.map(({ sakType, kontrollpunkt, status, antall }) => (
                  <Table.Row key={JSON.stringify([sakType, kontrollpunkt, status])}>
                    <Table.DataCell>{sakType}</Table.DataCell>
                    <Table.DataCell>{kontrollpunkt ?? '–'}</Table.DataCell>
                    <Table.DataCell>{decodeBehandlingStatus(status)}</Table.DataCell>
                    <Table.DataCell align="right">{antall.toLocaleString('nb-NO')}</Table.DataCell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table>
          )}
        </Tabs.Panel>
      </Tabs>
    </div>
  )
}
