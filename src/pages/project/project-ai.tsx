import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

import { toPlainTextFromRenderedText } from '../../entities/metric/to-plain-text-from-rendered-text'
import { usePlainText } from '../../entities/metric/use-plain-text'
import type { ReadyProject } from '../../entities/project/project-query-options'
import type { Locale } from '../../shared/i18n/locale'
import { Ritratto } from '../../shared/ui/ritratto'
import { toUpClasses } from '../../widgets/stage/chapter-entrance'
import type { ProjectPageCopy } from './project-page-copy'

const CARD_CLASSES =
  'rounded-lg bg-surface p-6 max-lg:p-5 immersive:tight-stage:p-4'

/**
 * The share of work made with an agent: the percentage, the two figures it
 * comes from and a bar, which the figures already say (hidden from AT).
 */
function AiShare({
  share,
  locale,
}: {
  share: NonNullable<ReadyProject['aiShare']>
  locale: Locale
}) {
  const toText = usePlainText()
  const percent = new Intl.NumberFormat(locale, {
    style: 'percent',
    maximumFractionDigits: 0,
  }).format(share.ratio)
  return (
    <>
      <Stack
        direction="horizontal"
        gap={3}
        className="mt-3 items-baseline max-lg:flex-wrap max-lg:justify-between max-lg:gap-y-1"
      >
        <Text className="text-4xl leading-none font-extrabold tracking-note-title max-lg:text-5xl max-lg:tracking-figure">
          {percent}
        </Text>
        <Text
          color="secondary"
          className="flex-1 max-lg:order-last max-lg:basis-full"
        >
          {toText(share.label)}
        </Text>
        <Text type="code" size="sm" color="secondary">
          {`${share.count} / ${share.total}`}
        </Text>
      </Stack>
      <Stack
        aria-hidden="true"
        className="mt-4 h-2.5 overflow-hidden max-lg:mt-3 rounded-full bg-gray-subtle"
      >
        <Stack
          width={`${String(Math.round(share.ratio * 100))}%`}
          className="h-full origin-left bg-accent-bg immersive:group-data-[active=true]:animate-grow max-lg:motion-safe:animate-grow"
        >
          {null}
        </Stack>
      </Stack>
    </>
  )
}

/** Stands where a figure is missing, to find the sentence that needed it. */
const MISSING = '\u0000'

/** The text without the sentences whose figure has no reading (DATA-03). */
function toSayableText(text: ReadyProject['aiDev']): string {
  return toPlainTextFromRenderedText(text, MISSING)
    .split(/(?<=[.!?])\s+/)
    .filter((sentence) => !sentence.includes(MISSING))
    .join(' ')
}

/** How AI was used to build it, then what it does in the product. */
export function AiContent({
  project,
  locale,
  copy,
}: {
  project: ReadyProject
  locale: Locale
  copy: ProjectPageCopy
}) {
  const toText = usePlainText()
  // A reserved project tells its method only: no product card.
  const product = project.aiProduct === null ? '' : toText(project.aiProduct)
  const development = toSayableText(project.aiDev)
  return (
    <Stack gap={3} className="mt-6 max-lg:mt-5 immersive:tight-stage:mt-4">
      {(development !== '' || project.aiShare !== null) && (
        <Stack
          gap={0}
          className={`relative ${CARD_CLASSES} ${toUpClasses('cards', 0)}`}
        >
          {/* On a phone the portrait rests on the card (board ProgettoMobile). */}
          <Stack className="absolute right-4 bottom-full lg:hidden">
            <Ritratto gesture="lavora" heightRem={6.5} />
          </Stack>
          <Text
            as="h3"
            size="lg"
            weight="bold"
            display="block"
            className="leading-card-title"
          >
            {copy.aiInDevelopment}
          </Text>
          {project.aiShare !== null && (
            <AiShare share={project.aiShare} locale={locale} />
          )}
          <Text as="p" color="secondary" display="block" className="mt-4">
            {development}
          </Text>
        </Stack>
      )}
      {product !== '' && (
        <Stack gap={1} className={`${CARD_CLASSES} ${toUpClasses('cards', 1)}`}>
          <Text
            as="h3"
            size="lg"
            weight="bold"
            display="block"
            className="leading-card-title"
          >
            {copy.aiInProduct}
          </Text>
          <Text as="p" color="secondary" display="block">
            {product}
          </Text>
        </Stack>
      )}
    </Stack>
  )
}
