import type { Meta, StoryObj } from '@storybook/react'
import { expect } from 'storybook/test'
import { renderWithLoader } from '../../../.storybook/mocks/router'
import Alderspensjonssoknader from './soknader'

const meta: Meta = {
  title: 'Sider/Alderspensjon/Førstegangsbehandling søknader',
  component: Alderspensjonssoknader,
}

export default meta
type Story = StoryObj<{ ukjentAktivitet?: boolean; erFullfort?: boolean }>

export const Default: Story = {
  render: ({ ukjentAktivitet = false, erFullfort = false }) =>
    renderWithLoader(Alderspensjonssoknader, {
      aldeBehandlingUrlTemplate: undefined,
      nowIso: new Date().toISOString(),
      page: {
        content: [
          {
            behandlingId: 3001,
            uuid: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
            sisteKjoring: '2024-06-15T10:30:00',
            utsattTil: null,
            opprettet: '2024-06-15T09:00:00',
            stoppet: null,
            ferdig: erFullfort ? '2024-06-15T10:30:00' : null,
            status: erFullfort ? 'FULLFORT' : 'UNDER_BEHANDLING',
            aldeStatus: ukjentAktivitet ? null : 'VENTER_MASKINELL',
            harUkjenteAktivitetstyper: ukjentAktivitet,
            nesteAktiviteter: ukjentAktivitet ? null : ['HentGrunnlag'],
            kontrollpunkter: [],
            feilmelding: null,
            stackTrace: null,
            sakId: 50001,
            kravId: 60001,
            enhetId: null,
            enhetsNavn: null,
            behandlingstype: 'AUTO',
            onsketVirkningsdato: '2024-07-01',
            erAldeBehandling: ukjentAktivitet ? null : false,
            erMuligAldeBehandling: ukjentAktivitet ? null : false,
            isVurderSamboerUnderBehandling: false,
          },
        ],
        totalPages: 1,
        totalElements: 1,
        first: true,
        last: true,
        size: 20,
        number: 0,
        numberOfElements: 1,
        pageable: { pageNumber: 0, pageSize: 20 },
      },
      pageIndex: 0,
      pageSize: 20,
      psakSakUrlTemplate: 'https://psak.example.com/sak/{sakId}',
      kildeOppsummering: [],
      fomDato: '2024-05-15',
      tomDato: '2024-06-15',
    }),
}

export const UkjentAktivitet: Story = {
  ...Default,
  args: { ukjentAktivitet: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Behandlingen inneholder en ukjent aktivitetstype.')).toBeVisible()
  },
}

export const UkjentAktivitetFullfort: Story = {
  ...Default,
  args: { ukjentAktivitet: true, erFullfort: true },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('Ukjent aktivitet')).toHaveAttribute('data-color', 'neutral')
    await expect(canvas.queryByText('Behandlingen inneholder en ukjent aktivitetstype.')).not.toBeInTheDocument()
  },
}

export const Empty: Story = {
  render: () =>
    renderWithLoader(Alderspensjonssoknader, {
      aldeBehandlingUrlTemplate: undefined,
      nowIso: new Date().toISOString(),
      page: {
        content: [],
        totalPages: 0,
        totalElements: 0,
        first: true,
        last: true,
        size: 20,
        number: 0,
        numberOfElements: 0,
        pageable: { pageNumber: 0, pageSize: 20 },
      },
      pageIndex: 0,
      pageSize: 20,
      psakSakUrlTemplate: 'https://psak.example.com/sak/{sakId}',
      kildeOppsummering: [],
      fomDato: '2024-05-15',
      tomDato: '2024-06-15',
    }),
}
