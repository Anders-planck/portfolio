/**
 * The look of the CMS boards (docs/redesign/design/cms/): the values of their
 * shared <style> block, as tokens and component parts. Light only: the boards
 * draw no dark mode, so the CMS theme is forced to light (CmsPage).
 */

export const LOOK_TOKENS = {
  // The boards' text on a categorical ground (their tiles and tags).
  '--color-text-blue': 'light-dark(#00316f, #a1caff)',
  '--color-text-orange': 'light-dark(#5c2300, #ffb37e)',
  '--color-text-yellow': 'light-dark(#4a3700, #eec448)',
  '--color-text-teal': 'light-dark(#083943, #90d7c8)',
  '--color-text-purple': 'light-dark(#4d0b5c, #eaacf8)',
  '--color-background-body': '#f1f1f1',
  '--color-background-surface': '#ffffff',
  '--color-background-card': '#ffffff',
  '--color-background-popover': '#ffffff',
  '--color-background-muted': '#f1f1f1',
  '--color-text-primary': '#000000',
  '--color-text-secondary': '#474747',
  '--color-icon-primary': '#000000',
  '--color-icon-secondary': '#474747',
  '--color-accent': '#1b1b1b',
  '--color-on-accent': '#ffffff',
  '--color-border': '#e2e2e2',
  '--color-border-emphasized': '#d4d4d4',
  '--color-neutral': 'rgb(0 0 0 / 0.06)',
  '--color-overlay': 'rgb(0 0 0 / 0.36)',
  '--color-overlay-hover': 'rgb(0 0 0 / 0.05)',
  '--color-overlay-pressed': 'rgb(0 0 0 / 0.08)',
  '--color-success': '#198100',
  '--color-warning': '#d99a00',
  '--color-error': '#c9303a',
  '--color-info': '#0074e2',
  '--color-success-muted': '#dff3d6',
  '--color-warning-muted': '#fff3c4',
  '--color-error-muted': '#ffd8d4',
  '--color-info-muted': '#e6efff',
  // The boards' `.pill.info`, a shade stronger than the info notice.
  '--color-info-pill': '#dbe7ff',
  '--color-on-success-muted': '#0b4a00',
  '--color-on-warning-muted': '#5a3d00',
  '--color-on-error-muted': '#76000c',
  '--color-on-info-muted': '#00316f',
  '--color-text-success': '#0b4a00',
  '--color-text-warning': '#7a5200',
  '--color-text-error': '#76000c',
  '--color-text-info': '#00316f',
  '--color-track': '#d4d4d4',
  '--focus-outline-color': '#0171e3',
  '--focus-outline-offset': '2px',
  '--radius-inner': '8px',
  '--radius-element': '10px',
  '--radius-container': '12px',
  '--radius-page': '28px',
  '--shadow-med': '0 1px 2px rgb(0 0 0 / 0.1), 0 2px 12px rgb(0 0 0 / 0.1)',
  '--size-element-sm': '30px',
  '--size-element-md': '36px',
  '--size-element-lg': '44px',
  '--font-size-xs': '12px',
  '--font-size-sm': '13px',
  '--font-size-base': '14px',
  '--font-size-lg': '16px',
  '--font-size-xl': '20px',
  '--text-body-size': '14px',
  '--text-label-size': '14px',
  '--text-supporting-size': '12.5px',
  '--text-body-leading': '1.4',
  '--text-label-leading': '1.4',
  '--text-code-leading': '1.4',
  '--text-supporting-leading': '1.4',
  '--text-large-leading': '1.4',
  '--text-code-size': '12.5px',
  '--font-family-code': 'ui-monospace, "SF Mono", Menlo, monospace',
  // The figure of a Panoramica tile.
  '--text-display-3-size': '34px',
  '--text-display-3-leading': '1.2',
};

const heading = (fontSize: string, lineHeight: string) => ({
  fontSize,
  lineHeight,
  fontWeight: '600',
});

/** A status colour: its pale ground and its ink (the boards' banners, pills). */
const tone = (backgroundColor: string, color: string) => ({
  backgroundColor,
  color,
  '--color-text-primary': color,
  '--color-text-secondary': color,
  '--color-icon-primary': color,
});

