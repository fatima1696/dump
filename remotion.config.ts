import { Config } from '@remotion/cli/config';

Config.setChromiumOpenGlRenderer('angle');
Config.setChromiumDisableWebSecurity(false);
Config.setChromiumFlags({
  'use-gl': 'angle',
  'use-angle': 'swiftshader-webgl',
  'enable-webgl': true,
  'enable-unsafe-swiftshader': true,
  'ignore-gpu-blocklist': true,
  'no-sandbox': true,
});
