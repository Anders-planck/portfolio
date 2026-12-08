import { createFileRoute } from '@tanstack/react-router'

import { CmsMotionPage } from '../../pages/cms-motion/cms-motion-page'

export const Route = createFileRoute('/cms/animazioni')({
  component: CmsMotionPage,
})
