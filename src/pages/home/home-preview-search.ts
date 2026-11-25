import { z } from 'zod'

/**
 * The address of Home's preview: `?token=…`, a signed preview token from
 * the CMS. A missing token is an empty one, which the backend refuses.
 */
export const homePreviewSearchSchema = z.object({
  token: z.string().catch(''),
})
