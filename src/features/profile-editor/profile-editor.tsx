import { FormLayout } from '@astryxdesign/core/FormLayout'
import { Heading } from '@astryxdesign/core/Heading'
import { Section } from '@astryxdesign/core/Section'
import { VStack } from '@astryxdesign/core/Stack'
import { Switch } from '@astryxdesign/core/Switch'
import { TextArea } from '@astryxdesign/core/TextArea'
import { TextInput } from '@astryxdesign/core/TextInput'
import { useState } from 'react'

import type { Id } from '../../../convex/_generated/dataModel'
import type {
  ProfileContent,
  ProfileEdit,
  ProfileFields,
} from '../../entities/profile/profile-draft'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { type CvChoices, ProfileCvField } from './profile-cv-field'
import { ProfileLinksEditor } from './profile-links-editor'
import { ProfilePercorsoSection } from './profile-percorso-section'

const PROFILE_COPY = CMS_MESSAGES.profile
type Skill = keyof ProfileFields['skills']

const HERO_LINE_FIELDS = [
  'statusLabel',
  'availabilityLabel',
  'titleLine1',
  'titleLine2',
] as const satisfies readonly (keyof ProfileContent)[]
const SKILLS: readonly Skill[] = ['frontend', 'backend', 'infra']

/**
 * The Profile form in one locale: hero, contacts, social links, skills and
 * languages (story 28), and the header of Percorso. It owns the values
 * being typed (LEN-05) and hands each change to `onEdit`, which saves it;
 * the CMS keys it by locale.
 */
export function ProfileEditor({
  initialFields,
  initialContent,
  cvChoices,
  maxStats,
  onEdit,
}: {
  initialFields: ProfileFields
  initialContent: ProfileContent
  cvChoices: CvChoices
  /** How many stats Percorso's header holds (the server's limit). */
  maxStats: number
  onEdit: (edit: ProfileEdit) => void
}) {
  const [fields, setFields] = useState(initialFields)
  const [content, setContent] = useState(initialContent)

  const editFields = (edit: Partial<ProfileFields>) => {
    setFields((current) => ({ ...current, ...edit }))
    onEdit({ fields: edit })
  }
  const editContent = (edit: Partial<ProfileContent>) => {
    setContent((current) => ({ ...current, ...edit }))
    onEdit({ content: edit })
  }

  return (
    <VStack gap={8}>
      <ProfileHeroSection
        isAvailable={fields.isAvailable}
        content={content}
        onAvailabilityChange={(isAvailable) => {
          editFields({ isAvailable })
        }}
        onContentChange={editContent}
      />
      <ProfileContactSection
        name={fields.name}
        email={fields.email}
        links={fields.links}
        cvMediaId={fields.cvMediaId ?? null}
        cvChoices={cvChoices}
        contactLabel={content.contactLabel}
        onFieldsChange={editFields}
        onContactLabelChange={(contactLabel) => {
          editContent({ contactLabel })
        }}
      />
      <ProfileSkillsSection
        skills={fields.skills}
        languages={content.languages}
        onSkillsChange={(skills) => {
          editFields({ skills })
        }}
        onLanguagesChange={(languages) => {
          editContent({ languages })
        }}
      />
      <ProfilePercorsoSection
        content={content}
        maxStats={maxStats}
        onContentChange={editContent}
      />
    </VStack>
  )
}

function ProfileSkillsSection({
  skills,
  languages,
  onSkillsChange,
  onLanguagesChange,
}: {
  skills: ProfileFields['skills']
  languages: string
  onSkillsChange: (skills: ProfileFields['skills']) => void
  onLanguagesChange: (languages: string) => void
}) {
  return (
    <Section>
      <FormLayout>
        <Heading level={2}>{PROFILE_COPY.skillsSection}</Heading>
        {SKILLS.map((skill) => (
          <TextInput
            key={skill}
            label={PROFILE_COPY.fields[skill]}
            value={skills[skill]}
            onChange={(value) => {
              onSkillsChange({ ...skills, [skill]: value })
            }}
          />
        ))}
        <TextInput
          label={PROFILE_COPY.fields.languages}
          value={languages}
          onChange={onLanguagesChange}
        />
      </FormLayout>
    </Section>
  )
}

function ProfileHeroSection({
  isAvailable,
  content,
  onAvailabilityChange,
  onContentChange,
}: {
  isAvailable: boolean
  content: ProfileContent
  onAvailabilityChange: (isAvailable: boolean) => void
  onContentChange: (edit: Partial<ProfileContent>) => void
}) {
  return (
    <Section>
      <FormLayout>
        <Heading level={2}>{PROFILE_COPY.heroSection}</Heading>
        <Switch
          label={PROFILE_COPY.fields.isAvailable}
          value={isAvailable}
          onChange={onAvailabilityChange}
        />
        {HERO_LINE_FIELDS.map((field) => (
          <TextInput
            key={field}
            label={PROFILE_COPY.fields[field]}
            value={content[field]}
            onChange={(value) => {
              onContentChange({ [field]: value })
            }}
          />
        ))}
        <TextArea
          label={PROFILE_COPY.fields.subtitle}
          value={content.subtitle}
          onChange={(subtitle) => {
            onContentChange({ subtitle })
          }}
        />
      </FormLayout>
    </Section>
  )
}

function ProfileContactSection({
  name,
  email,
  links,
  cvMediaId,
  cvChoices,
  contactLabel,
  onFieldsChange,
  onContactLabelChange,
}: {
  name: string
  email: string
  links: ProfileFields['links']
  cvMediaId: Id<'media'> | null
  cvChoices: CvChoices
  contactLabel: string
  onFieldsChange: (edit: Partial<ProfileFields>) => void
  onContactLabelChange: (contactLabel: string) => void
}) {
  return (
    <Section>
      <FormLayout>
        <Heading level={2}>{PROFILE_COPY.contactSection}</Heading>
        <TextInput
          label={PROFILE_COPY.fields.name}
          value={name}
          onChange={(nextName) => {
            onFieldsChange({ name: nextName })
          }}
        />
        <TextInput
          type="email"
          label={PROFILE_COPY.fields.email}
          value={email}
          onChange={(nextEmail) => {
            onFieldsChange({ email: nextEmail })
          }}
        />
        <TextInput
          label={PROFILE_COPY.fields.contactLabel}
          value={contactLabel}
          onChange={onContactLabelChange}
        />
        <ProfileLinksEditor
          links={links}
          onChange={(nextLinks) => {
            onFieldsChange({ links: nextLinks })
          }}
        />
        <ProfileCvField
          cvMediaId={cvMediaId}
          cvChoices={cvChoices}
          onCvChange={(nextCvMediaId) => {
            onFieldsChange({ cvMediaId: nextCvMediaId })
          }}
        />
      </FormLayout>
    </Section>
  )
}
