import type { Meta, StoryObj } from '@storybook/react'
import { expect } from 'storybook/test'
import { decodeAktivitet } from '~/common/decodeBehandling'
import { mockBehandlingKjoringDto, mockPageResponse } from '../../../.storybook/mocks/data'
import { withRouter } from '../../../.storybook/mocks/router'
import { BehandlingKjoringerTable } from './BehandlingKjoringerTable'

const meta = {
  title: 'Komponenter/BehandlingKjoringerTable',
  component: BehandlingKjoringerTable,
  decorators: [withRouter],
} satisfies Meta<typeof BehandlingKjoringerTable>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: {
    kjoringerPage: mockPageResponse([
      mockBehandlingKjoringDto({
        behandlingKjoringId: 300001,
        aktivitetId: 200001,
        aktivitetType: 'HentGrunnlag',
        startet: '2024-06-15T10:00:00',
        avsluttet: '2024-06-15T10:00:02',
      }),
      mockBehandlingKjoringDto({
        behandlingKjoringId: 300002,
        aktivitetId: 200002,
        aktivitetType: 'BeregnYtelse',
        startet: '2024-06-15T10:00:03',
        avsluttet: '2024-06-15T10:00:05',
        feilmelding: 'NullPointerException i BeregnYtelse',
        stackTrace: 'java.lang.NullPointerException\n  at BeregnYtelse.run(BeregnYtelse.java:42)',
      }),
    ]),
    erAldeKjoring: false,
  },
}

export const AldeKjoring: Story = {
  args: {
    kjoringerPage: mockPageResponse([
      mockBehandlingKjoringDto({
        behandlingKjoringId: 300001,
        aktivitetId: 200001,
        aktivitetType: 'AldeBehandling',
        startet: '2024-06-15T10:00:00',
        avsluttet: '2024-06-15T10:00:03',
        aldeStartState: 'HENT_GRUNNLAG',
        aldeEndState: 'PROSESSER_VURDERING',
      }),
    ]),
    erAldeKjoring: true,
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('columnheader', { name: 'Aktivitet' })).toBeVisible()
    await expect(canvas.getByRole('cell', { name: decodeAktivitet('AldeBehandling') })).toBeVisible()
  },
}

export const PaaAktivitetssiden: Story = {
  args: { ...AldeKjoring.args, aktivitetsavgrenset: true },
  play: async ({ canvas, canvasElement, userEvent }) => {
    await expect(canvas.queryByRole('columnheader', { name: 'Aktivitet' })).not.toBeInTheDocument()
    await expect(canvas.queryByRole('cell', { name: decodeAktivitet('AldeBehandling') })).not.toBeInTheDocument()
    await userEvent.click(canvas.getByRole('button', { name: 'Kjøringmeny' }))
    const meny = canvasElement.ownerDocument.body
    await expect(meny).toHaveTextContent('Se logger')
    await expect(meny).not.toHaveTextContent('Gå til aktivitet')
  },
}
