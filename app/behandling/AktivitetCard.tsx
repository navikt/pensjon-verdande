import {
  CogIcon,
  EnvelopeClosedIcon,
  ExternalLinkIcon,
  FileCheckmarkIcon,
  FileTextIcon,
  InboxDownIcon,
  InboxUpIcon,
  ReceiptIcon,
  TasklistIcon,
} from '@navikt/aksel-icons'
import {
  Link as AkselLink,
  Alert,
  Box,
  Button,
  CopyButton,
  Detail,
  Heading,
  HGrid,
  HStack,
  Tabs,
  Tag,
  Tooltip,
  VStack,
} from '@navikt/ds-react'
import { Link, Outlet, useNavigate } from 'react-router'
import type { MeResponse } from '~/brukere/brukere'
import { formatBehandlingstid, formatIsoTimestamp } from '~/common/date'
import { decodeAktivitetStatus, decodeAktivitetStatusToVariant, decodeAldeBehandlingState } from '~/common/decode'
import { decodeAktivitet, decodeBehandling } from '~/common/decodeBehandling'
import { Entry } from '~/components/entry/Entry'
import { harRolle } from '~/components/venstre-meny/VenstreMeny'
import type { AktivitetDTO, BehandlingDto } from '~/types'
import UkjenteAktivitetstyperVarsel from './UkjenteAktivitetstyperVarsel'

export type Props = {
  behandling: BehandlingDto
  aktivitet: AktivitetDTO
  pathname: string
  aldeAktivitetUrl?: string
  nowIso: string
  me?: MeResponse
}

export type AktivitetOutletContext = { erAldeKjoring: boolean }

