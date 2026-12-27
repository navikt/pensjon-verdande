import { EnvelopeClosedIcon, InboxDownIcon, InboxUpIcon } from '@navikt/aksel-icons'
import { Box, CopyButton, Detail, Heading, HGrid, HStack, Tabs, Tag, Tooltip, VStack } from '@navikt/ds-react'
import { Link, Outlet, useNavigate } from 'react-router'
import { formatIsoTimestamp } from '~/common/date'
import { decodeAktivitetStatus } from '~/common/decode'
import { decodeAktivitet, decodeBehandling } from '~/common/decodeBehandling'
import { Entry } from '~/components/entry/Entry'
import type { AktivitetDTO, BehandlingDto } from '~/types'
import UkjenteAktivitetstyperVarsel from './UkjenteAktivitetstyperVarsel'

export type Props = {
  behandling: BehandlingDto
  aktivitet: AktivitetDTO
  pathname: string
}

export default function AktivitetCard(props: Props) {
  const getCurrentChild = () => {
    const strings = props.pathname.split('/').slice(-2)
    const childPath = strings[0]
    if (childPath === '' || !Number.isNaN(+childPath)) {
      return ''
    } else {
      return strings.join('/')
    }
  }

  const navigate = useNavigate()

  return (
    <>
      <Heading size={'large'}>
        {`${decodeBehandling(props.behandling.type)} - ${decodeAktivitet(props.aktivitet.type)}`}
        <Detail>{props.aktivitet.type}</Detail>
      </Heading>
      <VStack gap={'space-16'}>
        {props.aktivitet.erUkjentAktivitetstype &&
          (props.behandling.status === 'FULLFORT' ? (
            <HStack>
              <Tag size="small" variant="outline" data-color="neutral">
                Ukjent aktivitet
              </Tag>
            </HStack>
          ) : (
            <UkjenteAktivitetstyperVarsel gjelderAktivitet />
          ))}
        <Box
          background={'raised'}
          borderRadius={'12'}
          borderWidth={'1'}
          borderColor={'neutral-subtleA'}
          padding={'space-16'}
        >
          <HGrid columns={{ md: 2, lg: 3, xl: 4 }} gap="space-24">
            <Entry labelText={'BehandlingId'}>
              <HStack align="start">
                <Link to={`/behandling/${props.behandling.behandlingId}`}>{props.behandling.behandlingId}</Link>
                <Tooltip content="Kopier behandlingsidentifikator">
                  <CopyButton copyText={props.behandling.behandlingId.toString()} size={'xsmall'} />
                </Tooltip>
              </HStack>
            </Entry>
            <Entry labelText={'AktivitetId'}>
              <HStack align="start">
                {props.aktivitet.aktivitetId}
                <Tooltip content="Kopier aktivitetsidentifikator">
                  <CopyButton copyText={props.aktivitet.aktivitetId.toString()} size={'xsmall'} />
                </Tooltip>
              </HStack>
            </Entry>
            <Entry labelText={'Status'}>{decodeAktivitetStatus(props.aktivitet.status)}</Entry>
            <Entry labelText={'Funksjonell identifikator'}>{props.aktivitet.funksjonellIdentifikator}</Entry>

            <Entry labelText={'Opprettet'}>{formatIsoTimestamp(props.aktivitet.opprettet)}</Entry>
            <Entry labelText={'Siste kjøring'}>{formatIsoTimestamp(props.aktivitet.sisteAktiveringsdato)}</Entry>
            <Entry labelText={'Utsatt til'}>{formatIsoTimestamp(props.aktivitet.utsattTil)}</Entry>

            <Entry labelText={'Antall ganger kjørt'}>{props.aktivitet.antallGangerKjort}</Entry>
            <Entry labelText={'Vent på foregående aktiviteter'}>
              {props.aktivitet.ventPaForegaendeAktiviteter ? 'ja' : 'nei'}
            </Entry>
          </HGrid>
        </Box>
        <Box
          background={'raised'}
          style={{ padding: '6px', marginTop: '12px' }}
          borderColor={'neutral-subtle'}
          borderWidth={'1'}
          borderRadius={'4'}
          shadow={'dialog'}
        >
          <Tabs
            value={getCurrentChild()}
            onChange={(value) => {
              navigate(`./${value}`)
            }}
          >
            <Tabs.List>
              <Tabs.Tab value="felt/input" label="Input" icon={<InboxDownIcon />} />
              <Tabs.Tab value="felt/output" label="Output" icon={<InboxUpIcon />} />
              <Tabs.Tab value="felt/message" label="Message" icon={<EnvelopeClosedIcon />} />
            </Tabs.List>
            <Outlet />
          </Tabs>
        </Box>
      </VStack>
    </>
  )
}
