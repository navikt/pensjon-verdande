import { PlayIcon } from '@navikt/aksel-icons'
import {
  BodyShort,
  Box,
  Button,
  CheckboxGroup,
  FormSummary,
  HGrid,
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
import { useRef, useState } from 'react'
import type { HTMLFormMethod } from 'react-router'
import { Form, useFetcher, useSearchParams, useSubmit } from 'react-router'
import OmregningCheckbox from '~/components/omregning/OmregningCheckbox'
import { apiGet } from '~/services/api.server'
import type { ReguleringsomregningSakerPage } from '~/types'
import type { Route } from './+types/reguleringsomregning._index'

export function meta(): Route.MetaDescriptors {
  return [{ title: 'Reguleringsomregning | Verdande' }]
}

export const loader = async ({ request }: Route.LoaderArgs) => {
  const { searchParams } = new URL(request.url)
  const page = searchParams.get('page') ?? '0'
  const size = searchParams.get('size') ?? '10'

  const reguleringsomregningSakerPage = await apiGet<ReguleringsomregningSakerPage>(
    `/api/behandling/reguleringsomregning/input?page=${page}&size=${size}`,
    request,
  )

  return { reguleringsomregningSakerPage }
}

export default function Reguleringsomregning({ loaderData }: Route.ComponentProps) {
  const { reguleringsomregningSakerPage } = loaderData
  const now = new Date()
  const [isUttrekkClicked, setIsUttrekkClicked] = useState(false)
  const uttrekkRef = useRef<HTMLDialogElement>(null)
  const [isOrkestreringClicked, setIsOrkestreringClicked] = useState(false)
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
  const submit = useSubmit()

  const handleUttrekkSubmit = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!kanStarteUttrekk || isUttrekkClicked) {
      return
    }
    if (!uttrekkRef.current?.open) {
      uttrekkRef.current?.showModal()
      return
    }
    const $form = event.currentTarget
    const formData = new FormData($form)
    submit(formData, {
      method: ($form.getAttribute('method') as HTMLFormMethod) ?? $form.method,
      action: $form.getAttribute('action') ?? $form.action,
    })
    setIsUttrekkClicked(true)
  }

  const handleOrkestreringSubmit = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!kanStarteOrkestrering || isOrkestreringClicked) {
      return
    }
    if (!orkestreringRef.current?.open) {
      orkestreringRef.current?.showModal()
      return
    }
    const $form = event.currentTarget
    submit(new FormData($form), {
      method: 'post',
      action: $form.getAttribute('action') ?? $form.action,
    })
    setIsOrkestreringClicked(true)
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
  const reguleringsomregningsaker = reguleringsomregningSakerPage as ReguleringsomregningSakerPage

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
      <Tabs defaultValue="Uttrekk">
        <Tabs.List>
          <Tabs.Tab value="Uttrekk" label="Uttrekk" />
          <Tabs.Tab value="Saker til Reguleringsomregning" label="Saker til Reguleringsomregning" />
          <Tabs.Tab value="Orkestrering" label="Orkestrering" />
        </Tabs.List>

        <Tabs.Panel value="Uttrekk">
          <br />
          <Form id={'uttrekksskjema'} action="uttrekk" method="POST" onSubmit={handleUttrekkSubmit}>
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
          </Form>

          <Box>
            <br />
            <Button
              icon={<PlayIcon aria-hidden />}
              onClick={() => uttrekkRef.current?.showModal()}
              disabled={!kanStarteUttrekk}
            >
              Start uttrekk
            </Button>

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
                <Button form={'uttrekksskjema'} type="submit" disabled={isUttrekkClicked}>
                  Start uttrekk
                </Button>
                <Button type="button" variant="secondary" onClick={() => uttrekkRef.current?.close()}>
                  Tilbake
                </Button>
              </Modal.Footer>
            </Modal>
          </Box>
        </Tabs.Panel>

        <Tabs.Panel value="Saker til Reguleringsomregning">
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

        <Tabs.Panel value="Orkestrering">
          <br />
          <Form id={'orkestreringsskjema'} action="orkestrering" method="POST" onSubmit={handleOrkestreringSubmit}>
            <VStack gap="space-24">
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
          </Form>
          <Box>
            <br />
            <Button
              icon={<PlayIcon aria-hidden />}
              onClick={() => orkestreringRef.current?.showModal()}
              disabled={!kanStarteOrkestrering}
            >
              Start orkestrering
            </Button>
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
                <Button form={'orkestreringsskjema'} type="submit" disabled={isOrkestreringClicked}>
                  Start orkestrering
                </Button>
                <Button type="button" variant="secondary" onClick={() => orkestreringRef.current?.close()}>
                  Tilbake
                </Button>
              </Modal.Footer>
            </Modal>
          </Box>
        </Tabs.Panel>
      </Tabs>
    </div>
  )
}
