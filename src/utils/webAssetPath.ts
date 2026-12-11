const webBasePath = process.env.EXPO_PUBLIC_FLUI_WEB_BASE_PATH === "/flui" ? "/flui" : "";

export function webAssetPath(path: `/${string}`) {
  return webBasePath + path;
}
