import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

import { usePlainText } from '../../entities/metric/use-plain-text'
import type { ReadyProject } from '../../entities/project/project-query-options'
import { Ritratto } from '../../shared/ui/ritratto'
import {
  CHAPTER_FADE_CLASSES,
  toUpClasses,
} from '../../widgets/stage/chapter-entrance'
import type { ProjectPageCopy } from './project-page-copy'

/** The problem and the limits under their chapters' headings. */

export function ProblemContent({ project }: { project: ReadyProject }) {
  const toText = usePlainText()
  const problem = toText(project.problem)
  return problem === '' ? null : (
    <Text
      as="p"
      size="xl"
      color="secondary"
      display="block"
      className={`leading-lead mt-6 max-lg:mt-5 max-lg:text-lg max-lg:leading-normal ${CHAPTER_FADE_CLASSES}`}
    >
      {problem}
    </Text>
  )
}

export function LimitsContent({
  project,
  copy,
}: {
  project: ReadyProject
  copy: ProjectPageCopy
}) {
  const toText = usePlainText()
  const learned = toText(project.learned)
  return (
    <Stack gap={3} className="mt-6 max-lg:mt-5">
      <Stack
        as="ul"
        gap={0}
        className={`relative list-none rounded-lg bg-yellow-subtle px-6 py-2 max-lg:px-5 max-lg:py-1 text-yellow-vivid ${toUpClasses('cards', 0)}`}
      >
        {project.limits.map((limit, limitIndex) => (
          <Stack
            as="li"
            key={`${toText(limit)}#${String(limitIndex)}`}
            className="border-rule-current py-4 not-first:border-t"
          >
            <Text
              size="lg"
              color="inherit"
              display="block"
              className="leading-lead max-lg:leading-phone-lead"
            >
              {toText(limit)}
            </Text>
          </Stack>
        ))}
        {/* On a phone the portrait rests on the list (board ProgettoMobile). */}
        <Stack
          as="li"
          className="absolute right-4 bottom-full border-t-0 lg:hidden"
        >
          <Ritratto gesture="errore" heightRem={6} />
        </Stack>
      </Stack>
      {learned !== '' && (
        <Stack
          gap={1}
          className={`rounded-lg bg-surface p-6 max-lg:p-5 ${toUpClasses('cards', 1)}`}
        >
          <Text
            as="h3"
            size="lg"
            weight="bold"
            display="block"
            className="leading-card-title"
          >
            {copy.learned}
          </Text>
          <Text
            as="p"
            size="lg"
            color="secondary"
            display="block"
            className="leading-lead max-lg:leading-phone-lead"
          >
            {learned}
          </Text>
        </Stack>
      )}
    </Stack>
  )
}
