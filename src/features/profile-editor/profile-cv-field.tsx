import { Link } from '@astryxdesign/core/Link'
import { Selector } from '@astryxdesign/core/Selector'
import { VStack } from '@astryxdesign/core/Stack'

import type { Id } from '../../../convex/_generated/dataModel'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { CmsNotice } from '../../shared/ui/cms/cms-notice'
import { FieldHint } from '../../shared/ui/field-hint'

const PROFILE_COPY = CMS_MESSAGES.profile
const CV_COPY = PROFILE_COPY.cv
/** The value of "no CV", a choice of its own: what goes back to none. */
const NO_CV = 'none'

export interface CvChoice {
  mediaId: Id<'media'>
  fileName: string
}

/** The PDFs in Media the CV can be, as the Media read stands. */
export type CvChoices =
  | { kind: 'loading' }
  | { kind: 'failed' }
  | { kind: 'ready'; choices: readonly CvChoice[] }

/**
 * The CV the site's header links to: one of the PDFs in Media, or none.
 * The choice is part of the Profile draft, so it goes live on publish.
 * While Media cannot be read the field is off and says why, so an empty
 * list never passes for "no PDFs".
 */
export function ProfileCvField({
  cvMediaId,
  cvChoices,
  onCvChange,
}: {
  cvMediaId: Id<'media'> | null
  cvChoices: CvChoices
  onCvChange: (cvMediaId: Id<'media'> | null) => void
}) {
  const choices = cvChoices.kind === 'ready' ? cvChoices.choices : []
  const hasNoPdf = cvChoices.kind === 'ready' && choices.length === 0
  return (
    <>
      <FieldHint hint={CV_COPY.description}>
        {(hintId) => (
          <Selector
            label={CV_COPY.label}
            aria-describedby={hintId}
            placeholder={
              cvChoices.kind === 'loading'
                ? CV_COPY.loading
                : CV_COPY.placeholder
            }
            emptyText={CV_COPY.empty}
            options={[
              { value: NO_CV, label: CV_COPY.placeholder },
              ...choices.map(({ mediaId, fileName }) => ({
                value: mediaId,
                label: fileName,
              })),
            ]}
            value={cvChoices.kind === 'ready' ? (cvMediaId ?? NO_CV) : null}
            isDisabled={cvChoices.kind !== 'ready'}
            {...(cvChoices.kind === 'failed'
              ? { disabledMessage: CV_COPY.loadFailed }
              : {})}
            onChange={(value) => {
              onCvChange(
                choices.find((choice) => choice.mediaId === value)?.mediaId ??
                  null,
              )
            }}
          />
        )}
      </FieldHint>
      {hasNoPdf && (
        // Its own box: a notice in the panel's column would be squeezed.
        <VStack>
          <CmsNotice lead={PROFILE_COPY.noPdfLead} isTopAligned>
            <Link
              href="/cms/media"
              color="inherit"
              weight="semibold"
              hasUnderline
            >
              {PROFILE_COPY.noPdfLink}
            </Link>
            {PROFILE_COPY.noPdfRest}
          </CmsNotice>
        </VStack>
      )}
    </>
  )
}
