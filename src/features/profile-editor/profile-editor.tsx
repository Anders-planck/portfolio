import { Grid } from '@astryxdesign/core/Grid'
import { HStack, StackItem, VStack } from '@astryxdesign/core/Stack'
import { Switch } from '@astryxdesign/core/Switch'
import { Text } from '@astryxdesign/core/Text'
import { TextArea } from '@astryxdesign/core/TextArea'
import { TextInput } from '@astryxdesign/core/TextInput'

import type { ProfileContent } from '../../entities/profile/profile-draft'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { CmsBox } from '../../shared/ui/cms/cms-box'
import { FieldHint } from '../../shared/ui/field-hint'
import { EmailInput } from './email-input'
import { type CvChoices, ProfileCvField } from './profile-cv-field'
import { ProfileLinksEditor } from './profile-links-editor'
import { ProfilePercorsoSection } from './profile-percorso-section'
import type { MetricDisplays } from './profile-stats-editor'
import type { ProfileForm } from './use-profile-form'

const PROFILE_COPY = CMS_MESSAGES.profile
const SKILL_FIELDS = ['frontend', 'backend', 'infra'] as const

/** The parts of the Profile the panel shows one at a time. */
export type ProfileSectionId = 'hero' | 'contacts' | 'skills' | 'header'

/**
 * The fields of one part of the Profile in one locale: hero, contacts and
 * social links, skills and languages (story 28), or the header of Percorso.
 */
export function ProfileSectionFields({
  section,
  form,
  cvChoices,
  maxStats,
  metricDisplays,
  isTitleLineTooWide,
}: {
  section: ProfileSectionId
  form: ProfileForm
  cvChoices: CvChoices
  /** How many stats Percorso's header holds (the server's limit). */
  maxStats: number
  metricDisplays: MetricDisplays
  /** A title line with a word the phone cannot hold at Tema's 5xl. */
  isTitleLineTooWide: (line: string) => boolean
}) {
  switch (section) {
    case 'hero':
      return <HeroFields form={form} isTitleLineTooWide={isTitleLineTooWide} />
    case 'contacts':
      return <ContactFields form={form} cvChoices={cvChoices} />
    case 'skills':
      return <SkillsFields form={form} />
    case 'header':
      return (
        <ProfilePercorsoSection
          content={form.content}
          maxStats={maxStats}
          metricDisplays={metricDisplays}
          onContentChange={form.editContent}
        />
      )
  }
}

function HeroFields({
  form: { fields, content, editFields, editContent },
  isTitleLineTooWide,
}: {
  form: ProfileForm
  isTitleLineTooWide: (line: string) => boolean
}) {
  /** A title line, red with the board's words when the phone cannot hold it. */
  const titleLine = (name: 'titleLine1' | 'titleLine2') => {
    const error = isTitleLineTooWide(content[name])
      ? PROFILE_COPY.titleTooWide
      : null
    return (
      <FieldHint hint={error} isError>
        {(hintId) => (
          <TextInput
            label={PROFILE_COPY.fields[name]}
            value={content[name]}
            aria-describedby={hintId}
            {...(error !== null && { status: { type: 'error' } })}
            onChange={(value) => {
              editContent({ [name]: value })
            }}
          />
        )}
      </FieldHint>
    )
  }
  const field = (
    name: keyof typeof PROFILE_COPY.fields & keyof ProfileContent,
  ) => (
    <TextInput
      label={PROFILE_COPY.fields[name]}
      value={content[name]}
      onChange={(value) => {
        editContent({ [name]: value })
      }}
    />
  )
  return (
    <>
      <Switch
        label={PROFILE_COPY.fields.isAvailable}
        labelPosition="start"
        labelSpacing="spread"
        width="100%"
        // The row is as tall as its toggle, as the boards draw it.
        className="-my-1.5"
        value={fields.isAvailable}
        onChange={(isAvailable) => {
          editFields({ isAvailable })
        }}
      />
      {field('statusLabel')}
      {field('availabilityLabel')}
      <Grid columns={2} gap={3} className="grid-cols-2">
        {titleLine('titleLine1')}
        {titleLine('titleLine2')}
      </Grid>
      <TextArea
        label={PROFILE_COPY.fields.subtitle}
        value={content.subtitle}
        onChange={(subtitle) => {
          editContent({ subtitle })
        }}
      />
      <HeroPreview isAvailable={fields.isAvailable} content={content} />
    </>
  )
}

/** How the first lines of Home read, from what is typed. */
function HeroPreview({
  isAvailable,
  content,
}: {
  isAvailable: boolean
  content: ProfileContent
}) {
  return (
    <CmsBox>
      <Text type="supporting" size="xsm" color="secondary">
        {PROFILE_COPY.heroPreview}
      </Text>
      <HStack align="center" gap={1.5} className="my-0.5">
        {isAvailable && (
          <StackItem aria-hidden className="bg-success size-2 rounded-full" />
        )}
        <Text type="supporting" size="xsm" color="secondary">
          {content.statusLabel}
        </Text>
      </HStack>
      <VStack>
        {[content.titleLine1, content.titleLine2].map((line, index) => (
          <Text
            key={index}
            weight="bold"
            className="text-(length:--spacing-10) leading-none tracking-section-title"
          >
            {line}
          </Text>
        ))}
      </VStack>
    </CmsBox>
  )
}

function ContactFields({
  form: { fields, content, editFields, editContent },
  cvChoices,
}: {
  form: ProfileForm
  cvChoices: CvChoices
}) {
  return (
    <>
      <TextInput
        label={PROFILE_COPY.fields.name}
        value={fields.name}
        onChange={(name) => {
          editFields({ name })
        }}
      />
      <EmailInput
        email={fields.email}
        onChange={(email) => {
          editFields({ email })
        }}
      />
      <TextInput
        label={PROFILE_COPY.fields.contactLabel}
        value={content.contactLabel}
        onChange={(contactLabel) => {
          editContent({ contactLabel })
        }}
      />
      <ProfileLinksEditor
        links={fields.links}
        onChange={(links) => {
          editFields({ links })
        }}
      />
      <ProfileCvField
        cvMediaId={fields.cvMediaId ?? null}
        cvChoices={cvChoices}
        onCvChange={(cvMediaId) => {
          editFields({ cvMediaId })
        }}
      />
    </>
  )
}

function SkillsFields({
  form: { fields, content, editFields, editContent },
}: {
  form: ProfileForm
}) {
  return (
    <>
      {SKILL_FIELDS.map((skill) => (
        <TextArea
          key={skill}
          label={PROFILE_COPY.fields[skill]}
          rows={2}
          value={fields.skills[skill]}
          onChange={(value) => {
            editFields({ skills: { ...fields.skills, [skill]: value } })
          }}
        />
      ))}
      <TextArea
        label={PROFILE_COPY.fields.languages}
        rows={2}
        value={content.languages}
        onChange={(languages) => {
          editContent({ languages })
        }}
      />
    </>
  )
}