/** Unchecked native checkbox and radio of the boards. */
const NATIVE_BOX = {
  width: '18px',
  height: '18px',
  border: '1px solid #767676',
};

/** The same box or ring switched off, not the accent state faded. */
const NATIVE_OFF = {
  opacity: '1',
  borderColor: '#d1d1d1',
  backgroundColor: '#f8f8f8',
};

/** Chromium's tick: the points and stroke it draws in an 18px box. */
const NATIVE_TICK = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='18' height='18' fill='none' stroke='%23fff' stroke-width='3'%3E%3Cpath d='M3.6 9l3.6 3.6 7-9.1'/%3E%3C/svg%3E")`;

/** A segment of the boards' `.seg`; 44px to the touch with the sm token. */
const SEGMENT = {
  height: 'var(--size-element-sm)',
  fontSize: '14px',
  lineHeight: '1.4',
  fontWeight: '500',
};

/** The boards' `:focus-visible`, drawn round the whole field. */
export const RING = {
  outline: '2px solid var(--focus-outline-color)',
  outlineOffset: '2px',
};

const FIELD = {
  base: {
    minHeight: '40px',
    borderRadius: 'var(--radius-element)',
    border: '1px solid var(--color-border-emphasized)',
    backgroundColor: 'var(--color-background-surface)',
    // The boards leave placeholders to the browser: its grey, 4.6:1 on white.
    ':where(*) ::placeholder': {color: '#757575'},
    // In place of Core's inner grey line. Not for the buttons inside a field,
    // which have their own ring.
    ':has(input:focus-visible, textarea:focus-visible, [role="combobox"]:focus-visible)':
      {...RING, boxShadow: 'none'},
  },
};

