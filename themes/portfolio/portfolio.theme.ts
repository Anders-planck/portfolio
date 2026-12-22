// The portfolio theme. `astryx experimental theme editor` wrote this file once and never changes it again.
// The checked settings live in portfolio.settings.json and the generated portfolio.settings.ts;
// change them with `astryx experimental theme editor set portfolio ...`. Add your own changes below: they win over the settings.
import {defineTheme} from '@astryxdesign/core/theme';
import {portfolioSettings} from './portfolio.settings';

export const portfolioTheme = defineTheme({
  extends: portfolioSettings,
  name: 'portfolio',
  // Astryx's touch adaptation resets the display line heights to its own
  // (1.2381...); the mockup's headings stay tight on every pointer. The editor
  // has no device conditions, so the rule is written here.
  adaptations: {
    rules: [
      {
        when: {pointer: 'coarse', width: {below: 'lg'}},
        value: {
          tokens: {
            '--text-display-1-leading': '0.98',
            '--text-display-2-leading': '1',
            '--text-display-3-leading': '1.05',
          },
        },
      },
    ],
  },
});
