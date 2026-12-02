// The english-path theme. `astryx experimental theme editor` wrote this file once and never changes it again.
// The checked settings live in english-path.settings.json and the generated english-path.settings.ts;
// change them with `astryx experimental theme editor set english-path ...`. Add your own changes below: they win over the settings.
import {defineTheme} from '@astryxdesign/core/theme';
import {englishPathSettings} from './english-path.settings';

export const englishPathTheme = defineTheme({
  extends: englishPathSettings,
  name: 'english-path',
});