export const LOOK_COMPONENTS = {
  skeleton: {
    base: {backgroundColor: 'var(--color-border)', opacity: '1'},
  },
  'progress-bar-track': {base: {height: '6px'}},
  'progress-bar-fill': {
    base: {borderRadius: '0'},
    'variant:success': {backgroundColor: '#198100'},
    'variant:warning': {backgroundColor: '#d99a00'},
    'variant:error': {backgroundColor: '#c9303a'},
  },
  heading: {
    'level:1': heading('24px', '1.2'),
    'level:2': heading('20px', '1.25'),
    'level:3': heading('16px', '1.3'),
  },
  button: {
    base: {
      fontWeight: '600',
      lineHeight: '1.4',
      paddingInline: '14px',
      gap: '8px',
      minWidth: 'var(--size-element-sm)',
      borderRadius: 'var(--radius-element)',
    },
    'size:sm': {paddingInline: '10px', fontSize: '13px'},
    'variant:primary': {':hover': {backgroundColor: '#000000'}},
    'variant:destructive': {backgroundColor: '#c9303a', color: '#ffffff'},
  },
  card: {
    base: {
      border: '1px solid var(--color-border)',
      '--border-width': '1px',
      borderRadius: 'var(--radius-container)',
      boxShadow: 'none',
      paddingBlockStart: '16px',
      paddingBlockEnd: '16px',
      paddingInlineStart: '16px',
      paddingInlineEnd: '16px',
    },
    'variant:muted': {
      border: 'none',
      '--border-width': '0px',
      backgroundColor: 'var(--color-background-muted)',
    },
  },
  'text-input': FIELD,
  'number-input': FIELD,
  'date-input': FIELD,
  'time-input': FIELD,
  'date-time-input-date-segment': FIELD,
  'date-time-input-time-segment': FIELD,
  'multi-selector': FIELD,
  'file-input': {
    base: {minHeight: '40px', ':where(*) button:focus-visible': RING},
  },
  'text-area': {
    base: {...FIELD.base, paddingInlineStart: '0px', paddingInlineEnd: '0px'},
  },
  'text-area-control': {
    base: {lineHeight: '1.5', paddingBlock: '8px', paddingInline: '12px'},
  },
  field: {
    base: {
      gap: '6px',
      // The boards put a field's help under the control. Core groups it with
      // the label: the group opens up and the help moves last.
      ':where(*) > div:has(> .astryx-field-label)': {display: 'contents'},
      ':where(*) > div > .astryx-field-label + span': {
        order: '1',
        fontSize: '12px',
        color: '#474747',
      },
    },
  },
  'field-label': {base: {fontSize: '13px', fontWeight: '600'}},
  token: {
    base: {
      borderRadius: 'var(--radius-full)',
      height: 'auto',
      paddingBlock: '2px',
      paddingInline: '9px',
      fontSize: '12px',
      fontWeight: '600',
      lineHeight: '1.5',
      backgroundColor: 'rgb(0 0 0 / 0.07)',
    },
    'color:yellow': tone('#fff3c4', '#5a3d00'),
    'color:green': tone('#dff3d6', '#0b4a00'),
    'color:red': tone('#ffd8d4', '#76000c'),
    'color:blue': tone('var(--color-info-pill)', '#00316f'),
  },
  // The boards' `.pill.info` ground; notices keep the paler info one.
  badge: {
    'variant:info': {backgroundColor: 'var(--color-info-pill)', color: '#00316f'},
    'variant:blue': {backgroundColor: 'var(--color-info-pill)', color: '#00316f'},
  },
  'status-dot': {
    base: {width: '8px', height: '8px'},
    'variant:success': {backgroundColor: '#198100'},
    'variant:warning': {backgroundColor: '#d99a00'},
    'variant:error': {backgroundColor: '#c9303a'},
    'variant:accent': {backgroundColor: '#0074e2'},
    'variant:neutral': {backgroundColor: '#6a6a6a'},
  },
  banner: {
    base: {borderRadius: 'var(--radius-container)'},
    'status:warning': tone('#fff3c4', '#5a3d00'),
    'status:info': tone('#e6efff', '#00316f'),
    'status:success': tone('#dff3d6', '#0b4a00'),
    'status:error': tone('#ffd8d4', '#76000c'),
  },
  switch: {
    base: {
      '--color-background-gray': '#8a8a8a',
      width: '40px',
      height: '24px',
      padding: '3px',
    },
  },
  'switch-thumb': {
    base: {
      width: '18px',
      height: '18px',
    },
  },
  // A switch row's title is the boards' `.t b`.
  'switch-label': {base: {fontSize: '14px', fontWeight: '600'}},
  'segmented-control': {
    base: {
      padding: '3px',
      borderRadius: 'var(--radius-element)',
      gap: '2px',
    },
  },
  'segmented-control-item': {
    base: SEGMENT,
    // `sm` is the boards' `.tight .seg`: many segments across a panel.
    'size:sm': {...SEGMENT, fontSize: '13px', paddingInline: '4px'},
    'size:md': SEGMENT,
    'size:lg': SEGMENT,
    selected: {fontWeight: '600', boxShadow: '0 1px 2px rgb(0 0 0 / 0.12)'},
  },
  'checkbox-indicator': {
    base: {...NATIVE_BOX, borderRadius: '2.5px'},
    'checked:checked': {
      borderColor: 'var(--color-accent)',
      backgroundImage: NATIVE_TICK,
      backgroundOrigin: 'border-box',
    },
    'checked:indeterminate': {borderColor: 'var(--color-accent)'},
    'disabled:disabled': NATIVE_OFF,
    'disabled:disabled+checked:checked': {backgroundColor: '#d1d1d1'},
  },
  'checkbox-indicator-check': {base: {visibility: 'hidden'}},
  'checkbox-label': {base: {fontSize: '14px', fontWeight: '500'}},
  // Chromium's checked radio: a ring and a disc of the accent, white between.
  'radio-indicator': {
    base: NATIVE_BOX,
    checked: {
      borderColor: 'var(--color-accent)',
      backgroundColor: 'var(--color-background-surface)',
    },
    'disabled:disabled': {...NATIVE_OFF, '--cms-radio-dot': '#d1d1d1'},
  },
  'radio-indicator-dot': {
    base: {
      width: '10px',
      height: '10px',
      backgroundColor: 'var(--cms-radio-dot, var(--color-accent))',
    },
  },
  // The boards' native range: the thumb travels edge to edge of the field. The
  // control is 4px wider than the field (settings), 2px on each side.
  'slider-control': {base: {marginBlock: '4px', marginInlineStart: '-2px'}},
  dialog: {
    base: {
      borderRadius: 'var(--radius-page)',
      boxShadow: '0 2px 12px rgb(0 0 0 / 0.1)',
    },
  },
};

