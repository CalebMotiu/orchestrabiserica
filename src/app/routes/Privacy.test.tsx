import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ro } from '@/i18n/ro'
import { renderRoute } from '@/test/renderRoute'

describe('Despre și confidențialitate', () => {
  it('lists every promise', async () => {
    renderRoute('/despre')
    expect(await screen.findByRole('heading', { name: ro.privacy.title, level: 1 })).toBeTruthy()
    for (const point of ro.privacy.points) {
      expect(screen.getByRole('heading', { name: point.title })).toBeTruthy()
    }
  })

  it('is reachable from the settings and leads back', async () => {
    const user = userEvent.setup()
    renderRoute('/settings')
    await user.click(await screen.findByRole('link', { name: ro.privacy.open }))
    expect(await screen.findByRole('heading', { name: ro.privacy.title, level: 1 })).toBeTruthy()
    await user.click(screen.getByRole('link', { name: ro.privacy.back }))
    expect(await screen.findByRole('heading', { name: ro.settings.title, level: 1 })).toBeTruthy()
  })
})