export default function AktivitetCard(props: Props) {
  const [parent, child] = props.pathname.split('/').filter(Boolean).slice(-2)
  const currentTab =
    parent === 'felt' || parent === 'oversikt' ? `${parent}/${child}` : child === 'kjoringer' ? child : ''
  const outletContext: AktivitetOutletContext = { erAldeKjoring: !!props.behandling.erAldeBehandling }

  const navigate = useNavigate()
  const { aldeStatus, aldeMetadata, sisteKjoring, status, utsattTil } = props.aktivitet
  const aktiv = status === 'OPPRETTET' || status === 'UNDER_BEHANDLING'
  const manuell = aldeStatus?.state === 'MANUELL_BEHANDLING'
  const avventerGrunnlag = aldeStatus?.state === 'AVVENTER_GRUNNLAG'
  const tidSidenSisteKjoring =
    aktiv && (manuell || (avventerGrunnlag && !utsattTil)) && sisteKjoring
      ? formatBehandlingstid(sisteKjoring.avsluttet, null, props.nowIso)
      : undefined

  return (
    <Box>
      <Heading size="large" spacing>
        {`${decodeBehandling(props.behandling.type)} - ${decodeAktivitet(props.aktivitet.type)}`}
        <Detail>{props.aktivitet.typekode}</Detail>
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
          <VStack gap="space-24">
            <VStack gap="space-12">
              <HGrid columns={{ xs: 1, sm: 2, lg: 3 }} gap="space-24">
                <Entry labelText={aldeStatus ? 'Aktivitetsstatus' : 'Status'}>
                  <Tag variant={decodeAktivitetStatusToVariant(status)}>{decodeAktivitetStatus(status)}</Tag>
                </Entry>
                {aldeStatus && (
                  <Entry labelText="Alde-tilstand">
                    <Tag size="small" data-color="meta-purple" variant="outline">
                      {decodeAldeBehandlingState(aldeStatus.state)}
                    </Tag>
                  </Entry>
                )}
              </HGrid>
              {aktiv && manuell && aldeStatus.harValideringsfeil && (
                <Alert variant="warning" size="small">
                  Vurderingen feilet i validering. Aktiviteten venter på en ny manuell vurdering.
                </Alert>
              )}
              {aktiv && avventerGrunnlag && <Detail>Venter på grunnlag.</Detail>}
            </VStack>
            <HGrid columns={{ xs: 1, lg: 2, xl: 3 }} gap="space-16">
              <Box background="neutral-softA" borderRadius="8" padding="space-16">
                <VStack gap="space-12">
                  <Heading size="xsmall" level="2">
                    Tidspunkter
                  </Heading>
                  <Entry labelText="Opprettet">{formatIsoTimestamp(props.aktivitet.opprettet)}</Entry>
                  <Entry labelText="Siste registrerte kjøring">
                    {sisteKjoring ? (
                      <>
                        {formatIsoTimestamp(sisteKjoring.startet, false, 'Europe/Oslo')}
                        {sisteKjoring.feilet && <Detail>Kjøringen feilet</Detail>}
                      </>
                    ) : (
                      'Ingen registrert kjøring'
                    )}
                  </Entry>
                  {(!manuell || !aktiv) && (!aldeStatus || utsattTil) && (
                    <Entry labelText="Utsatt til">{formatIsoTimestamp(utsattTil)}</Entry>
                  )}
                  {tidSidenSisteKjoring && (
                    <Entry labelText="Tid siden siste registrerte kjøring">
                      <span title={tidSidenSisteKjoring.title}>{tidSidenSisteKjoring.display}</span>
                    </Entry>
                  )}
                </VStack>
              </Box>
              <Box background="neutral-softA" borderRadius="8" padding="space-16">
                <VStack gap="space-12">
                  <Heading size="xsmall" level="2">
                    Identifikatorer
                  </Heading>
                  <Entry labelText="BehandlingId">
                    <HStack align="start">
                      <AkselLink as={Link} to={`/behandling/${props.behandling.behandlingId}`}>
                        {props.behandling.behandlingId}
                      </AkselLink>
                      <Tooltip content="Kopier behandlingsidentifikator">
                        <CopyButton copyText={props.behandling.behandlingId.toString()} size="xsmall" />
                      </Tooltip>
                    </HStack>
                  </Entry>
                  <Entry labelText="AktivitetId">
                    <HStack align="start">
                      {props.aktivitet.aktivitetId}
                      <Tooltip content="Kopier aktivitetsidentifikator">
                        <CopyButton copyText={props.aktivitet.aktivitetId.toString()} size="xsmall" />
                      </Tooltip>
                    </HStack>
                  </Entry>
                  <Entry labelText="Funksjonell identifikator">{props.aktivitet.funksjonellIdentifikator}</Entry>
                  {aldeMetadata && <Entry labelText="Visningsnavn i Alde">{aldeMetadata.friendlyName}</Entry>}
                  {aldeMetadata?.handlerName && (
                    <Entry labelText="Handlernavn i Alde">
                      <code>{aldeMetadata.handlerName}</code>
                    </Entry>
                  )}
                </VStack>
              </Box>
              <Box background="neutral-softA" borderRadius="8" padding="space-16">
                <VStack gap="space-12">
                  <Heading size="xsmall" level="2">
                    Kjøring
                  </Heading>
                  <Entry labelText="Antall ganger kjørt">{props.aktivitet.antallGangerKjort}</Entry>
                  <Entry labelText="Vent på foregående aktiviteter">
                    {props.aktivitet.ventPaForegaendeAktiviteter ? 'ja' : 'nei'}
                  </Entry>
                </VStack>
              </Box>
            </HGrid>
          </VStack>
        </Box>
        {props.aldeAktivitetUrl && (
          <HStack gap="space-16">
            <Button as="span" size="small" variant="tertiary">
              <AkselLink href={props.aldeAktivitetUrl} target="_blank" rel="noopener noreferrer">
                Åpne i Alde
                <ExternalLinkIcon aria-hidden />
              </AkselLink>
            </Button>
          </HStack>
        )}
        <Box
          background={'raised'}
          style={{ padding: '6px', marginTop: '12px' }}
          borderColor={'neutral-subtle'}
          borderWidth={'1'}
          borderRadius={'4'}
          shadow={'dialog'}
        >
          <Tabs
            value={currentTab}
            onChange={(value) => {
              navigate(`./${value}`)
            }}
          >
            <Tabs.List>
              <Tabs.Tab value="kjoringer" label="Kjøringer" icon={<CogIcon />} />
              <Tabs.Tab value="felt/input" label="Input" icon={<InboxDownIcon />} />
              <Tabs.Tab value="felt/output" label="Output" icon={<InboxUpIcon />} />
              <Tabs.Tab value="felt/message" label="Message" icon={<EnvelopeClosedIcon />} />
              {aldeStatus && <Tabs.Tab value="felt/alde-grunnlag" label="Alde-grunnlag" icon={<FileTextIcon />} />}
              {aldeStatus && (
                <Tabs.Tab value="felt/alde-vurdering" label="Alde-vurdering" icon={<FileCheckmarkIcon />} />
              )}
              <Tabs.Tab value="oversikt/manuelleOppgaver" label="Manuelle oppgaver" icon={<TasklistIcon />} />
              <Tabs.Tab value="oversikt/brevbestillinger" label="Brevbestillinger" icon={<EnvelopeClosedIcon />} />
              {harRolle(props.me, 'VERDANDE_ADMIN') && (
                <Tabs.Tab value="oversikt/audit" label="Revisjonslogg" icon={<ReceiptIcon />} />
              )}
            </Tabs.List>
            <Outlet context={outletContext} />
          </Tabs>
        </Box>
      </VStack>
    </Box>
  )
}