/**
 * A date field's calendar button and input, 44px under a finger. The negative
 * margins give the room back, so the field keeps its height and layout.
 */
const TOUCH_DATE = {
  base: {
    // A date and time field's two halves start where the other fields do.
    paddingInlineStart: '12px',
    // Direct children: the field's own calendar stays as it is.
    ':where(*) > button': {
      position: 'relative',
      zIndex: '1',
      minWidth: '44px',
      minHeight: '44px',
      // Most of it to the left: a tap at the start of the text reaches the text.
      margin: '-14px -8px -14px -20px',
      // The icon stays where the field's text starts, inside the 44px.
      paddingInlineStart: '12px',
    },
    ':where(*) > span > input': {minHeight: '44px', marginBlock: '-12px'},
    // A touch screen's own date field draws its placeholder as text, in the
    // secondary colour until a date is chosen.
    ':where(*) > span > span[aria-hidden]': {
      '--color-text-secondary': '#757575',
    },
  },
};

/** The same for a switch: the input over the track grows, not the track. */
const TOUCH_SWITCH = {
  base: {
    ':where(*) input': {
      width: '44px',
      height: '44px',
    },
  },
};

/** A checkbox or radio row is 44px, as the boards' phone rows are drawn. */
const TOUCH_CHECK = {
  base: {
    minHeight: '44px',
    ':where(*) input': {width: '44px', height: '44px'},
  },
};

const TOUCH_RADIOS = {
  base: {
    ':where(*) .astryx-radio-list-item': {minHeight: '44px'},
    ':where(*) input': {width: '44px', height: '44px'},
  },
};

/**
 * A slider answers in 44px to a finger. The negative margins keep it in the
 * 24px the boards give it, so the drawing does not move.
 */
const TOUCH_SLIDER = {base: {height: '44px', marginBlock: '-10px'}};

const TOUCH = {
  tokens: {'--size-element-sm': '44px', '--size-element-md': '44px'},
  components: {
    'date-input': TOUCH_DATE,
    'date-time-input-date-segment': TOUCH_DATE,
    'date-time-input-time-segment': TOUCH_DATE,
    'switch-field': TOUCH_SWITCH,
    'checkbox-input': TOUCH_CHECK,
    'radio-list': TOUCH_RADIOS,
    'slider-control': TOUCH_SLIDER,
  },
};

/**
 * Under a finger Astryx places the switch's thumb by insets, which count from
 * inside the border: with the padding a mouse needs, a thumb that is on would
 * touch the end of the track.
 */
const FINGER = {components: {switch: {base: {padding: '0px'}}}};

/**
 * Astryx restores its own scale on phones (width under lg, coarse pointer):
 * the boards keep theirs, so their type is said again for them. Fields still
 * show 16px on iPhone, by Core's own `@supports (-webkit-touch-callout: none)`
 * rule, so Safari does not zoom on focus; the Chromium runs cannot see it.
 */
const PHONE_TYPE = {
  tokens: Object.fromEntries(
    Object.entries(LOOK_TOKENS).filter(([name]) =>
      /^--(font-size|font-family-code|text-)/.test(name),
    ),
  ),
};

/** At and under 820px, and under a finger, every control is 44px. */
export const LOOK_ADAPTATIONS = {
  widthBreakpoints: {md: 821},
  rules: [
    {when: {width: {below: 'md' as const}}, value: TOUCH},
    {when: {pointer: 'coarse' as const}, value: TOUCH},
    {when: {pointer: 'coarse' as const}, value: FINGER},
    {
      when: {pointer: 'coarse' as const, width: {below: 'lg' as const}},
      value: PHONE_TYPE,
    },
  ],
};
