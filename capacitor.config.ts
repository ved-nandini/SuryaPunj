import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'org.jayatusuryapunj.suryapunj',
  appName: 'सूर्यपुंज | SuryaPunj',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  android: {
    allowMixedContent: false,
    backgroundColor: '#fffbf5',
  },
};

export default config;
