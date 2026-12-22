import { Icon } from '@astryxdesign/core/Icon'
import { Link } from '@astryxdesign/core/Link'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import type { SVGProps } from 'react'

import type { ReadyProject } from '../../entities/project/project-query-options'
import { CHAPTER_FADE_CLASSES } from '../../widgets/stage/chapter-entrance'
import type { ProjectPageCopy } from './project-page-copy'

/** The arrow out of the site (mockup ProgettoView). */
function ArrowUpRightIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M7 17 17 7M8 7h9v9" />
    </svg>
  )
}

/**
 * Where to verify the project (resolution 6), the first one as the main way:
 * the live site, then the npm package, then the repository.
 */
export function ProjectLinks({
  links,
  copy,
}: {
  links: ReadyProject['links']
  copy: ProjectPageCopy
}) {
  const shown = (['live', 'npm', 'repo'] as const).flatMap((name) => {
    const href = links[name]
    return href === null ? [] : [{ name, href }]
  })
  return shown.length === 0 ? null : (
    <Stack
      as="nav"
      aria-label={copy.links.label}
      direction="horizontal"
      gap={2}
      className={`mt-5 flex-wrap ${CHAPTER_FADE_CLASSES}`}
    >
      {shown.map(({ name, href }, linkIndex) => (
        <Link
          key={name}
          href={href}
          color="inherit"
          className={`inline-flex min-h-11 items-center gap-2 rounded-full px-5 max-lg:min-h-12 no-underline focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-primary ${linkIndex === 0 ? 'bg-accent-bg text-on-accent' : 'bg-neutral text-primary'}`}
        >
          <Stack
            as="span"
            direction="horizontal"
            gap={2}
            className="items-center"
          >
            <Text weight="semibold" color="inherit">
              {copy.links[name]}
            </Text>
            <Icon icon={ArrowUpRightIcon} className="size-3.5" />
          </Stack>
        </Link>
      ))}
    </Stack>
  )
}
