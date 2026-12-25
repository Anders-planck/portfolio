import { Button } from '@astryxdesign/core/Button'
import { Token } from '@astryxdesign/core/Token'
import type { ReactNode } from 'react'

import type {
  SiteRedirect,
  SiteSettingsContent,
  SiteSettingsFields,
  SiteSettingsLimits,
} from '../../entities/site-settings/site-settings-draft'
import { CMS_SITE_SETTINGS_MESSAGES } from '../../shared/i18n/cms-site-messages'
import { StepPanel } from '../../shared/ui/step-panel'
import { IndexingEditor } from './indexing-editor'
import { LanguagesEditor } from './languages-editor'
import { RedirectsEditor } from './redirects-editor'
import { SeoPanelBody } from './seo-panel'
import type {
  BuiltInSeo,
  ImageChoices,
  SeoAssistRequest,
  SeoExamples,
} from './seo-types'
import {
  SETTINGS_PANELS,
  type SettingsPanelKey,
  toSeoPage,
} from './settings-panel-keys'
import { toDescriptionBadge } from './to-description-badge'

const COPY = CMS_SITE_SETTINGS_MESSAGES

interface BodyProps {
  fields: SiteSettingsFields
  content: SiteSettingsContent
  builtIn: BuiltInSeo
  examples?: SeoExamples | undefined
  limits: SiteSettingsLimits
  imageChoices: ImageChoices
  added: SiteRedirect
  /** Why each of the owner's redirects cannot be published, by position. */
  redirectErrors: readonly (string | null)[]
  renderAssistant?: ((request: SeoAssistRequest) => ReactNode) | undefined
  onAddedChange: (redirect: SiteRedirect) => void
  onFieldsChange: (edit: Partial<SiteSettingsFields>) => void
  onSeoChange: (seo: SiteSettingsContent['seo']) => void
}

/** The fields of the section open in the panel. */
function PanelBody({
  panelKey,
  fields,
  content,
  onFieldsChange,
  onSeoChange,
  ...rest
}: BodyProps & { panelKey: SettingsPanelKey }) {
  if (panelKey === 'languages') {
    return (
      <LanguagesEditor
        locales={fields.locales}
        keepsPage={fields.keepsPageOnLanguageSwitch}
        onChange={(locales) => {
          onFieldsChange({ locales })
        }}
        onKeepsPageChange={(keepsPageOnLanguageSwitch) => {
          onFieldsChange({ keepsPageOnLanguageSwitch })
        }}
      />
    )
  }
  if (panelKey === 'redirects') {
    return (
      <RedirectsEditor
        redirects={fields.redirects}
        added={rest.added}
        limits={rest.limits}
        errors={rest.redirectErrors}
        onAddedChange={rest.onAddedChange}
        onChange={(redirects) => {
          onFieldsChange({ redirects })
        }}
      />
    )
  }
  if (panelKey === 'indexing') {
    return <IndexingEditor fields={fields} onChange={onFieldsChange} />
  }
  return (
    <SeoPanelBody
      page={panelKey}
      entry={content.seo[panelKey]}
      builtIn={rest.builtIn}
      examples={rest.examples}
      limits={rest.limits}
      imageChoices={rest.imageChoices}
      renderAssistant={rest.renderAssistant}
      onChange={(edit) => {
        onSeoChange({
          ...content.seo,
          [panelKey]: { ...content.seo[panelKey], ...edit },
        })
      }}
    />
  )
}

function toHeading(key: SettingsPanelKey, localeName: string) {
  const page = toSeoPage(key)
  if (page !== undefined) {
    return {
      title: COPY.pages[page],
      description: COPY.seoSubtitle(localeName),
    }
  }
  return {
    languages: {
      title: COPY.localesSection,
      description: COPY.localesSubtitle,
    },
    redirects: {
      title: COPY.redirectsSection,
      description: COPY.redirectsSubtitle,
    },
    indexing: {
      title: COPY.indexingSection,
      description: COPY.indexingSubtitle,
    },
  }[key as 'languages' | 'redirects' | 'indexing']
}

/** The panel of the row opened, walked by the buttons at its foot. */
export function SettingsPanel({
  openKey,
  onOpenChange,
  localeName,
  isPublishable,
  onPublish,
  ...body
}: BodyProps & {
  openKey: SettingsPanelKey | null
  onOpenChange: (key: SettingsPanelKey | null) => void
  localeName: string
  isPublishable: boolean
  onPublish: () => Promise<boolean>
}) {
  if (openKey === null) {
    return null
  }
  const index = SETTINGS_PANELS.indexOf(openKey)
  const page = toSeoPage(openKey)
  const toStep = (at: number) => {
    const key = SETTINGS_PANELS[at]
    return key === undefined
      ? undefined
      : {
          name:
            key === 'redirects'
              ? COPY.redirectsShort
              : toHeading(key, localeName).title,
          open: () => {
            onOpenChange(key)
          },
        }
  }
  const badge =
    page &&
    toDescriptionBadge(
      page,
      body.content.seo[page].description,
      body.limits.advisedDescription,
    )
  // The boards walk the pages forwards only, and publish from the last page
  // and from the last section.
  const isLast = openKey === 'notFound' || openKey === 'indexing'
  return (
    <StepPanel
      itemKey={openKey}
      {...toHeading(openKey, localeName)}
      badge={badge && <Token color={badge.color} label={badge.label} />}
      previous={page === undefined ? toStep(index - 1) : undefined}
      next={isLast ? undefined : toStep(index + 1)}
      hasPreviousIcon
      onClose={() => {
        onOpenChange(null)
      }}
      {...(isLast && {
        last: (
          <Button
            size="lg"
            variant="primary"
            className="flex-1"
            label={COPY.publish}
            isDisabled={!isPublishable}
            clickAction={async () => {
              // What publishing answered is said on the page; a publish
              // that did not go through keeps the panel.
              if (await onPublish()) {
                onOpenChange(null)
              }
            }}
          />
        ),
      })}
    >
      <PanelBody {...body} panelKey={openKey} />
    </StepPanel>
  )
}
