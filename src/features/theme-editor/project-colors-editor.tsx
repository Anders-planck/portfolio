import { Banner } from '@astryxdesign/core/Banner'
import { Selector } from '@astryxdesign/core/Selector'
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
} from '@astryxdesign/core/Table'
import { Text } from '@astryxdesign/core/Text'
import { useQuery } from '@tanstack/react-query'
import { useMutation } from 'convex/react'
import { useState } from 'react'

import { api } from '../../../convex/_generated/api'
import {
  type ProjectChoice,
  projectChoicesQueryOptions,
} from '../../entities/project/project-choices-query-options'
import { CmsCard } from '../../shared/cms-page/cms-card'
import { CMS_THEME_MESSAGES } from '../../shared/i18n/cms-site-messages'
import { ProjectColorCells } from './project-color-cells'

const COPY = CMS_THEME_MESSAGES
type ColorToken = ProjectChoice['colorToken']
const TOKENS = Object.keys(COPY.tokens) as ColorToken[]

function isColorToken(value: string): value is ColorToken {
  return TOKENS.some((token) => token === value)
}

/**
 * The colour token each project wears (cms-tema, "Colori dei progetti"):
 * the token is part of the project's own draft, so a change saves there and
 * goes live with the project from Pubblica.
 */
export function ProjectColorsEditor() {
  const projects = useQuery(projectChoicesQueryOptions())
  const saveDraft = useMutation(api.content.saveDraft)
  const [failedKey, setFailedKey] = useState<string | null>(null)

  const changeColor = async (
    project: ProjectChoice,
    colorToken: ColorToken,
  ) => {
    setFailedKey(null)
    try {
      await saveDraft({
        edit: {
          collection: 'project',
          key: project.key,
          fields: { colorToken },
        },
      })
    } catch {
      setFailedKey(project.key)
    }
  }

  const rows = projects.isSuccess ? projects.data : []
  return (
    <CmsCard title={COPY.projectColorsSection}>
      {projects.isPending && <Text role="status">{COPY.colorsLoading}</Text>}
      {projects.isError && <Banner status="error" title={COPY.colorsFailed} />}
      {failedKey !== null && (
        <Banner status="error" title={COPY.colorSaveFailed} />
      )}
      {projects.isSuccess && rows.length === 0 && (
        <Text type="body">{COPY.noProjects}</Text>
      )}
      {rows.length > 0 && (
        <Table dividers="none">
          <TableHeader>
            <TableRow isHeaderRow>
              <TableHeaderCell scope="col">
                {COPY.projectColumn}
              </TableHeaderCell>
              <TableHeaderCell scope="col">{COPY.tokenColumn}</TableHeaderCell>
              <TableHeaderCell scope="col" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((project) => (
              <TableRow key={project.key}>
                <TableCell>
                  <Text weight="bold">{project.title}</Text>
                </TableCell>
                <ProjectColorCells token={project.colorToken}>
                  <Selector
                    key={`${project.key}-${project.colorToken}`}
                    label={COPY.tokenLabel(project.title)}
                    isLabelHidden
                    containerClassName="w-36"
                    value={project.colorToken}
                    options={TOKENS.map((token) => ({
                      value: token,
                      label: COPY.tokens[token],
                    }))}
                    onChange={(value) => {
                      if (isColorToken(value)) {
                        void changeColor(project, value)
                      }
                    }}
                  />
                </ProjectColorCells>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      <Text type="supporting" as="p">
        {COPY.projectColorsHint}
      </Text>
    </CmsCard>
  )
}
