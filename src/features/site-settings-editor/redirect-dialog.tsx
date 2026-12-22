import { Button } from '@astryxdesign/core/Button'
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog'
import {
  Layout,
  LayoutContent,
  LayoutFooter,
  VStack,
} from '@astryxdesign/core/Layout'
import { Selector } from '@astryxdesign/core/Selector'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'

import type { SiteRedirect } from '../../entities/site-settings/site-settings-draft'
import { CMS_SITE_SETTINGS_MESSAGES } from '../../shared/i18n/cms-site-messages'

const COPY = CMS_SITE_SETTINGS_MESSAGES
const STATUSES = ['301', '302'] as const

function toStatus(value: string): SiteRedirect['status'] {
  return value === '302' ? 302 : 301
}

/**
 * One redirect being written: the old address, the new one and the kind. The
 * publish rule checks every row, so a mistake shows as a finding.
 */
export function RedirectDialog({
  redirect,
  maxAddressLength,
  onChange,
  onRemove,
  onClose,
}: {
  redirect: SiteRedirect
  maxAddressLength: number
  onChange: (edit: Partial<SiteRedirect>) => void
  onRemove: () => void
  onClose: () => void
}) {
  return (
    <Dialog
      isOpen
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          onClose()
        }
      }}
      purpose="info"
    >
      <Layout
        header={
          <DialogHeader
            title={redirect.from || COPY.redirectNew}
            onOpenChange={onClose}
          />
        }
        content={
          <LayoutContent>
            <VStack gap={4}>
              <Text type="supporting" as="p">
                {COPY.redirectsHint}
              </Text>
              <TextInput
                label={COPY.redirectFrom}
                value={redirect.from}
                onChange={(from) => {
                  onChange({ from: from.slice(0, maxAddressLength) })
                }}
              />
              <TextInput
                label={COPY.redirectTo}
                value={redirect.to}
                onChange={(to) => {
                  onChange({ to: to.slice(0, maxAddressLength) })
                }}
              />
              <Selector
                label={COPY.redirectStatus}
                value={String(redirect.status)}
                options={STATUSES.map((status) => ({
                  value: status,
                  label: COPY.statuses[toStatus(status)],
                }))}
                onChange={(value) => {
                  onChange({ status: toStatus(value) })
                }}
              />
            </VStack>
          </LayoutContent>
        }
        footer={
          <LayoutFooter>
            <Button
              label={COPY.redirectRemove(redirect.from || COPY.redirectBlank)}
              variant="ghost"
              onClick={onRemove}
            />
          </LayoutFooter>
        }
      />
    </Dialog>
  )
}
