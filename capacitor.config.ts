import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'id.kontera.app',
  appName: 'KonterA POS',
  webDir: 'build',
  server: {
    androidScheme: 'https',
  },
  plugins: {
    // Notifikasi tetap tampil walaupun aplikasi sedang dibuka.
    PushNotifications: { presentationOptions: ['alert', 'sound'] },
  },
};

export default config;
