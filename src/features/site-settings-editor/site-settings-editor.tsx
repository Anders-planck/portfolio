import { type ReactNode, useState } from 'react'

import type {
  SiteLabels,
  SiteSettingsContent,
  SiteSettingsEdit,
  SiteSettingsFields,
  SiteSettingsLimits,
} from '../../entities/site-settings/site-settings-draft'
import { CmsSplit } from '../../shared/cms-page/cms-split'
import { IndexingEditor } from './indexing-editor'
import { LanguagesEditor } from './languages-editor'
import { MenuEditor } from './menu-editor'
import { RedirectsEditor } from './redirects-editor'
import { SeoEditor } from './seo-editor'
import {
  ASSISTED_PAGES,
  type BuiltInSeo,
  type ImageChoices,
  type SeoAssistRequest,
} from './seo-types'

const NO_LABELS: SiteLabels = {
  projects: '',
  notes: '',
  careerPath: '',
  cv: '',
}

/** The values being typed, each change also handed to the autosave. */
function useLiveSettings(
  initialFields: SiteSettingsFields,
  initialContent: SiteSettingsContent,
  onEdit: (edit: SiteSettingsEdit) => void,
) {
  const [fields, setFields] = useState(initialFields)
  const [content, setContent] = useState(initialContent)
  const editFields = (edit: Partial<SiteSettingsFields>) => {
    setFields((current) => ({ ...current, ...edit }))
    onEdit({ fields: edit })
  }
  const editContent = (edit: Partial<SiteSettingsContent>) => {
    setContent((current) => ({ ...current, ...edit }))
    onEdit({ content: edit })
  }
  return { fields, content, editFields, editContent }
}

/**
 * Navigazione e SEO (cms-navigazione) in one locale: menu, languages, SEO
 * per page, redirects and indexing. It owns the values being typed (LEN-05)
 * and hands each change to `onEdit`, which the autosave saves; the CMS keys
 * it by locale. The menu's words and the SEO texts are the locale's, the
 * rest is shared.
 */
export function SiteSettingsEditor({
  initialFields,
  initialContent,
  builtIn,
  localeName,
  limits,
  imageChoices,
  renderAssistant,
  onEdit,
}: {
  initialFields: SiteSettingsFields
  initialContent: SiteSettingsContent
  builtIn: { labels: SiteLabels; seo: BuiltInSeo }
  localeName: string
  limits: SiteSettingsLimits
  imageChoices: ImageChoices
  /** The assistant for one SEO text; the page wires it. */
  renderAssistant?: (request: SeoAssistRequest) => ReactNode
  onEdit: (edit: SiteSettingsEdit) => void
}) {
  const { fields, content, editFields, editContent } = useLiveSettings(
    initialFields,
    initialContent,
    onEdit,
  )
  const labels = content.labels ?? NO_LABELS
  // The side assistant writes the first description still missing.
  const asked =
    ASSISTED_PAGES.find(
      (page) => content.seo[page].description.trim() === '',
    ) ?? 'home'

  return (
    <CmsSplit
      wide={
        <>
          <MenuEditor
            menu={fields.menu}
            labels={labels}
            builtIn={builtIn.labels}
            maxLabelLength={limits.menuLabel}
            isCvButtonVisible={fields.isCvButtonVisible}
            onMenuChange={(menu) => {
              editFields({ menu })
            }}
            onLabelChange={(name, label) => {
              editContent({ labels: { ...labels, [name]: label } })
            }}
            onCvButtonChange={(isCvButtonVisible) => {
              editFields({ isCvButtonVisible })
            }}
          />
          <SeoEditor
            seo={content.seo}
            builtIn={builtIn.seo}
            localeName={localeName}
            limits={limits}
            imageChoices={imageChoices}
            renderAssistant={renderAssistant}
            onChange={(seo) => {
              editContent({ seo })
            }}
          />
        </>
      }
      narrow={
        <>
          {renderAssistant?.({
            page: asked,
            part: 'description',
            currentText: content.seo[asked].description,
            onApply: (description) => {
              editContent({
                seo: {
                  ...content.seo,
                  [asked]: { ...content.seo[asked], description },
                },
              })
            },
          })}
          <LanguagesEditor
            locales={fields.locales}
            keepsPage={fields.keepsPageOnLanguageSwitch}
            onChange={(locales) => {
              editFields({ locales })
            }}
            onKeepsPageChange={(keepsPageOnLanguageSwitch) => {
              editFields({ keepsPageOnLanguageSwitch })
            }}
          />
          <RedirectsEditor
            redirects={fields.redirects}
            maxRedirects={limits.redirects}
            onChange={(redirects) => {
              editFields({ redirects })
            }}
          />
          <IndexingEditor fields={fields} onChange={editFields} />
        </>
      }
    />
  )
}
