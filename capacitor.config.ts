import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'in.vakeelapp.app',
  appName: 'Vakeelapp',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
}

export default config
