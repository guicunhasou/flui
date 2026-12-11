const googleMapsApiKeyAndroid =
  process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY_ANDROID ??
  process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY;
const googleMapsApiKeyIos =
  process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY_IOS ??
  process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY;

const webBasePath = process.env.EXPO_PUBLIC_FLUI_WEB_BASE_PATH === "/flui" ? "/flui" : "";

module.exports = {
  expo: {
    name: "flui-charge-map",
    slug: "flui-charge-map",
    version: "1.0.0",
    orientation: "portrait",
    icon: "./src/assets/images/icon.png",
    scheme: "fluichargemap",
    userInterfaceStyle: "automatic",
    newArchEnabled: true,
    ios: {
      supportsTablet: true,
      config: {
        googleMapsApiKey: googleMapsApiKeyIos,
      },
    },
    android: {
      adaptiveIcon: {
        backgroundColor: "#E6F4FE",
        foregroundImage: "./src/assets/images/android-icon-foreground.png",
        monochromeImage: "./src/assets/images/android-icon-monochrome.png",
      },
      edgeToEdgeEnabled: true,
      predictiveBackGestureEnabled: false,
      config: {
        googleMaps: {
          apiKey: googleMapsApiKeyAndroid,
        },
      },
    },
    web: {
      output: "static",
      favicon: "./src/assets/images/favicon.png",
    },
    plugins: [
      "expo-router",
      [
        "expo-splash-screen",
        {
          image: "./src/assets/images/splash-icon.png",
          imageWidth: 200,
          resizeMode: "contain",
          backgroundColor: "#ffffff",
          dark: {
            backgroundColor: "#000000",
          },
        },
      ],
      "expo-font",
      [
        "expo-location",
        { locationWhenInUsePermission: "Permitir que o Flui use sua localização ao escolher a origem." },
      ],
    ],
    experiments: {
      ...(webBasePath ? { baseUrl: webBasePath } : {}),
      typedRoutes: true,
      reactCompiler: true,
    },
  },
};
