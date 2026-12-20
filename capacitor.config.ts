import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.huntbeforedawn.game',
  appName: 'Hunt the Hero',
  webDir: 'dist',
  backgroundColor: '#0b1220',
  ios: { contentInset: 'never' },
};

export default config;
