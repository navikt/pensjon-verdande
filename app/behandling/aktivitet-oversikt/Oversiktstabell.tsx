import { Box, Detail, Table } from '@navikt/ds-react'
import type { ReactNode } from 'react'

export type Kolonne<T> = [overskrift: string, verdi: (rad: T) => ReactNode]

export function Oversiktstabell<T extends { id: string }>({
  tittel,
  rader,
  kolonner,
}: {
  tittel: string
  rader: T[]
  kolonner: Kolonne<T>[]
}) {
  return (
    <Box overflowX="auto">
      <Table size="small" zebraStripes>
        <Detail as="caption" visuallyHidden>
          {tittel}
        </Detail>
        <Table.Header>
          <Table.Row>
            {kolonner.map(([navn]) => (
              <Table.ColumnHeader key={navn}>{navn}</Table.ColumnHeader>
            ))}
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {rader.map((rad) => (
            <Table.Row key={rad.id}>
              {kolonner.map(([navn, verdi]) => (
                <Table.DataCell key={navn}>{verdi(rad) ?? '–'}</Table.DataCell>
              ))}
            </Table.Row>
          ))}
        </Table.Body>
      </Table>
    </Box>
  )
}
