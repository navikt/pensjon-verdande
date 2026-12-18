import type { Meta, StoryObj } from '@storybook/react'
import { mockBehandlingDto, mockBehandlingerPage } from '../../.storybook/mocks/data'
import { renderWithLoader } from '../../.storybook/mocks/router'
import AfpPrivatSoknadMigrering from './afp-privat-soknad-migrering'

const meta: Meta = {
  title: 'Sider/AFP privat søknadsmigrering',
  component: AfpPrivatSoknadMigrering,
}
export default meta
type Story = StoryObj

const fullfort = mockBehandlingDto({
  type: 'AfpPrivatSoknadMigreringBatchBehandling',
  status: 'FULLFORT',
  fnr: null,
  sakId: null,
  kravId: null,
  ansvarligTeam: null,
})

export const Historikk: Story = {
  render: () =>
    renderWithLoader(AfpPrivatSoknadMigrering, {
      behandlinger: mockBehandlingerPage([fullfort]),
      ufullfort: null,
    }),
}

export const IngenKjoringer: Story = {
  render: () =>
    renderWithLoader(AfpPrivatSoknadMigrering, {
      behandlinger: mockBehandlingerPage([]),
      ufullfort: null,
    }),
}

export const UfullfortKjoring: Story = {
  render: () => {
    const ufullfort = { ...fullfort, status: 'STOPPET' }
    return renderWithLoader(AfpPrivatSoknadMigrering, {
      behandlinger: mockBehandlingerPage([ufullfort]),
      ufullfort,
    })
  },
}
