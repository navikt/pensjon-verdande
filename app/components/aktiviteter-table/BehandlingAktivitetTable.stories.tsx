import type { Meta, StoryObj } from '@storybook/react'
import { expect } from 'storybook/test'
import { mockAktivitetDto, mockPageResponse } from '../../../.storybook/mocks/data'
import { withRouter } from '../../../.storybook/mocks/router'
import BehandlingAktivitetTable from './BehandlingAktivitetTable'

const meta = {
  title: 'Komponenter/BehandlingAktivitetTable',
  component: BehandlingAktivitetTable,
  decorators: [withRouter],
} satisfies Meta<typeof BehandlingAktivitetTable>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    behandlingId: '12345',
    erBehandlingFullfort: false,
    aktiviteterPage: mockPageResponse([
      mockAktivitetDto({
        aktivitetId: 200001,
        type: 'HentGrunnlag',
        status: 'FULLFORT',
        antallGangerKjort: 1,
      }),
      mockAktivitetDto({
        aktivitetId: 200002,
        type: 'BeregnYtelse',
        status: 'UNDER_BEHANDLING',
        antallGangerKjort: 3,
        opprettet: '2024-06-15T09:10:00',
        sisteAktiveringsdato: '2024-06-15T10:30:00',
      }),
      mockAktivitetDto({
        aktivitetId: 200003,
        type: 'Iverksett',
        status: 'OPPRETTET',
        antallGangerKjort: 0,
        ventPaForegaendeAktiviteter: true,
      }),
      mockAktivitetDto({
        aktivitetId: 200004,
        type: 'Alde_UkjentAktivitetForTest',
        erUkjentAktivitetstype: true,
        status: 'OPPRETTET',
      }),
    ]),
  },
}

export const FullfortBehandling: Story = {
  args: {
    ...Default.args,
    erBehandlingFullfort: true,
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Ukjent aktivitet')).toHaveAttribute('data-color', 'neutral')
  },
}
