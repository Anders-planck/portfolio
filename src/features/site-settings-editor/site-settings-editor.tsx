import { VStack } from '@astryxdesign/core/VStack'
import { type ReactNode, useState } from 'react'

import type { DraftFinding } from '../../entities/release/draft-checks'
import type {
  SiteLabels,
  SiteSettingsContent,
  SiteSettingsEdit,
  SiteSettingsFields,
  SiteSettingsLimits,
} from '../../entities/site-settings/site-settings-draft'
import { type LabelHold, MenuEditor } from './menu-editor'
import { NEW_REDIRECT } from './redirects-editor'
import { SeoRows } from './seo-rows'
import type {
  BuiltInSeo,
  ImageChoices,
  SeoAssistRequest,
  SeoExamples,
} from './seo-types'
import { SettingsPanel } from './settings-panel'
import { type SettingsPanelKey, toSeoPage } from './settings-panel-keys'
import { SiteRows } from './site-rows'
import { toRedirectErrors } from './to-redirect-errors'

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
 * Navigazione e SEO in one locale: the menu, a row per page's SEO and one per
 * section of the site, each opened in the panel. It owns the values being
 * typed (LEN-05) and hands each change to `onEdit`, which the autosave saves;
 * the CMS keys it by locale. The menu's words and the SEO texts are the
 * locale's, the rest is shared.
 */
export function SiteSettingsEditor({
  labelHold,
  initialFields,
  initialContent,
  builtIn,
  localeName,
  limits,
  imageChoices,
  findings,
  isCvMissing,
  isPublishable,
  examples,
  renderAssistant,
  onPublish,
  onEdit,
}: {
  /** The menu words past the limit, kept by the page across languages. */
  labelHold: LabelHold
  initialFields: SiteSettingsFields
  initialContent: SiteSettingsContent
  builtIn: { labels: SiteLabels; seo: BuiltInSeo }
  localeName: string
  limits: SiteSettingsLimits
  imageChoices: ImageChoices
  /** The publish rules on the saved draft, said where they are. */
  findings: readonly DraftFinding[]
  /** Profilo has no CV for the menu's button to open. */
  isCvMissing: boolean
  /** Everything typed is saved, so publishing sends what is on screen. */
  isPublishable: boolean
  examples?: SeoExamples
  /** The assistant for one SEO text; the page wires it. */
  renderAssistant?: (request: SeoAssistRequest) => ReactNode
  onPublish: () => Promise<boolean>
  onEdit: (edit: SiteSettingsEdit) => void
}) {
  const { fields, content, editFields, editContent } = useLiveSettings(
    initialFields,
    initialContent,
    onEdit,
  )
  const [openKey, setOpenKey] = useState<SettingsPanelKey | null>(null)
  const [added, setAdded] = useState(NEW_REDIRECT)
  const labels = content.labels ?? NO_LABELS
  const redirectErrors = toRedirectErrors(findings, fields.redirects)

  return (
    <VStack gap={4} className="gap-4.5">
      <MenuEditor
        menu={fields.menu}
        labels={labels}
        labelHold={labelHold}
        builtIn={builtIn.labels}
        maxLabelLength={limits.menuLabel}
        isCvButtonVisible={fields.isCvButtonVisible}
        isCvMissing={isCvMissing}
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
      <SeoRows
        seo={content.seo}
        builtIn={builtIn.seo}
        advised={limits.advisedDescription}
        openPage={toSeoPage(openKey)}
        onOpen={setOpenKey}
      />
      <SiteRows
        fields={fields}
        wrongRedirectCount={
          redirectErrors.filter((error) => error !== null).length
        }
        openKey={openKey}
        onOpen={setOpenKey}
      />
      <SettingsPanel
        openKey={openKey}
        onOpenChange={setOpenKey}
        fields={fields}
        content={content}
        builtIn={builtIn.seo}
        examples={examples}
        localeName={localeName}
        limits={limits}
        imageChoices={imageChoices}
        added={added}
        redirectErrors={redirectErrors}
        isPublishable={isPublishable}
        renderAssistant={renderAssistant}
        onAddedChange={setAdded}
        onFieldsChange={editFields}
        onSeoChange={(seo) => {
          editContent({ seo })
        }}
        onPublish={onPublish}
      />
    </VStack>
  )
}
