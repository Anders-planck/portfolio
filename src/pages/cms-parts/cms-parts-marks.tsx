import { CheckboxInput } from '@astryxdesign/core/CheckboxInput'
import { RadioList, RadioListItem } from '@astryxdesign/core/RadioList'

import { CMS_PARTS_MESSAGES as COPY } from '../../shared/i18n/cms-parts-messages'

const keep = () => undefined

/** Every state of the box and the radio, against the browser's own. */
export function CmsPartsMarks() {
  const [first, second] = COPY.choices
  return (
    <>
      {[
        { label: COPY.boxOn, value: true, isDisabled: false },
        { label: COPY.boxOff, value: false, isDisabled: true },
        { label: COPY.boxOffOn, value: true, isDisabled: true },
      ].map((box) => (
        <CheckboxInput key={box.label} {...box} isLabelHidden onChange={keep} />
      ))}
      {[
        { label: COPY.choiceOn, isDisabled: false },
        { label: COPY.choicesOff, isDisabled: true },
      ].map((group) => (
        <RadioList
          key={group.label}
          {...group}
          isLabelHidden
          value={first}
          onChange={keep}
        >
          <RadioListItem value={first} label={`${group.label}: ${first}`} />
          <RadioListItem value={second} label={`${group.label}: ${second}`} />
        </RadioList>
      ))}
    </>
  )
}
