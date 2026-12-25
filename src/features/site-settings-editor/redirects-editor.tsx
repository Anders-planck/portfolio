import { Button } from '@astryxdesign/core/Button'
import { Heading } from '@astryxdesign/core/Heading'
import { Selector } from '@astryxdesign/core/Selector'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import { Token } from '@astryxdesign/core/Token'
import { VStack } from '@astryxdesign/core/VStack'
import { useState } from 'react'

import {
  FIXED_REDIRECT_RULES,
  OLD_PROJECTS_ANCHOR,
} from '../../entities/redirect/redirect-rule'
import type { SiteRedirect } from '../../entities/site-settings/site-settings-draft'
import { CMS_SITE_SETTINGS_MESSAGES } from '../../shared/i18n/cms-site-messages'
import { CmsBox } from '../../shared/ui/cms/cms-box'
import { CmsList, CmsRow } from '../../shared/ui/cms/cms-list'
import { FieldHint } from '../../shared/ui/field-hint'
import { RedirectDialog } from './redirect-dialog'
import { STATUSES, toStatus } from './redirect-status'

const COPY = CMS_SITE_SETTINGS_MESSAGES

/** The moves the site always makes, whatever the owner adds. */
export const BUILT_IN_REDIRECTS = [...FIXED_REDIRECT_RULES, OLD_PROJECTS_ANCHOR]

export const NEW_REDIRECT: SiteRedirect = { from: '', to: '', status: 301 }

/** A new address being written; it is kept while other rows are opened. */
function RedirectForm({
  redirect,
  isFull,
  limits,
  onChange,
  onAdd,
}: {
  redirect: SiteRedirect
  isFull: boolean
  limits: { redirects: number; redirectAddress: number }
  onChange: (redirect: SiteRedirect) => void
  onAdd: () => void
}) {
  const toAddress = (value: string) => value.slice(0, limits.redirectAddress)
  // The old address refused by «Aggiungi», until it is written again.
  const [refused, setRefused] = useState<string | null>(null)
  const isTaken = refused === redirect.from
  return (
    <>
      <CmsBox>
        <VStack gap={3} className="w-full">
          <Heading level={3} accessibilityLevel={3}>
            {COPY.redirectNewSection}
          </Heading>
          <FieldHint hint={isTaken ? COPY.redirectFixedTaken : null} isError>
            {(hintId) => (
              <TextInput
                label={COPY.redirectFrom}
                placeholder={COPY.redirectFromExample}
                value={redirect.from}
                aria-describedby={hintId}
                {...(isTaken && { status: { type: 'error' } })}
                onChange={(from) => {
                  onChange({ ...redirect, from: toAddress(from) })
                }}
              />
            )}
          </FieldHint>
          <TextInput
            label={COPY.redirectTo}
            placeholder={COPY.redirectToExample}
            description={COPY.redirectTargetHint}
            value={redirect.to}
            onChange={(to) => {
              onChange({ ...redirect, to: toAddress(to) })
            }}
          />
          <Selector
            label={COPY.redirectStatus}
            value={String(redirect.status)}
            options={STATUSES.map((status) => ({
              value: status,
              label: COPY.statuses[toStatus(status)],
            }))}
            onChange={(status) => {
              onChange({ ...redirect, status: toStatus(status) })
            }}
          />
          <Button
            variant="primary"
            label={COPY.redirectAdd}
            isDisabled={isFull || redirect.from === '' || redirect.to === ''}
            onClick={() => {
              // The site already moves it: it would never be used.
              if (
                BUILT_IN_REDIRECTS.some(({ from }) => from === redirect.from)
              ) {
                setRefused(redirect.from)
              } else {
                onAdd()
              }
            }}
          />
        </VStack>
      </CmsBox>
      <Text type="body" size="xsm" color="secondary" as="p">
        {isFull ? COPY.redirectsFull(limits.redirects) : COPY.redirectsHint}
      </Text>
    </>
  )
}

/** One of the owner's redirects, opened to be changed; deleted when wrong. */
function OwnRedirectRow({
  redirect: { from, to, status },
  error,
  onOpen,
  onRemove,
}: {
  redirect: SiteRedirect
  error: string | null
  onOpen: () => void
  onRemove: () => void
}) {
  return (
    <CmsRow
      title={
        <Text type="code" size="base" weight="semibold">
          {from || COPY.redirectBlank}
        </Text>
      }
      description={
        <Text
          type="code"
          color="secondary"
        >{`→ ${to || COPY.redirectBlank}`}</Text>
      }
      onClick={onOpen}
      // A row in error still opens, to be corrected; «Elimina» takes the
      // place of its kind and chevron, as its error says.
      {...(error === null
        ? { end: <Token label={String(status)} /> }
        : {
            error,
            hasChevron: false,
            end: (
              <Button
                size="sm"
                label={COPY.redirectDelete}
                aria-label={COPY.redirectDeleteRow(from || COPY.redirectBlank)}
                clickAction={onRemove}
              />
            ),
          })}
    />
  )
}

/**
 * The old v2 addresses the site always moves, then the owner's own, each
 * opened to be changed, and the form that adds one.
 */
export function RedirectsEditor({
  redirects,
  added,
  limits,
  errors,
  onAddedChange,
  onChange,
}: {
  redirects: readonly SiteRedirect[]
  /** What is typed in the form, not yet one of the redirects. */
  added: SiteRedirect
  limits: { redirects: number; redirectAddress: number }
  /** Why each redirect cannot be published, by position. */
  errors: readonly (string | null)[]
  onAddedChange: (redirect: SiteRedirect) => void
  onChange: (redirects: SiteRedirect[]) => void
}) {
  const remove = (position: number) => {
    onChange(redirects.filter((_, other) => other !== position))
  }
  const [editing, setEditing] = useState<number | null>(null)
  const edited = editing === null ? undefined : redirects[editing]
  return (
    <VStack gap={4} className="gap-4.5">
      <CmsList label={COPY.redirectsSection}>
        {BUILT_IN_REDIRECTS.map(({ from, to }) => (
          <CmsRow
            key={from}
            title={
              <Text type="code" size="base" weight="semibold">
                {from}
              </Text>
            }
            description={<Text type="code" color="secondary">{`→ ${to}`}</Text>}
            end={<Token label={COPY.redirectFixed} />}
          />
        ))}
        {redirects.map((redirect, index) => (
          // A row has no id of its own: the list is edited by position.
          <OwnRedirectRow
            key={index}
            redirect={redirect}
            error={errors[index] ?? null}
            onOpen={() => {
              setEditing(index)
            }}
            onRemove={() => {
              remove(index)
            }}
          />
        ))}
      </CmsList>
      <RedirectForm
        redirect={added}
        isFull={redirects.length >= limits.redirects}
        limits={limits}
        onChange={onAddedChange}
        onAdd={() => {
          onChange([...redirects, added])
          onAddedChange(NEW_REDIRECT)
        }}
      />
      {editing === null || edited === undefined ? null : (
        <RedirectDialog
          redirect={edited}
          maxAddressLength={limits.redirectAddress}
          onChange={(edit) => {
            onChange(
              redirects.map((redirect, position) =>
                position === editing ? { ...redirect, ...edit } : redirect,
              ),
            )
          }}
          onRemove={() => {
            remove(editing)
            setEditing(null)
          }}
          onClose={() => {
            setEditing(null)
          }}
        />
      )}
    </VStack>
  )
}
