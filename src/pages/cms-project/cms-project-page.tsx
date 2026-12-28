import { Banner } from '@astryxdesign/core/Banner'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { Link } from '@astryxdesign/core/Link'
import { VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'

import {
  projectDraftQueryOptions,
  projectRowsQueryOptions,
} from '../../entities/project/project-draft'
import { CMS_PROJECT_MESSAGES } from '../../shared/i18n/cms-project-messages'
import { DEFAULT_LOCALE, type Locale } from '../../shared/i18n/locale'
import { CMS_PATHNAME } from '../../shared/router/is-cms-pathname'
import type { HeldEntries } from '../../widgets/project-editor/project-tab-props'
import type { ProjectSectionId } from '../../widgets/project-editor/to-project-sections'
import { ProjectWorkspace } from './project-workspace'

const EDITOR_COPY = CMS_PROJECT_MESSAGES.editor

/**
 * `/cms/progetti/<key>`: edit one project section by section, saved as you type, and
 * publish it. A key no project has opens the "does not exist" page rather
 * than an empty form.
 */
export function CmsProjectPage({ projectKey }: { projectKey: string }) {
  const [locale, setLocale] = useState<Locale>(DEFAULT_LOCALE)
  // Kept across locales: the same section stays open.
  const [openId, setOpenId] = useState<ProjectSectionId | null>(null)
  // Kept across locales too, until the page closes: the editor remounts on
  // what is saved, and the text a field refuses must not be lost.
  const [held, setHeld] = useState<HeldEntries>({})
  const rows = useQuery(projectRowsQueryOptions())
  const draft = useQuery(projectDraftQueryOptions(projectKey, locale))
  const exists = rows.data?.some((row) => row.key === projectKey) === true
  const hasFailed = draft.isError || rows.isError
  // A later read that fails leaves the editor, and what is typed in it.
  if (draft.data !== undefined && exists) {
    return (
      // Keyed by locale: each locale opens with its own saved values.
      <ProjectWorkspace
        key={locale}
        projectKey={projectKey}
        draft={draft.data}
        locale={locale}
        onLocaleChange={setLocale}
        openId={openId}
        onOpenChange={setOpenId}
        held={held}
        onHold={(field, text) => {
          setHeld((current) => {
            const others = Object.fromEntries(
              Object.entries(current).filter(([path]) => path !== field),
            )
            return text === null ? others : { ...others, [field]: text }
          })
        }}
      />
    )
  }

  return (
    <VStack gap={6}>
      <Link href={`${CMS_PATHNAME}/progetti`}>{EDITOR_COPY.back}</Link>
      {!hasFailed && (draft.isPending || rows.isPending) && (
        <Text type="body" role="status">
          {EDITOR_COPY.loading}
        </Text>
      )}
      {hasFailed && <Banner status="error" title={EDITOR_COPY.errorTitle} />}
      {rows.isSuccess && !exists && (
        <EmptyState title={EDITOR_COPY.notFoundTitle} headingLevel={1} />
      )}
    </VStack>
  )
}
