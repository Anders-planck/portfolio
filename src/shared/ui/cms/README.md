# Shared parts of the CMS

The boards are in `docs/redesign/design/cms/`. Colours, radii, type and the 44px
touch size come from the theme (`themes/cms/`), so a part here only holds layout
and behaviour. The shell (menu, white surface, drafts notice) is
`src/widgets/cms-shell` and wraps every screen by itself.

| Part                                | Use it for                                                                               |
| ----------------------------------- | ---------------------------------------------------------------------------------------- |
| `CmsPageHeader`                     | The top of a screen: title, one line, actions                                            |
| `CmsList` + `CmsRow`                | Every dense list                                                                         |
| `CmsStatus`                         | The dot and word at the end of a row                                                     |
| `CmsToneIcon`                       | The round sign of a blocking problem or a warning, as a row's `lead`                     |
| `CmsPanel`                          | The detail beside a list; a bottom sheet on phones                                       |
| `CmsMark`                           | The square that leads a row: characters on grey, or the screen's own element             |
| `CmsShellNotice`                    | A screen's own banner, in place of the shell's drafts notice                             |
| `CmsSections`                       | An editor split into rows, one section open in the panel                                 |
| `CmsNotice`, `CmsNoticeLink`        | A message that stays on the screen (`lead` is its bold start), and the link that ends it |
| `CmsBox`, `CmsAiBox`                | The grey box of a form; the assistant's, with its name and rule                          |
| `CmsCard`, `CmsSplit`, `RangeField` | Cards, two columns and sliders of the screens not redone yet                             |
| `CmsLoading`, `CmsEmpty`            | Data on the way; a list with nothing in it                                               |
| `CmsIcon`                           | The boards' line icons                                                                   |
| `useIsPhoneCms`, `useIsNarrowCms`   | The boards' 820px and 1100px breakpoints                                                 |
| `ConfirmDialog` (`shared/ui`)       | An action with consequences to read first                                                |
| `SaveStatus` (`entities/draft`)     | "Salvato · hh:mm" beside a title                                                         |

`/cms/stati` shows the states together (boards `Stati`, `TStati`).

## Examples

```tsx
<CmsPageHeader
  title="Progetti"
  description="L’ordine è quello della galleria."
  actions={<Button variant="primary" label="Nuovo progetto" />}
/>

<CmsList label="Progetti">
  <CmsRow
    href="/cms/progetti/expo"
    title="Expo Mutual TLS"
    description="Progetto"
    end={<CmsStatus tone="info" label="Modificato" />}
  />
</CmsList>

<CmsRow lead={<CmsToneIcon tone="block" />} title="Manca il titolo." />

<CmsPanel
  isOpen={isOpen}
  itemKey={source.id}
  title="Fonte"
  onClose={close}
  footer={<Button size="lg" variant="primary" label="Salva" />}
>
  {fields}
</CmsPanel>

<CmsSections
  label="Sezioni del progetto"
  openId={openId}
  onOpenChange={setOpenId}
  sections={[
    { id: 'card', mark: '01', title: 'Scheda', summary: 'Titolo, anno',
      description: 'Come appare in Lavori', hasDraftChange: true,
      fields: <CardFields /> },
  ]}
/>

<CmsNotice tone="err" lead="Pubblicazione non confermata:">
  riprova.
</CmsNotice>

<CmsLoading />
<CmsEmpty title="Ancora nessun progetto" description="Il primo compare qui."
  action={<Button variant="primary" label="Nuovo progetto" />} />
<CmsEmpty title="Nessuna nota in questo stato" />

<CmsIcon name="plus" />

{isConfirming && (
  <ConfirmDialog title="Ripristinare?" description="La bozza verrà sostituita."
    confirmLabel="Ripristina" cancelLabel="Annulla"
    onConfirm={restore} onClose={close} />
)}

<SaveStatus saveState={saveState} onRetry={retry} />
```

## Rules

- The shell spaces a screen's children: a screen returns a fragment, without a
  stack of its own around header and content.
- `/cms/stati` and `/cms/parti` are reference screens for the boards, with
  sample text: development and e2e only (`VITE_CMS_REFERENCE`).

- Astryx `Link` keeps its own display: lay out its content with an `HStack` or
  `VStack` inside it, not with classes on the link.
- A row's status sits outside the row's link, so the link's name is title and
  description only.

## Comparing a screen with its board

`e2e/visual/cms-board.ts`, as in `e2e/cms-shell-fidelity.spec.ts`:

```ts
await stubConvexQueries(page, { 'file:query': boardData })
await openForBoard(page, 'Progetti', '/cms/progetti')
await expectToOverlayCmsBoard({ page, browser, board: 'Progetti' })
```

- `stubConvexQueries` answers the queries with the board's data: nothing to
  seed, nothing to mask. Give every query the screen reads, plus
  `users:getViewer` and `overview:getMenuCounts`.
- Wait for something that comes with the data (and for the drafts notice)
  before comparing.
- `prepare: writeBoardTexts(...)` writes into the board what the screen says
  differently on purpose. `state` sets the board component's state (open panel).
- Add the spec to `SEED_CONTENT_SPECS` in `playwright.config.ts` if its name
  does not match it.
