import { Alert, BodyLong, Button, Dialog, Heading, List, Textarea, VStack } from '@navikt/ds-react'
import { useEffect, useId, useRef, useState } from 'react'
import { data, type ShouldRevalidateFunction, useFetcher, useRevalidator } from 'react-router'
import invariant from 'tiny-invariant'
import xmlFormat from 'xml-formatter'
import { z } from 'zod'
import { formatIsoTimestamp } from '~/common/date'
import { toNormalizedError } from '~/common/error'
import { replaceTemplates } from '~/common/replace-templates'
import { Entry } from '~/components/entry/Entry'
import { apiGet, apiGetRawStringOrUndefined, apiPost } from '~/services/api.server'
import type { Route } from './+types/behandling.$behandlingId.aktivitet.$aktivitetId.felt.$felt'

const AKSEPTERTE_FELTER = ['input', 'message', 'output'] as const

const aldeFeltTilPen = {
  'alde-grunnlag': 'grunnlag',
  'alde-vurdering': 'vurdering',
} as const

type AldeRutefelt = keyof typeof aldeFeltTilPen
type AldeFelt = (typeof aldeFeltTilPen)[AldeRutefelt]
type AldeInnsyn = {
  data?: unknown
  grunnlagInnhentet?: string | null
  vurderingstidspunkt?: string | null
  vurdertAv?: string | null
  vurdertManuelt?: boolean | null
  vurderingErUtkast?: boolean | null
  begrunnelse?: string | null
  validering?: { feil: { melding: string; felt?: string | null }[] } | null
}

const erAldeFelt = (felt: string | undefined): felt is AldeRutefelt =>
  felt !== undefined && Object.hasOwn(aldeFeltTilPen, felt)
const aldeInnsynUrl = (behandlingId: string, aktivitetId: string, felt: AldeFelt) =>
  `/api/behandling/${encodeURIComponent(behandlingId)}/aktivitet/${encodeURIComponent(aktivitetId)}/alde/${felt}`

const formSchema = z.object({
  begrunnelse: z.string().trim().min(10, 'Begrunnelsen må være minst 10 tegn').max(4000, 'Begrunnelsen er for lang'),
})

export const headers = () => ({ 'Cache-Control': 'no-store' })

const erAkseptertFelt = (x: unknown): x is (typeof AKSEPTERTE_FELTER)[number] =>
  typeof x === 'string' && (AKSEPTERTE_FELTER as readonly string[]).includes(x)

export const loader = async ({ params, request }: Route.LoaderArgs) => {
  const { behandlingId, aktivitetId, felt } = params

  invariant(behandlingId, 'Mangler parameter behandlingId')
  invariant(aktivitetId, 'Mangler parameter aktivitetId')
  invariant(felt, 'Mangler parameter felt')

  if (erAldeFelt(felt)) {
    const aldeFelt = aldeFeltTilPen[felt]
    try {
      return {
        felt: aldeFelt,
        innsyn: await apiGet<AldeInnsyn>(aldeInnsynUrl(behandlingId, aktivitetId, aldeFelt), request),
      }
    } catch (e) {
      const status = toNormalizedError(e)?.status
      if (status === 403) {
        return { felt: aldeFelt, innsyn: null, avvist: true }
      }
      if (status === 422) {
        return { felt: aldeFelt, innsyn: null }
      }
      throw e
    }
  }

  if (!erAkseptertFelt(felt)) {
    throw new Error(`Ukjent felt '${String(felt)}'`)
  }

  const url = replaceTemplates('/api/behandling/{behandlingId}/aktivitet/{aktivitetId}/{felt}' as const, {
    behandlingId,
    aktivitetId,
    felt,
  })

  const value = await apiGetRawStringOrUndefined(url, request)

  return {
    value,
  }
}

export const action = async ({ params: { behandlingId, aktivitetId, felt }, request }: Route.ActionArgs) => {
  if (!behandlingId || !aktivitetId || !erAldeFelt(felt)) {
    throw new Response(null, { status: 404 })
  }
  const form = formSchema.safeParse(Object.fromEntries(await request.formData()))
  if (!form.success) {
    return { errors: z.flattenError(form.error) }
  }
  try {
    const url = aldeInnsynUrl(behandlingId, aktivitetId, aldeFeltTilPen[felt])
    const aldeInnsyn = await apiPost<AldeInnsyn>(url, form.data, request)
    invariant(aldeInnsyn, 'Mangler Alde-innsyn i svaret fra PEN')
    return data({ aldeInnsyn }, { headers: headers() })
  } catch (e) {
    if (toNormalizedError(e)?.status === 403) {
      return data({ avvist: true }, { status: 403, headers: headers() })
    }
    throw e
  }
}

export const shouldRevalidate: ShouldRevalidateFunction = ({
  actionResult,
  currentUrl,
  nextUrl,
  formAction,
  defaultShouldRevalidate,
}) => {
  if (
    actionResult &&
    typeof actionResult === 'object' &&
    'aldeInnsyn' in actionResult &&
    formAction &&
    new URL(formAction, currentUrl).pathname === currentUrl.pathname &&
    currentUrl.pathname === nextUrl.pathname &&
    currentUrl.search === nextUrl.search
  ) {
    return false
  }
  return defaultShouldRevalidate
}

const jaNei = (value?: boolean | null) => (value == null ? '–' : value ? 'Ja' : 'Nei')

type Innsynsstatus = { innsyn: AldeInnsyn | null; avvist?: boolean }

