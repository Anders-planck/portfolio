// The cms theme. `astryx experimental theme editor` wrote this file once and never changes it again.
// The checked settings live in cms.settings.json and the generated cms.settings.ts;
// change them with `astryx experimental theme editor set cms ...`. Add your own changes below: they win over the settings.
import {defineTheme} from '@astryxdesign/core/theme';
import {cmsSettings} from './cms.settings';
import {LOOK_ADAPTATIONS, LOOK_COMPONENTS, LOOK_TOKENS, RING} from './cms.look';

/**
 * Tokens of the CMS that Astryx has no name for: the two columns of an editor
 * (cms-tema, cms-animazioni, cms-navigazione), the wide one and the narrow one
 * at 1.6 : 1. Astryx's Grid only has equal columns, so the grid reads the ratio
 * as `grid-cols-(--cms-split-columns)`. The theme writes any token it is given
 * to its CSS; its type only lists Astryx's own names, hence the separate object.
 */
const CMS_TOKENS: Record<string, string> = {
  // A row's chevron, fainter than secondary text.
  '--cms-faint-color': '#6a6a6a',
  // A dense row under the pointer and the one whose panel is open.
  '--cms-row-hover': '#fafafa',
  '--cms-selected-color': '#eef4ff',
  '--cms-selected-ring': 'rgba(1, 113, 227, 0.5)',
  // The corner of a row inside the list's border.
  '--cms-list-inner-radius': '11px',
  // The shadow a phone sheet throws upwards.
  '--cms-sheet-shadow': '0 -2px 24px rgb(0 0 0 / 0.12)',
  '--cms-changed-color': '#ffce2f',
  '--cms-panel-ease': 'cubic-bezier(.2,.8,.2,1)',
  '--cms-dialog-width': '28.75rem',
  '--cms-prose-width': '64ch',
  '--cms-editor-columns': 'minmax(0, 1fr) minmax(0, 1.02fr)',
  '--cms-figure-narrow-size': '1.75rem',
  '--cms-states-columns': 'repeat(auto-fit, minmax(340px, 1fr))',
  // The brand's and the tile figures' own line and tracking.
  '--cms-tight-leading': '1.2',
  // The line under a field (its count, its error), as «Errori nei campi».
  '--cms-hint-leading': '1.45',
  // The corners of a file's thumbnail in Pubblica (PubblicaMedia).
  '--cms-thumb-radius': '6px',
  '--cms-figure-tracking': '-0.01em',
  // Panoramica's two columns.
  '--cms-overview-columns': 'minmax(0, 1.65fr) minmax(0, 1fr)',
  '--cms-split-columns': 'minmax(0, 1.6fr) minmax(0, 1fr)',
  // A row of the text scale (cms-tema): step, size, sample.
  '--cms-scale-columns': '4rem 6rem minmax(0, 1fr)',
  '--cms-sample-leading': '1.1',
  // The three magnet sliders (cms-animazioni): three abreast where each has
  // room for its longest word and value, fewer in a narrower card.
  '--cms-magnet-columns': 'repeat(auto-fit, minmax(6.5rem, 1fr))',
  // The disc beside the assistant's name (AiAssist), the same in both schemes.
  '--cms-assist-orb':
    'radial-gradient(circle at 35% 30%, #b9d7ff 0%, #6d9cfe 45%, #1b1b1b 100%)',
};

/**
 * The disc Chromium draws as the thumb of the mockups' ranges. A gradient: it
 * takes the accent of either colour scheme, which an image cannot.
 */
const toSliderDisc = (color: string) =>
  `radial-gradient(circle closest-side, ${color} 7.15px, transparent 7.75px)`;
/** Chromium's own arrow of a select, which the mockups' selects show. */
const SELECT_ARROW = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='7' fill='none' stroke='black' stroke-width='2'%3E%3Cpath d='M1 1l4 4 4-4'/%3E%3C/svg%3E")`;

/**
 * The parts of the mockups' native controls that the editor has no name for:
 * each is reached from a themed part with a selector. The values are the ones
 * Chromium draws `input[type=range]` and `select` with.
 */
const CMS_COMPONENTS = {
  'slider-track': {
    base: {
      boxSizing: 'border-box',
      insetInlineStart: '3px',
      insetInlineEnd: '3px',
      // The filled part: the box beside the track, clipped to the same ends.
      ':where(*) + div': {
        insetInlineStart: '3px',
        insetInlineEnd: '3px',
        height: '8px',
      },
      ':where(*) + div > div': {height: '8px'},
      ':where(*) + div > div > div': {
        boxSizing: 'border-box',
        height: '8px',
        borderBlock:
          '1px solid color-mix(in srgb, var(--color-accent) 80%, var(--color-background-surface))',
      },
    },
  },
  // Chromium's thumb is about 15px across: the themed part keeps the 20px
  // Astryx places it with and paints a smaller disc inside it. An image, because
  // padding and borders snap to whole pixels.
  'slider-thumb': {
    base: {
      backgroundImage: toSliderDisc('var(--color-accent)'),
      backgroundOrigin: 'border-box',
      backgroundColor: 'transparent',
      // The themed part is 2px wider than the disc on every side: an offset
      // of 0 puts the ring 2px from what is drawn.
      ':focus-visible': {outlineOffset: '0px'},
    },
    'disabled:disabled': {
      backgroundImage: toSliderDisc('var(--color-border-emphasized)'),
    },
  },
  // The editor sets the selector and the text fields as one group, with the
  // mockups' `.input` padding; a select keeps its own inset and arrow room.
  // A `.in` select is 40px, and 44px under a finger like every control.
  selector: {
    base: {
      paddingInlineStart: '16px',
      paddingInlineEnd: '1px',
      height: 'max(40px, var(--size-element-md))',
      minHeight: 'max(40px, var(--size-element-md))',
      ':has([role="combobox"]:focus-visible)': {...RING, boxShadow: 'none'},
      // The error icon takes the arrow's place: the text field's inset.
      ':has([aria-invalid="true"])': {paddingInlineEnd: '12px'},
    },
  },
  // The mockups tint a hovered row's cells, under their borders, not the row.
  // Their rule under it is tinted too: the border and the overlay together.
  'table-row': {
    base: {
      ':hover > td': {
        backgroundColor: 'var(--color-overlay-hover)',
        borderBottomColor:
          'color-mix(in srgb, var(--color-text-primary) 12%, transparent)',
      },
    },
  },
  // A section of a form is no block of its own: only cards are.
  section: { base: { backgroundColor: 'transparent' } },
  'selector-indicator-icon': {
    base: {
      marginBlockStart: '1px',
      width: '10px',
      height: '7px',
      // A mask, so the arrow takes the text colour of either scheme.
      maskImage: SELECT_ARROW,
      backgroundColor: 'var(--color-text-primary)',
      ':where(*) > svg': {display: 'none'},
    },
  },
};

/**
 * The look of the CMS: Astryx's neutral theme with the boards' colours, radii,
 * type and density (cms.look.ts). The CMS is wrapped in it, so what the owner
 * publishes for the site never restyles the editor.
 */
export const cmsTheme = defineTheme({
  extends: cmsSettings,
  name: 'cms',
  tokens: {...LOOK_TOKENS, ...CMS_TOKENS},
  components: {...CMS_COMPONENTS, ...LOOK_COMPONENTS},
  adaptations: LOOK_ADAPTATIONS,
});
