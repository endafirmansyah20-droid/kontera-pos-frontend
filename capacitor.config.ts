import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'id.kontera.app',
  appName: 'KonterA POS',
  webDir: 'build',
  server: {
    androidScheme: 'https',
  },
};

export default config;