function AldeFeltvisning({ felt, innsynsstatus }: { felt: AldeFelt; innsynsstatus: Innsynsstatus }) {
  const fetcher = useFetcher<typeof action>()
  const { revalidate } = useRevalidator()
  const [open, setOpen] = useState(true)
  const [statusVedInnsending, setStatusVedInnsending] = useState<Innsynsstatus>()
  const behandletResultat = useRef<typeof fetcher.data>(undefined)
  const formId = useId()
  const resultat = fetcher.data
  const gjeldendeResultat = innsynsstatus === statusVedInnsending ? resultat : undefined
  const innsyn =
    innsynsstatus.innsyn ??
    (gjeldendeResultat && 'aldeInnsyn' in gjeldendeResultat ? gjeldendeResultat.aldeInnsyn : null)
  const begrunnelsesfeil = resultat && 'errors' in resultat ? resultat.errors.fieldErrors.begrunnelse : undefined

  useEffect(() => {
    if (
      fetcher.state !== 'idle' ||
      !resultat ||
      !('aldeInnsyn' in resultat) ||
      behandletResultat.current === resultat
    ) {
      return
    }
    behandletResultat.current = resultat
    // Et 422-svar som kom under innsendingen kan være eldre enn det vellykkede innsynet.
    if (
      statusVedInnsending &&
      innsynsstatus !== statusVedInnsending &&
      !innsynsstatus.innsyn &&
      !innsynsstatus.avvist
    ) {
      void revalidate()
    }
  }, [fetcher.state, innsynsstatus, resultat, revalidate, statusVedInnsending])

  if (innsynsstatus.avvist || (gjeldendeResultat && 'avvist' in gjeldendeResultat)) {
    return (
      <VStack padding="space-16">
        <Alert variant="warning">Du har ikke tilgang til å se Alde-{felt} for denne aktiviteten.</Alert>
      </VStack>
    )
  }

  if (innsyn) {
    const valideringsfeil = felt === 'vurdering' ? (innsyn.validering?.feil ?? []) : []
    return (
      <VStack gap="space-12" padding="space-16">
        {valideringsfeil.length > 0 && (
          <Alert variant="warning" size="small">
            <Heading size="xsmall" level="3">
              Valideringsfeil
            </Heading>
            <List>
              {valideringsfeil.map(({ melding, felt }, indeks) => (
                <List.Item key={indeks}>
                  {felt && <code>{felt}: </code>}
                  {melding}
                </List.Item>
              ))}
            </List>
          </Alert>
        )}
        {felt === 'grunnlag' ? (
          <Entry labelText="Grunnlag innhentet">{formatIsoTimestamp(innsyn.grunnlagInnhentet) ?? '–'}</Entry>
        ) : (
          <>
            <Entry labelText="Vurderingstidspunkt">{formatIsoTimestamp(innsyn.vurderingstidspunkt) ?? '–'}</Entry>
            <Entry labelText="Vurdert av">{innsyn.vurdertAv ?? '–'}</Entry>
            <Entry labelText="Vurdert manuelt">{jaNei(innsyn.vurdertManuelt)}</Entry>
            <Entry labelText="Vurdering er utkast">{jaNei(innsyn.vurderingErUtkast)}</Entry>
            {innsyn.begrunnelse && (
              <VStack gap="space-4">
                <Heading size="xsmall" level="3">
                  Begrunnelse for vurderingen
                </Heading>
                <BodyLong style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{innsyn.begrunnelse}</BodyLong>
              </VStack>
            )}
          </>
        )}
        <Heading size="xsmall" level="3">
          Data
        </Heading>
        {innsyn.data == null ? <span>Ingen lagrede data.</span> : <pre>{JSON.stringify(innsyn.data, null, 2)}</pre>}
      </VStack>
    )
  }

  return (
    <VStack align="start" padding="space-16">
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Oppgi begrunnelse
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <Dialog.Popup>
          <Dialog.Header>
            <Dialog.Title>Begrunnelse kreves</Dialog.Title>
            <Dialog.Description>
              Du må oppgi en begrunnelse første gang du ser {felt} for denne aktiviteten. Legg gjerne ved lenke til
              Jira, Slack eller liknende.
            </Dialog.Description>
          </Dialog.Header>
          <Dialog.Body>
            <fetcher.Form id={formId} method="post" onSubmit={() => setStatusVedInnsending(innsynsstatus)}>
              <Textarea label="Begrunnelse" name="begrunnelse" error={begrunnelsesfeil} />
            </fetcher.Form>
          </Dialog.Body>
          <Dialog.Footer>
            <Dialog.CloseTrigger>
              <Button type="button" variant="secondary">
                Avbryt
              </Button>
            </Dialog.CloseTrigger>
            <Button type="submit" form={formId} loading={fetcher.state !== 'idle'}>
              Hent {felt}
            </Button>
          </Dialog.Footer>
        </Dialog.Popup>
      </Dialog>
    </VStack>
  )
}

export default function Felt({ loaderData, params }: Route.ComponentProps) {
  if (loaderData.felt) {
    return (
      <AldeFeltvisning
        key={`${params.behandlingId}/${params.aktivitetId}/${loaderData.felt}`}
        felt={loaderData.felt}
        innsynsstatus={loaderData}
      />
    )
  }

  const { value } = loaderData

  try {
    if (!value) {
      return <pre></pre>
    } else if (value.startsWith('<?xml')) {
      return <pre>{xmlFormat(value)}</pre>
    } else {
      return <pre>{JSON.stringify(value, null, 2)}</pre>
    }
  } catch (_error) {
    return <pre>{value}</pre>
  }
}
