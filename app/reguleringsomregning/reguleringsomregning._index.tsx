import { PlayIcon } from '@navikt/aksel-icons'
import {
  BodyShort,
  Box,
  Button,
  CheckboxGroup,
  HGrid,
  Loader,
  Modal,
  MonthPicker,
  Pagination,
  Table,
  Tabs,
  Textarea,
  useMonthpicker,
  VStack,
} from '@navikt/ds-react'
import type React from 'react'
import { useRef, useState } from 'react'
import type { HTMLFormMethod } from 'react-router'
import { Form, useFetcher, useNavigation, useSearchParams, useSubmit } from 'react-router'
import OmregningCheckbox from '~/components/omregning/OmregningCheckbox'
import OmregningSelector from '~/components/omregning/OmregningSelector'
import { ReguleringsomregningOppsummering } from '~/components/reguleringsomregning/ReguleringsomregningOppsummering'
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

export default function BatchOpprett_index({ loaderData }: Route.ComponentProps) {
  const { reguleringsomregningSakerPage } = loaderData
  const now = new Date()
  const [isClicked, setIsClicked] = useState(false)
  const ref = useRef<HTMLDialogElement>(null)
  const navigation = useNavigation()

  const [reguleringsomregningstidspunkt, setReguleringsomregningstidspunkt] = useState('')

  const [fullstendigUttrekk, setFullstendigUttrekk] = useState(true)

  const [hasError, setHasError] = useState(false)
  const fetcher = useFetcher()
  const submit = useSubmit()

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!kanStarteReguleringsomregning) {
      return
    } else {
      const $form = event.currentTarget
      const formData = new FormData($form)
      submit(formData, {
        method: ($form.getAttribute('method') as HTMLFormMethod) ?? $form.method,
        action: $form.getAttribute('action') ?? $form.action,
      })
      setIsClicked(true)
    }
  }

  const optionPrioritet = [
    { value: 'ONLINE', label: 'ONLINE - online-kø med høy prioritet' },
    { value: 'ONLINE_BATCH', label: 'ONLINE_BATCH - online-kø med lav prioritet' },
    { value: 'BATCH', label: 'BATCH - egen batch-kø med HPEN' },
  ]

  function setMonthSelected(date: Date | undefined): Date | undefined {
    if (!date) {
      return undefined
    }
    const month = date.getMonth() + 1
    const year = date.getFullYear()
    const behandlingsmaned = year * 100 + month
    setReguleringsomregningstidspunkt(behandlingsmaned.toString())
    return date
  }

  const { monthpickerProps, inputProps, selectedMonth } = useMonthpicker({
    onMonthChange: setMonthSelected,
    fromDate: new Date(`1 Oct ${now.getFullYear() - 10}`),
    toDate: new Date(`1 Oct ${now.getFullYear() + 1}`),
    onValidate: (val) => {
      setHasError(!val.isValidMonth)
    },
    required: true,
  })

  const [prioritet, setPrioritet] = useState(optionPrioritet[1].value)
  const kanStarteReguleringsomregning = selectedMonth !== undefined && !hasError

  const [searchParams, setSearchParams] = useSearchParams()
  const reguleringsomregningsaker = reguleringsomregningSakerPage as ReguleringsomregningSakerPage

  const onPageChange = (page: number) => {
    searchParams.set('page', (page - 1).toString())
    searchParams.set('size', reguleringsomregningsaker?.size ? reguleringsomregningsaker.size.toString() : '10')
    setSearchParams(searchParams)
  }

  function oppdaterReguleringsomregningInput() {
    fetcher.submit({
      method: 'POST',
      action: '/reguleringsomregningsaker',
    })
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
      <h1>Omregn ytelser</h1>
      <Box>
        Behandling for Reguleringsomregning av ytelser.
        <br />
        Dokumentasjon kan finnes ikke..
      </Box>
      <Tabs defaultValue="Reguleringsomregning">
        <Tabs.List>
          <Tabs.Tab value="Reguleringsomregning" label="Reguleringsomregning" />
          <Tabs.Tab value="Saker til Reguleringsomregning" label="Saker til Reguleringsomregning" />
        </Tabs.List>

        <Tabs.Panel value="Reguleringsomregning">
          <br />
          <Form id={'skjema'} action="reguleringsomregning" method="POST" onSubmit={handleSubmit}>
            <VStack gap="space-24">
              <HGrid columns={3} gap="space-48">
                <Box>
                  <MonthPicker {...monthpickerProps}>
                    <MonthPicker.Input
                      {...inputProps}
                      label="Omregningstidspunkt (virkFom)"
                      error={hasError && 'Du må velge måned'}
                    />
                  </MonthPicker>
                  <input
                    hidden
                    type="text"
                    name="reguleringsomregningstidspunkt"
                    value={reguleringsomregningstidspunkt}
                    readOnly
                  />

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

                    <CheckboxGroup size={'medium'} legend={'Iverksetting parametere'}>
                      <OmregningSelector
                        label={'Iverksetting - Prioritet'}
                        navn={'prioritet'}
                        value={prioritet}
                        setSelectedValue={setPrioritet}
                        optionsmap={optionPrioritet}
                        size={'small'}
                      />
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
              onClick={() => ref.current?.showModal()}
              disabled={!kanStarteReguleringsomregning}
            >
              Start reguleringsomregning
            </Button>

            <Modal
              ref={ref}
              header={{ heading: 'Start Reguleringsomregning' }}
              size={'medium'}
              style={{
                minWidth: '1024px',
              }}
            >
              <Modal.Body>
                <ReguleringsomregningOppsummering
                  prioritet={prioritet}
                  reguleringsdato={reguleringsomregningstidspunkt}
                  fullstendigUttrekk={fullstendigUttrekk}
                />
                Du kan ikke angre denne handlingen.
              </Modal.Body>
              <Modal.Footer>
                <Button form={'skjema'} type="submit" disabled={isClicked}>
                  Start Reguleringsomregning
                </Button>
                <Button type="button" variant="secondary" onClick={() => ref.current?.close()}>
                  Tilbake
                </Button>
              </Modal.Footer>
            </Modal>
          </Box>
        </Tabs.Panel>

        <Tabs.Panel value="Saker til Reguleringsomregning">
          <div>
            <h2>Legg til saker</h2>
            <fetcher.Form method="post" action="reguleringsomregningsaker">
              <Textarea
                label="Legg til saker. Oppgis med linjeskift."
                resize
                size="small"
                name="saksnummerListe"
                style={{ width: '30em' }}
              />
              <br />
              <Button
                variant="primary"
                loading={navigation.state === 'submitting'}
                onClick={oppdaterReguleringsomregningInput}
              >
                Legg til
              </Button>
            </fetcher.Form>

            <h2>Saker til omregning</h2>
            {sakerTilReguleringsomregningTabell()}
          </div>
        </Tabs.Panel>
      </Tabs>
    </div>
  )
}
