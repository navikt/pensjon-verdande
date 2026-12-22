import type { Meta, StoryObj } from '@storybook/react'
import { createRoutesStub, data, redirect } from 'react-router'
import { expect, fn, userEvent, within } from 'storybook/test'
import EndretOpptjeningArligUttrekk from './opptjening.arlig.omregning'

const mockData = {
  ekskluderteSaker: [
    { sakId: '11111111', kommentar: 'Manuell håndtering' },
    { sakId: '22222222', kommentar: undefined },
  ],
  innevaerendeAar: 2024,
  aarListe: [2025, 2024, 2023],
  defaultOpptjeningsaar: 2023,
}

const meta: Meta = {
  title: 'Sider/Opptjening/Årlig omregning',
  component: EndretOpptjeningArligUttrekk,
}

export default meta
type Story = StoryObj

const testSak = { sakId: '33333333', grunnlagType: 'INN_LON' }
const hentUtplukk = fn(() => ({ utplukketSaker: [testSak] }))
const hentUtplukkMedFeil = () => data({ feil: 'Kunne ikke hente utplukkede saker.' }, { status: 404 })

function renderWithUtplukk(omregningData: typeof mockData, loader: typeof hentUtplukk | typeof hentUtplukkMedFeil) {
  const Stub = createRoutesStub([
    {
      path: '/opptjening/arlig/omregning',
      Component: EndretOpptjeningArligUttrekk,
      loader: () => omregningData,
      action: () => redirect('/opptjening/arlig/omregning'),
    },
    { path: '/opptjening/arlig/omregning/utplukketsaker', loader },
  ])
  return <Stub initialEntries={['/opptjening/arlig/omregning']} />
}

export const Default: Story = {
  render: () => renderWithUtplukk(mockData, hentUtplukk),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const startButton = canvas.getByRole('button', { name: 'Start årlig opptjeningsendring' })
    const omregningForm = startButton.closest('form')

    await expect(canvas.getByRole('radio', { name: 'Nei' })).toBeChecked()
    await expect(omregningForm).toHaveFormValues({ begrensetUtplukk: 'false' })
    await expect(startButton).toHaveAttribute('value', 'KJOER_OMREGNING')
    await expect(canvas.getByRole('heading', { name: 'Ekskluderte saker fra årlig omregning' })).toBeVisible()
    await expect(canvas.getByRole('table', { name: 'Ekskluderte saker' })).toBeVisible()
    await expect(canvas.getByRole('textbox', { name: 'Saker som skal ekskluderes' })).toBeVisible()
    await expect(hentUtplukk).not.toHaveBeenCalled()

    await userEvent.click(canvas.getByRole('radio', { name: 'Ja' }))
    const utplukk = await canvas.findByRole('table', { name: 'Utplukket saker' })
    await expect(within(utplukk).getByRole('cell', { name: '33333333' })).toBeVisible()
    await expect(omregningForm).toHaveFormValues({ begrensetUtplukk: 'true' })
    await expect(startButton).toHaveAttribute('value', 'KJOER_OMREGNING')
    await expect(
      canvas.queryByRole('heading', { name: 'Ekskluderte saker fra årlig omregning' }),
    ).not.toBeInTheDocument()
    await expect(canvas.queryByRole('table', { name: 'Ekskluderte saker' })).not.toBeInTheDocument()
    await expect(canvas.queryByRole('textbox', { name: 'Saker som skal ekskluderes' })).not.toBeInTheDocument()
    await expect(canvas.queryByRole('button', { name: 'Ekskluder saker fra årlig omregning' })).not.toBeInTheDocument()

    const nySak = { sakId: '44444444', grunnlagType: 'INN_LON' }
    await userEvent.type(canvas.getByRole('textbox', { name: 'Saker som skal kjøres' }), nySak.sakId)
    hentUtplukk.mockReturnValueOnce({ utplukketSaker: [testSak, nySak] })
    await userEvent.click(canvas.getByRole('button', { name: 'Legg til utplukket saker' }))
    await expect(await within(utplukk).findByRole('cell', { name: nySak.sakId })).toBeVisible()

    await userEvent.click(canvas.getByRole('radio', { name: 'Nei' }))
    await expect(omregningForm).toHaveFormValues({ begrensetUtplukk: 'false' })
    await expect(canvas.getByRole('heading', { name: 'Ekskluderte saker fra årlig omregning' })).toBeVisible()
    await expect(canvas.getByRole('table', { name: 'Ekskluderte saker' })).toBeVisible()
    await expect(canvas.getByRole('textbox', { name: 'Saker som skal ekskluderes' })).toBeVisible()
    await expect(canvas.queryByRole('table', { name: 'Utplukket saker' })).not.toBeInTheDocument()
  },
}

export const NoEkskluderteSaker: Story = {
  render: () => renderWithUtplukk({ ...mockData, ekskluderteSaker: [] }, hentUtplukkMedFeil),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const emptyMessage = 'Ingen saker er ekskludert fra årlig omregning.'

    await expect(canvas.getByText(emptyMessage)).toBeVisible()
    await userEvent.click(canvas.getByRole('radio', { name: 'Ja' }))
    await expect(await canvas.findByRole('alert')).toHaveTextContent('Kunne ikke hente utplukkede saker.')
    await expect(canvas.queryByText(emptyMessage)).not.toBeInTheDocument()
    await userEvent.click(canvas.getByRole('radio', { name: 'Nei' }))
    await expect(canvas.queryByRole('alert')).not.toBeInTheDocument()
    await expect(canvas.getByText(emptyMessage)).toBeVisible()
  },
}
