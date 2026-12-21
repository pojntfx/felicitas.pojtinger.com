// Adapted from https://git.vanlug.ca/vanlug/vanlug.ca/src/branch/main/assets/js/events.js

export const proxyImageUrl = (url, api, size = "lg") => {
  if (!url) return "";
  return `${api}/image?url=${encodeURIComponent(url)}&size=${size}`;
};
