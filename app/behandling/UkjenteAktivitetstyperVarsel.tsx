import { BodyLong, List, LocalAlert } from '@navikt/ds-react'

export default function UkjenteAktivitetstyperVarsel({
  gjelderAktivitet = false,
  ukjenteAktivitetstyper = [],
}: {
  gjelderAktivitet?: boolean
  ukjenteAktivitetstyper?: string[]
}) {
  return (
    <LocalAlert status="error">
      <LocalAlert.Header>
        <LocalAlert.Title as="h2">
          {gjelderAktivitet
            ? 'Denne aktiviteten er av en ukjent type'
            : 'Behandlingen inneholder ukjente aktivitetstyper'}
        </LocalAlert.Title>
      </LocalAlert.Header>
      <LocalAlert.Content>
        {gjelderAktivitet ? (
          <BodyLong>Behandlingen kan ikke fullføres før denne aktivitetstypen er lagt til i PEN.</BodyLong>
        ) : (
          <BodyLong>
            Behandlingen kan ikke fullføres så lenge den inneholder ukjente aktivitetstyper. For å rette dette må de
            ukjente aktivitetstypene legges til i PEN.
          </BodyLong>
        )}
        {ukjenteAktivitetstyper.length > 0 && (
          <List as="ul">
            {ukjenteAktivitetstyper.map((type) => (
              <List.Item key={type}>
                <code>{type}</code>
              </List.Item>
            ))}
          </List>
        )}
      </LocalAlert.Content>
    </LocalAlert>
  )
}
