import { useState } from 'react'

import type {
  SiteSettingsContent,
  SiteSettingsEdit,
  SiteSettingsFields,
  SiteSettingsLimits,
} from '../../entities/site-settings/site-settings-draft'
import { CmsSplit } from '../../shared/cms-page/cms-split'
import { LanguagesEditor } from './languages-editor'
import { MenuEditor } from './menu-editor'
import { RedirectsEditor } from './redirects-editor'
import { type ImageChoices, SeoEditor } from './seo-editor'
import { SlugsEditor } from './slugs-editor'

/**
 * Navigazione e SEO (cms-navigazione) in one locale: menu, languages,
 * SEO per page and redirects. It owns the values being typed (LEN-05) and
 * hands each change to `onEdit`, which the autosave saves; the CMS keys it
 * by locale. The menu, languages and redirects are shared; the SEO texts
 * are the locale's.
 */
export function SiteSettingsEditor({
  initialFields,
  initialContent,
  limits,
  imageChoices,
  onEdit,
}: {
  initialFields: SiteSettingsFields
  initialContent: SiteSettingsContent
  limits: SiteSettingsLimits
  imageChoices: ImageChoices
  onEdit: (edit: SiteSettingsEdit) => void
}) {
  const [fields, setFields] = useState(initialFields)
  const [seo, setSeo] = useState(initialContent.seo)
  const editFields = (edit: Partial<SiteSettingsFields>) => {
    setFields((current) => ({ ...current, ...edit }))
    onEdit({ fields: edit })
  }

  return (
    <CmsSplit
      wide={
        <>
          <MenuEditor
            menu={fields.menu}
            isCvButtonVisible={fields.isCvButtonVisible}
            onMenuChange={(menu) => {
              editFields({ menu })
            }}
            onCvButtonChange={(isCvButtonVisible) => {
              editFields({ isCvButtonVisible })
            }}
          />
          <SeoEditor
            seo={seo}
            limits={limits}
            imageChoices={imageChoices}
            onChange={(next) => {
              setSeo(next)
              onEdit({ content: { seo: next } })
            }}
          />
        </>
      }
      narrow={
        <>
          <LanguagesEditor
            locales={fields.locales}
            onChange={(locales) => {
              editFields({ locales })
            }}
          />
          <RedirectsEditor
            redirects={fields.redirects}
            maxRedirects={limits.redirects}
            onChange={(redirects) => {
              editFields({ redirects })
            }}
          />
          <SlugsEditor
            slugs={fields.localizedSlugs}
            maxSlugs={limits.slugs}
            onChange={(localizedSlugs) => {
              editFields({ localizedSlugs })
            }}
          />
        </>
      }
    />
  )
}
