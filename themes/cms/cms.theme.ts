// The cms theme. `astryx experimental theme editor` wrote this file once and never changes it again.
// The checked settings live in cms.settings.json and the generated cms.settings.ts;
// change them with `astryx experimental theme editor set cms ...`. Add your own changes below: they win over the settings.
import {defineTheme} from '@astryxdesign/core/theme';
import {cmsSettings} from './cms.settings';

/**
 * Tokens of the CMS that Astryx has no name for: the two columns of an editor
 * (cms-tema, cms-animazioni, cms-navigazione), the wide one and the narrow one
 * at 1.6 : 1. Astryx's Grid only has equal columns, so the grid reads the ratio
 * as `grid-cols-(--cms-split-columns)`. The theme writes any token it is given
 * to its CSS; its type only lists Astryx's own names, hence the separate object.
 */
const CMS_TOKENS: Record<string, string> = {
  '--cms-split-columns': 'minmax(0, 1.6fr) minmax(0, 1fr)',
};

/**
 * The look of the CMS: Astryx's neutral theme with the corner radii, card and
 * heading sizes of the CMS mockups (docs/redesign/design/cms-*.dc.html). The
 * CMS is wrapped in it, so what the owner publishes for the site never
 * restyles the editor.
 */
export const cmsTheme = defineTheme({
  extends: cmsSettings,
  name: 'cms',
  tokens: {...CMS_TOKENS},
});
