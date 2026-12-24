import { test } from './cms-test'
import {
  expectToOverlayCmsBoard,
  openForBoard,
  writeBoardTexts,
} from './visual/cms-board'
import { stubConvexQueries } from './visual/convex-stub'

/**
 * A screen that breaks while it renders, against ErroreCms: Media, given a
 * library it cannot read, inside the shell with its menu.
 */
const BROKEN_MEDIA = {
  'users:getViewer': {
    status: 'owner',
    login: 'Anders-planck',
    name: 'Anders-planck',
  },
  'overview:getMenuCounts': { projectCount: 10, noteCount: 5, pendingCount: 4 },
  'media:listMedia': { media: null },
}

for (const board of ['ErroreCms', 'TErroreCms']) {
  test(`a broken screen matches ${board}`, async ({ ownerPage, browser }) => {
    // The page logs what broke; the screen is what is compared.
    ownerPage.on('console', () => undefined)
    await stubConvexQueries(ownerPage, BROKEN_MEDIA)
    await openForBoard(ownerPage, board, '/cms/media')
    await ownerPage
      .getByRole('heading', {
        level: 1,
        name: 'Questa schermata non si è aperta',
      })
      .waitFor()
    if (board === 'ErroreCms') {
      // The menu's counts come after the screen.
      await ownerPage
        .getByRole('navigation')
        .getByText('10', { exact: true })
        .waitFor()
    }
    const code = await ownerPage.getByText(/^Codice dell’errore: /).innerText()

    await expectToOverlayCmsBoard({
      page: ownerPage,
      browser,
      board,
      // The code is the error's own.
      prepare: (mockup) =>
        writeBoardTexts(mockup, [['Codice dell’errore: 7f3a-2c91', code]]),
    })
  })
}
