/** The line icons the CMS boards draw, on a 24px grid with a 1.8 stroke. */
const PATHS = {
  menu: 'M4 7h16M4 12h16M4 17h16',
  close: 'M6 6l12 12M18 6 6 18',
  external: 'M9 5h10v10M19 5 6 18',
  publish: 'M12 19V6M6 11l6-6 6 6',
  plus: 'M12 5v14M5 12h14',
  assistant: 'M12 4l1.8 5.2L19 11l-5.2 1.8L12 18l-1.8-5.2L5 11l5.2-1.8z',
  chevron: 'm9 6 6 6-6 6',
  previous: 'm15 6-6 6 6 6',
  check: 'm5 12.5 4.5 4.5L19 7.5',
  warning: 'M12 4 2.8 20h18.4zM12 10v4.5M12 17.4v.1',
  offline:
    'M3 3l18 18M8.5 16.4a5 5 0 0 1 7 0M5 12.9a10 10 0 0 1 5.2-2.7M19 12.9a10 10 0 0 0-2.4-1.8M2 9.3a15 15 0 0 1 4.2-2.6M22 9.3A15 15 0 0 0 10.8 5.1M12 20h.01',
  clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 7v5l3 2',
  success: 'm8 12.3 2.7 2.7L16 9.5',
  error: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 7.5v5.5M12 16v.1',
  info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 11v5M12 8v.1',
  trash:
    'M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3',
}

export type CmsIconName = keyof typeof PATHS

const ICON_SIZES = {
  xs: 'size-3.5',
  sm: 'size-4',
  md: 'size-4.5',
  lg: 'size-6',
} as const

export function CmsIcon({
  name,
  size = 'sm',
}: {
  name: CmsIconName
  size?: keyof typeof ICON_SIZES
}) {
  return (
    <svg
      className={`${ICON_SIZES[size]} shrink-0`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {/* The boards draw its ring as a circle, not as arcs. */}
      {name === 'success' && <circle cx="12" cy="12" r="9" />}
      <path d={PATHS[name]} />
    </svg>
  )
}
