// The cms theme. `astryx experimental theme editor` wrote this file once and never changes it again.
// The checked settings live in cms.settings.json and the generated cms.settings.ts;
// change them with `astryx experimental theme editor set cms ...`. Add your own changes below: they win over the settings.
import {defineTheme} from '@astryxdesign/core/theme';
import {cmsSettings} from './cms.settings';

export const cmsTheme = defineTheme({
  extends: cmsSettings,
  name: 'cms',
});
