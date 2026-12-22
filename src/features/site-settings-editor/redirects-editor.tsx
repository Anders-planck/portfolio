import { Link } from '@astryxdesign/core/Link'
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
} from '@astryxdesign/core/Table'
import { Text } from '@astryxdesign/core/Text'
import { useState } from 'react'

import {
  FIXED_REDIRECT_RULES,
  OLD_PROJECTS_ANCHOR,
} from '../../entities/redirect/redirect-rule'
import type { SiteRedirect } from '../../entities/site-settings/site-settings-draft'
import { CmsCard } from '../../shared/cms-page/cms-card'
import { CMS_SITE_SETTINGS_MESSAGES } from '../../shared/i18n/cms-site-messages'
import { RedirectDialog } from './redirect-dialog'

const COPY = CMS_SITE_SETTINGS_MESSAGES

/** The moves the site always makes, whatever the owner adds. */
const BUILT_IN = [...FIXED_REDIRECT_RULES, OLD_PROJECTS_ANCHOR]

function OwnerRow({
  from,
  to,
  onEdit,
}: {
  from: string
  to: string
  onEdit: () => void
}) {
  return (
    <TableRow onClick={onEdit}>
      <TableCell>
        <Link color="primary" onClick={onEdit}>
          <Text type="code">{from || COPY.redirectBlank}</Text>
        </Link>
      </TableCell>
      <TableCell>
        <Text type="code">{to || COPY.redirectBlank}</Text>
      </TableCell>
    </TableRow>
  )
}

/**
 * "Indirizzi cambiati" (cms-navigazione): the old v2 addresses the site
 * always moves, then the owner's own redirects, each written in a dialog.
 */
export function RedirectsEditor({
  redirects,
  limits,
  onChange,
}: {
  redirects: readonly SiteRedirect[]
  limits: { redirects: number; redirectAddress: number }
  onChange: (redirects: SiteRedirect[]) => void
}) {
  const [editing, setEditing] = useState<number | null>(null)
  const edited = editing === null ? undefined : redirects[editing]
  const isFull = redirects.length >= limits.redirects
  return (
    <CmsCard
      title={COPY.redirectsSection}
      action={
        <Link
          label={COPY.redirectAddName}
          color="secondary"
          isDisabled={isFull}
          onClick={() => {
            onChange([...redirects, { from: '', to: '', status: 301 }])
            setEditing(redirects.length)
          }}
        >
          <Text type="supporting" weight="semibold">
            {COPY.redirectAdd}
          </Text>
        </Link>
      }
    >
      <Table dividers="none">
        <TableHeader>
          <TableRow isHeaderRow>
            <TableHeaderCell scope="col">{COPY.redirectFrom}</TableHeaderCell>
            <TableHeaderCell scope="col">{COPY.redirectTo}</TableHeaderCell>
          </TableRow>
        </TableHeader>
        <TableBody>
          {BUILT_IN.map(({ from, to }) => (
            <TableRow key={from}>
              <TableCell>
                <Text type="code">{from}</Text>
              </TableCell>
              <TableCell>
                <Text type="code">{to}</Text>
              </TableCell>
            </TableRow>
          ))}
          {redirects.map(({ from, to }, index) => (
            // A row has no id of its own: the list is edited by position.
            <OwnerRow
              key={index}
              from={from}
              to={to}
              onEdit={() => {
                setEditing(index)
              }}
            />
          ))}
        </TableBody>
      </Table>
      <Text type="supporting" as="p">
        {COPY.redirectsNote}
      </Text>
      {isFull && (
        <Text type="supporting">{COPY.redirectsFull(limits.redirects)}</Text>
      )}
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
            onChange(redirects.filter((_, position) => position !== editing))
            setEditing(null)
          }}
          onClose={() => {
            setEditing(null)
          }}
        />
      )}
    </CmsCard>
  )
}
