import { Banner } from '@astryxdesign/core/Banner'
import { Button } from '@astryxdesign/core/Button'
import { Grid } from '@astryxdesign/core/Grid'
import { Heading } from '@astryxdesign/core/Heading'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'
import { useState } from 'react'

import type { ThemeFields } from '../../entities/appearance/appearance-draft'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { CMS_THEME_MESSAGES } from '../../shared/i18n/cms-site-messages'
import { CmsList, CmsRow } from '../../shared/ui/cms/cms-list'
import { RowMark } from '../../shared/ui/row-mark'
import { StepPanel } from '../../shared/ui/step-panel'
import { ProjectColorList } from './project-color-list'
import { ProjectColorPanel } from './project-color-panel'
import { useProjectColors } from './project-colors'
import {
  FontPanel,
  ScalePanel,
  ShapePanel,
  type StylePanelProps,
  toSliderRange,
} from './style-panels'
import { ThemePreview } from './theme-preview'
import { useTokenContrast } from './use-token-contrast'
import { useWidestPhoneTitle } from './use-widest-phone-title'

const COPY = CMS_THEME_MESSAGES
const STYLE_KEYS = ['scale', 'font', 'shape'] as const
type StyleKey = (typeof STYLE_KEYS)[number]
/** What the panel shows: a style section, or a project's colour. */
type OpenKey = StyleKey | `project:${string}` | null

const STYLES = {
  scale: {
    title: COPY.scale,
    short: COPY.scaleShort,
    subtitle: COPY.scaleSubtitle,
    mark: (theme: ThemeFields) => String(theme.basePx),
    summary: ({ basePx, ratio }: ThemeFields) =>
      COPY.scaleSummary(basePx, ratio),
    Body: ScalePanel,
  },
  font: {
    title: COPY.font,
    short: COPY.font,
    subtitle: COPY.fontSubtitle,
    mark: () => 'Aa',
    summary: ({ fonts }: ThemeFields) => `${fonts.heading} · ${fonts.code}`,
    Body: FontPanel,
  },
  shape: {
    title: COPY.shape,
    short: COPY.shapeShort,
    subtitle: COPY.shapeSubtitle,
    mark: () => 'R',
    summary: ({ radiusMultiplier, mode }: ThemeFields) =>
      COPY.shapeSummary(radiusMultiplier, COPY.modes[mode]),
    Body: ShapePanel,
  },
}

/**
 * Tema e tipografia (boards Tema): the stored theme params, never generated
 * code (resolution 20), and the colour of each project; each opens in the
 * panel. It owns the values being typed (LEN-05) and hands each change to
 * `onChange` with the whole theme, which the autosave saves. A font that is
 * not a plain family name is saved and blocks publishing.
 */
export function ThemeEditor({
  initialTheme,
  isPublishable,
  onPublish,
  onChange,
}: {
  initialTheme: ThemeFields
  /** Everything typed is saved, so publishing sends what is on screen. */
  isPublishable: boolean
  onPublish: () => Promise<boolean>
  onChange: (theme: ThemeFields) => void
}) {
  const [theme, setTheme] = useState(initialTheme)
  const [openKey, setOpenKey] = useState<OpenKey>(null)
  const [limits] = useState(() => ({
    basePx: toSliderRange('basePx', initialTheme.basePx),
    ratio: toSliderRange('ratio', initialTheme.ratio),
    radiusMultiplier: toSliderRange(
      'radiusMultiplier',
      initialTheme.radiusMultiplier,
    ),
  }))
  const edit = (change: Partial<ThemeFields>) => {
    const next = { ...theme, ...change }
    setTheme(next)
    onChange(next)
  }
  const colors = useProjectColors()
  const contrast = useTokenContrast()
  const phoneTitle = useWidestPhoneTitle(theme.fonts.heading)
  const projects = colors.projects.data ?? []
  const openIndex = projects.findIndex(
    ({ key }) => openKey === `project:${key}`,
  )
  const openProject = projects[openIndex]
  const openStyle = STYLE_KEYS.find((key) => key === openKey)
  const toProjectStep = (index: number) => {
    const project = projects[index]
    return (
      project &&
      (() => {
        setOpenKey(`project:${project.key}`)
      })
    )
  }
  const close = () => {
    setOpenKey(null)
  }

  return (
    <>
      {/* Two columns by the room there is: the open panel takes its share. */}
      <VStack className="@container">
        <Grid
          columns={1}
          gap={4}
          className="@xl:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]"
        >
          <ThemeRows
            theme={theme}
            openKey={openKey}
            onOpen={setOpenKey}
            colors={colors}
            low={contrast.isLow}
          />
          <ThemePreview basePx={theme.basePx} ratio={theme.ratio} />
        </Grid>
      </VStack>
      {contrast.probes}
      {openProject !== undefined && (
        <ProjectColorPanel
          project={openProject}
          index={openIndex}
          isLow={contrast.isLow[openProject.colorToken]}
          isSaveFailed={colors.failedKey === openProject.key}
          onColor={(token) => {
            void colors.changeColor(openProject, token)
          }}
          onNext={toProjectStep(openIndex + 1)}
          onClose={close}
        />
      )}
      {openStyle !== undefined && (
        <StylePanel
          styleKey={openStyle}
          onOpen={setOpenKey}
          onFirstColor={projects.length > 0 ? toProjectStep(0) : undefined}
          onClose={close}
          isPublishable={isPublishable}
          onPublish={onPublish}
          theme={theme}
          limits={limits}
          phoneTitle={phoneTitle}
          edit={edit}
        />
      )}
    </>
  )
}

