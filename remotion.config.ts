import { Config } from '@remotion/cli/config';

Config.setChromiumOpenGlRenderer('angle');
Config.setChromiumDisableWebSecurity(false);
Config.setChromiumFlags([
  '--use-gl=angle',
  '--use-angle=swiftshader-webgl',
  '--enable-webgl',
  '--enable-unsafe-swiftshader',
  '--ignore-gpu-blocklist',
  '--no-sandbox',
]);
