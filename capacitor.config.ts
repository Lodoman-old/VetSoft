import "dotenv/config";

import type { CapacitorConfig } from "@capacitor/cli";

const serverUrl =
  process.env.CAPACITOR_SERVER_URL ?? "http://10.0.2.2:3004";

const config: CapacitorConfig = {
  appId: "mx.vetsoft.app",
  appName: "VetSoft",
  webDir: "capacitor-web",
  server: {
    url: serverUrl,
    cleartext: serverUrl.startsWith("http://"),
    androidScheme: "https",
  },
  android: {
    allowMixedContent: false,
    backgroundColor: "#001952",
  },
};

export default config;
