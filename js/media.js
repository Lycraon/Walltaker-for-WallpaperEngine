import { settings } from "./settings.js";
import { decodeBase64, getUrlFilename } from "./utils.js";

export function getMediaProxyUrl() {
  return settings.mediaProxyURL?.trim() || settings.serverURL;
}

export function isMediaProxyUrl(parsedUrl) {
  try {
    const proxyUrl = new URL(
      getMediaProxyUrl()
    );
    return (
      parsedUrl.origin === proxyUrl.origin ||
      parsedUrl.pathname.includes('/e621-media')
    );
  } catch {
    return false;
  }
}

export function getMd5(url) {
  if (!url?.trim()) return null;

  try {
    const parsed = new URL(url);
    if (isMediaProxyUrl(parsed)) {
      return getProxyMd5(parsed);
    }

    const filename = getUrlFilename(url);
    const match = /^([a-f0-9]{32})(?:\.[a-z0-9]+)?$/i.exec(filename || '');
    return match?.[1]?.toLowerCase() || null;
  } catch {
    return null;
  }
}

export function getMediaKey(url) {
  const md5 = getMd5(url);
  return md5 ? `md5:${md5}` : `url:${url}`;
}

function getProxyMd5(parsedUrl) {
  const token = parsedUrl.searchParams.get('token');
  if (!token) return null;

  try {
    const encodedMetadata = decodeURIComponent(token).split('--')[0];
    const json = decodeBase64(encodedMetadata);
    if (!json) return null;

    const metadata = JSON.parse(json);
    const nestedMessage = metadata?._rails?.message;
    if (!nestedMessage) return null;

    const nestedUrl = decodeBase64(nestedMessage);
    if (!nestedUrl) return null;

    const match = /([a-f0-9]{32})(?:\.[a-z0-9]+)?/i.exec(nestedUrl);
    return match?.[1]?.toLowerCase() || null;
  } catch {
    return null;
  }
}
