import { toChapterNumber } from '../../entities/chapter/to-chapter-number'
import type { usePlainText } from '../../entities/metric/use-plain-text'
import type { ReadyProject } from '../../entities/project/project-query-options'
import type { BlockFaces } from '../../features/block/block-face'
import type { BlockLayers } from '../../features/block/layer-stack'
import { toPageBlockPoses } from '../../features/block/to-page-block-poses'
import type { Locale } from '../../shared/i18n/locale'
import type { StageChapter } from '../../widgets/stage/stage-chapter'
import { AiContent } from './project-ai'
import { ArchitectureContent } from './project-architecture'
import { LimitsContent, ProblemContent } from './project-chapter-content'
import { NextContent } from './project-next-content'
import { ProjectOpening, ProjectTag } from './project-opening'
import type { ProjectPageCopy } from './project-page-copy'
import { ProjectCover } from './project-phone'

/** The mockup's headings: the titles, the problem's and the medium ones. */
const TITLE_CLASSES =
  'leading-project-title tracking-figure text-balance text-5xl'
const NEXT_CLASSES =
  'leading-project-title tracking-note-title text-balance text-5xl'
const LARGE_CLASSES = 'leading-none tracking-note-title text-balance text-5xl'
const MEDIUM_CLASSES =
  'leading-project-heading tracking-note-title text-balance text-4xl'

/** A chapter's spacing and heading on a phone (mockup ProgettoMobile). */
const PHONE_CLASSES = {
  phoneClassName: 'max-lg:px-4 max-lg:py-8',
  phoneHeadingClassName:
    'max-lg:text-3xl max-lg:leading-phone-heading max-lg:tracking-section-title',
}
const PHONE_OVERRIDES: Record<string, Partial<StageChapter>> = {
  apertura: {
    phoneClassName: 'max-lg:px-4 max-lg:pb-8',
    phoneHeadingClassName:
      'max-lg:text-4xl max-lg:leading-none max-lg:tracking-section-title max-lg:text-wrap',
  },
  // The heading wraps clear of the portrait resting on the block under it.
  ai: {
    phoneHeadingClassName: `${PHONE_CLASSES.phoneHeadingClassName} max-lg:pr-30`,
  },
  limiti: {
    phoneHeadingClassName: `${PHONE_CLASSES.phoneHeadingClassName} max-lg:pr-30`,
  },
  prossimo: {
    phoneClassName: 'max-lg:px-4 max-lg:pt-8 max-lg:pb-12',
    // On a phone the next project's title is on its cover.
    phoneHeadingClassName: 'max-lg:sr-only',
  },
}

/** One face per chapter between the opening and the close, which stays put. */
const BLOCK_POSES = toPageBlockPoses([0, 1, 2, 3], { scale: 1, xRem: 17 })

function toOpeningChapter({
  project,
  locale,
  copy,
  toText,
}: {
  project: ReadyProject
  locale: Locale
  copy: ProjectPageCopy
  toText: ReturnType<typeof usePlainText>
}): StageChapter {
  return {
    id: 'apertura',
    eyebrow: copy.chapters.opening,
    preface: (
      <>
        <ProjectCover project={project} />
        <ProjectTag project={project} locale={locale} copy={copy} />
      </>
    ),
    headingSize: 'large',
    headingClassName: TITLE_CLASSES,
    title: toText(project.title),
    hasParallax: true,
    scrollShare: 1,
    blockPose: BLOCK_POSES.opening,
    content: <ProjectOpening project={project} locale={locale} copy={copy} />,
  }
}

/**
 * The chapters of a project page: the opening, the problem, the
 * architecture (where the Block opens into its layers), AI, limits, then the
 * next project, whose Block this one becomes.
 */
export function toProjectChapters({
  project,
  locale,
  copy,
  toText,
  closingFaces,
  layers,
}: {
  project: ReadyProject
  locale: Locale
  copy: ProjectPageCopy
  toText: ReturnType<typeof usePlainText>
  closingFaces: BlockFaces | undefined
  layers: BlockLayers
}): StageChapter[] {
  const [problem, architecture, ai, limits] = BLOCK_POSES.chapters
  if (!problem || !architecture || !ai || !limits) {
    return []
  }
  const eyebrow = (chapterNumber: number, name: string) =>
    `${toChapterNumber(chapterNumber)} · ${name}`
  const chapters: StageChapter[] = [
    toOpeningChapter({ project, locale, copy, toText }),
    {
      id: 'problema',
      eyebrow: copy.chapters.problem,
      eyebrowText: eyebrow(1, copy.eyebrows.problem),
      headingSize: 'large',
      headingClassName: LARGE_CLASSES,
      title: toText(project.problemTitle),
      scrollShare: 1,
      blockPose: problem,
      content: <ProblemContent project={project} />,
    },
    {
      id: 'architettura',
      eyebrow: copy.chapters.architecture,
      eyebrowText: eyebrow(2, copy.eyebrows.architecture),
      headingSize: 'medium',
      headingClassName: MEDIUM_CLASSES,
      title: copy.headings.architecture,
      scrollShare: 1,
      blockPose: { ...architecture, arrangement: 'layers' },
      hint: copy.layersHint,
      content: (
        <ArchitectureContent
          project={project}
          activeIndex={layers.activeIndex}
          onPoint={layers.onPoint}
          layers={layers}
        />
      ),
    },
    {
      id: 'ai',
      eyebrow: copy.chapters.ai,
      eyebrowText: eyebrow(3, copy.eyebrows.ai),
      headingSize: 'medium',
      headingClassName: MEDIUM_CLASSES,
      title: copy.headings.ai,
      scrollShare: 1,
      blockPose: ai,
      content: <AiContent project={project} locale={locale} copy={copy} />,
    },
    {
      id: 'limiti',
      eyebrow: copy.chapters.limits,
      eyebrowText: eyebrow(4, copy.eyebrows.limits),
      headingSize: 'medium',
      headingClassName: MEDIUM_CLASSES,
      title: copy.headings.limits,
      scrollShare: 1,
      blockPose: limits,
      content: <LimitsContent project={project} copy={copy} />,
    },
    {
      id: 'prossimo',
      eyebrow: copy.chapters.next,
      eyebrowText: eyebrow(5, copy.eyebrows.next),
      headingSize: 'large',
      headingClassName: NEXT_CLASSES,
      title: project.next === null ? copy.allWork : toText(project.next.title),
      scrollShare: 1,
      blockPose: BLOCK_POSES.closing,
      ...(closingFaces !== undefined && { faces: closingFaces }),
      content: <NextContent project={project} locale={locale} copy={copy} />,
    },
  ]
  return chapters.map((chapter) => ({
    ...chapter,
    ...PHONE_CLASSES,
    ...PHONE_OVERRIDES[chapter.id],
  }))
}
