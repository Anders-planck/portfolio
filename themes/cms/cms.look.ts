/**
 * The look of the CMS boards (docs/redesign/design/cms/): the values of their
 * shared <style> block, as tokens and component parts. Light only: the boards
 * draw no dark mode, so the CMS theme is forced to light (CmsPage).
 */

export const LOOK_TOKENS = {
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
  '--text-body-size': '14px',
  '--text-label-size': '14px',
  '--text-supporting-size': '12.5px',
  '--text-body-leading': '1.4',
  '--text-label-leading': '1.4',
  '--text-code-leading': '1.4',
  '--text-supporting-leading': '1.4',
  '--text-large-leading': '1.4',
  '--text-code-size': '12.5px',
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

const FIELD = {
  base: {
    minHeight: '40px',
    borderRadius: 'var(--radius-element)',
    border: '1px solid var(--color-border-emphasized)',
    backgroundColor: 'var(--color-background-surface)',
  },
};

export const LOOK_COMPONENTS = {
  skeleton: {
    base: {backgroundColor: 'var(--color-border)', opacity: '1'},
  },
  'progress-bar-track': {base: {height: '6px'}},
  'progress-bar-fill': {base: {borderRadius: '0'}},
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
  'text-area': {
    base: {...FIELD.base, paddingInlineStart: '0px', paddingInlineEnd: '0px'},
  },
  'text-area-control': {
    base: {lineHeight: '1.5', paddingBlock: '8px', paddingInline: '12px'},
  },
  field: {base: {gap: '6px'}},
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
    'color:blue': tone('#dbe7ff', '#00316f'),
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
  dialog: {
    base: {
      borderRadius: 'var(--radius-page)',
      boxShadow: '0 2px 12px rgb(0 0 0 / 0.1)',
    },
  },
};

const TOUCH = {
  tokens: {'--size-element-sm': '44px', '--size-element-md': '44px'},
};

/** At and under 820px, and under a finger, every control is 44px. */
export const LOOK_ADAPTATIONS = {
  widthBreakpoints: {md: 821},
  rules: [
    {when: {width: {below: 'md' as const}}, value: TOUCH},
    {when: {pointer: 'coarse' as const}, value: TOUCH},
  ],
};
