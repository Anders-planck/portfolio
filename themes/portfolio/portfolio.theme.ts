// The portfolio theme. `astryx experimental theme editor` wrote this file once and never changes it again.
// The checked settings live in portfolio.settings.json and the generated portfolio.settings.ts;
// change them with `astryx experimental theme editor set portfolio ...`. Add your own changes below: they win over the settings.
import {defineTheme} from '@astryxdesign/core/theme';
import {portfolioSettings} from './portfolio.settings';

// The type tokens the settings set: the exact sizes of the scale (Astryx
// rounds its own to whole pixels), the line heights and the display weights.
// The build only lets the settings be read one value at a time.
const {tokens} = portfolioSettings;

export const portfolioTheme = defineTheme({
  extends: portfolioSettings,
  name: 'portfolio',
  // Astryx's touch adaptation has a smaller type scale of its own. The site
  // keeps one scale on every pointer (the mobile boards, ADR 0010), so this
  // later rule puts it back. The editor has no device conditions, so the rule
  // is written here.
  adaptations: {
    rules: [
      {
        when: {pointer: 'coarse', width: {below: 'lg'}},
        value: {
          typography: {scale: {base: 16, ratio: 1.25}},
          tokens: {
            // The typography above writes its own stacks: keep the settings'.
            '--font-family-body': tokens['--font-family-body']!,
            '--font-family-heading': tokens['--font-family-heading']!,
            '--font-size-xs': tokens['--font-size-xs']!,
            '--font-size-sm': tokens['--font-size-sm']!,
            '--font-size-base': tokens['--font-size-base']!,
            '--font-size-lg': tokens['--font-size-lg']!,
            '--font-size-xl': tokens['--font-size-xl']!,
            '--font-size-2xl': tokens['--font-size-2xl']!,
            '--font-size-3xl': tokens['--font-size-3xl']!,
            '--font-size-4xl': tokens['--font-size-4xl']!,
            '--font-size-5xl': tokens['--font-size-5xl']!,
            '--text-body-leading': tokens['--text-body-leading']!,
            '--text-large-leading': tokens['--text-large-leading']!,
            '--text-label-leading': tokens['--text-label-leading']!,
            '--text-supporting-leading': tokens['--text-supporting-leading']!,
            '--text-code-leading': tokens['--text-code-leading']!,
            '--text-display-1-weight': tokens['--text-display-1-weight']!,
            '--text-display-1-leading': tokens['--text-display-1-leading']!,
            '--text-display-2-weight': tokens['--text-display-2-weight']!,
            '--text-display-2-leading': tokens['--text-display-2-leading']!,
            '--text-display-3-weight': tokens['--text-display-3-weight']!,
            '--text-display-3-leading': tokens['--text-display-3-leading']!,
          },
        },
      },
    ],
  },
});