/** A style section in the panel, between the ones before and after. */
function StylePanel({
  styleKey,
  onOpen,
  onFirstColor,
  onClose,
  isPublishable,
  onPublish,
  ...props
}: StylePanelProps & {
  styleKey: StyleKey
  onOpen: (key: StyleKey) => void
  onFirstColor: (() => void) | undefined
  onClose: () => void
  isPublishable: boolean
  onPublish: () => Promise<boolean>
}) {
  const index = STYLE_KEYS.indexOf(styleKey)
  const toStep = (key: StyleKey | undefined) =>
    key && {
      name: STYLES[key].short,
      open: () => {
        onOpen(key)
      },
    }
  const next = toStep(STYLE_KEYS[index + 1])
  const colors = onFirstColor && {
    name: COPY.colorsShort,
    open: onFirstColor,
  }
  const { title, subtitle, Body } = STYLES[styleKey]
  return (
    <StepPanel
      itemKey={styleKey}
      title={title}
      description={subtitle}
      previous={index === 0 ? colors : toStep(STYLE_KEYS[index - 1])}
      next={next}
      {...(next === undefined && {
        last: (
          <Button
            size="lg"
            variant="primary"
            className="flex-1"
            label={CMS_MESSAGES.publish.action}
            isDisabled={!isPublishable}
            clickAction={async () => {
              await onPublish()
            }}
          />
        ),
      })}
      hasPreviousIcon
      onClose={onClose}
    >
      <Body {...props} />
    </StepPanel>
  )
}

/** The style sections and the projects' colours, as rows. */
function ThemeRows({
  theme,
  openKey,
  onOpen,
  colors: { projects, failedKey },
  low,
}: {
  theme: ThemeFields
  openKey: OpenKey
  onOpen: (key: OpenKey) => void
  colors: ReturnType<typeof useProjectColors>
  low: ReturnType<typeof useTokenContrast>['isLow']
}) {
  const openProjectKey = openKey?.startsWith('project:')
    ? openKey.slice('project:'.length)
    : undefined
  return (
    <VStack gap={4} className="gap-4.5">
      <VStack gap={3}>
        <Heading level={3} accessibilityLevel={2}>
          {COPY.styleSection}
        </Heading>
        <CmsList label={COPY.styleSection}>
          {STYLE_KEYS.map((key) => (
            <CmsRow
              key={key}
              lead={
                <RowMark
                  mark={STYLES[key].mark(theme)}
                  tone="bg-muted text-primary border-transparent"
                />
              }
              title={STYLES[key].title}
              description={STYLES[key].summary(theme)}
              hasChevron
              isSelected={openKey === key}
              onClick={() => {
                onOpen(key)
              }}
            />
          ))}
        </CmsList>
      </VStack>
      <VStack gap={3}>
        <Heading level={3} accessibilityLevel={2}>
          {COPY.projectColorsSection}
        </Heading>
        {projects.isPending && <Text role="status">{COPY.colorsLoading}</Text>}
        {projects.isError && (
          <Banner status="error" title={COPY.colorsFailed} />
        )}
        {/* The open project says it in its own panel. */}
        {failedKey !== null && failedKey !== openProjectKey && (
          <Banner status="error" title={COPY.colorSaveFailed} />
        )}
        {projects.isSuccess && (
          <ProjectColorList
            projects={projects.data}
            low={low}
            openKey={openProjectKey}
            onOpen={(key) => {
              onOpen(`project:${key}`)
            }}
          />
        )}
      </VStack>
    </VStack>
  )
}
