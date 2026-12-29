// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { RevisjonsloggTabell } from '~/behandling/aktivitet-oversikt/RevisjonsloggTabell'
import { AuditGroupedTable } from './AuditGroupedTable'
import { AuditTable } from './AuditTable'
import type { BehandlingAuditDTO, BehandlingAuditGroupedDTO } from './audit.types'

const tidspunkt = '2026-01-02T10:00:00'
const felles = {
  navident: 'Z000001',
  handling: 'SE_AKTIVITET_ALDE_GRUNNLAG',
  handlingType: 'LES',
  behandlingId: 123,
  behandlingType: 'FleksibelApSak',
  behandlingStatus: 'UNDER_BEHANDLING',
  aktivitetId: 456,
  aktivitetstatus: 'FULLFORT',
}

const rad: BehandlingAuditDTO = { ...felles, id: 'audit-1', tidspunkt, handlingDekode: 'Se grunnlag' }
const gruppertRad: BehandlingAuditGroupedDTO = {
  ...felles,
  handlingDecode: 'Se grunnlag',
  antall: 1,
  forsteTidspunkt: tidspunkt,
  sisteTidspunkt: tidspunkt,
}
const side = { number: 0, size: 20, totalElements: 1, totalPages: 1, hasNext: false, hasPrevious: false }

describe('aktivitetsstatus fra PEN', () => {
  afterEach(cleanup)

  it('viser dekodet status i revisjonsloggen for aktiviteten', () => {
    render(<RevisjonsloggTabell tittel="Revisjonslogg" rader={[rad]} />)

    expect(screen.getByRole('cell', { name: 'Fullfort' })).toBeTruthy()
  })

  it.each([
    [
      'ordinær',
      () => (
        <AuditTable
          page={{ ...side, content: [rad] }}
          sort={{ orderBy: 'tidspunkt', direction: 'descending' }}
          onSortChange={vi.fn()}
        />
      ),
    ],
    [
      'gruppert',
      () => (
        <AuditGroupedTable
          page={{ ...side, content: [gruppertRad] }}
          sort={{ orderBy: 'sisteTidspunkt', direction: 'descending' }}
          onSortChange={vi.fn()}
        />
      ),
    ],
  ] as const)('viser status i auditloggen (%s)', (_visning, Tabell) => {
    render(
      <MemoryRouter>
        <Tabell />
      </MemoryRouter>,
    )
    fireEvent.click(screen.getByRole('button', { expanded: false, name: /vis mer/i }))

    expect(screen.getByText('FULLFORT')).toBeTruthy()
  })
})
