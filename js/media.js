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

export function getMediaFileType(url) {
  if (!url?.trim()) return null;

  try {
    const parsed = new URL(url);
    let targetUrl = url;

    if (isMediaProxyUrl(parsed)) {
      targetUrl = getProxyMediaUrl(parsed) || url;
    }

    const filename = getUrlFilename(targetUrl);
    const match = /\.([a-z0-9]+)$/i.exec(filename || '');
    return match?.[1]?.toLowerCase() || null;
  } catch {
    return null;
  }
}

export async function getMediaType(url) {
  if (!url?.trim()) return null;

  try {
    const parsed = new URL(url);
    let targetUrl = url;

    if (isMediaProxyUrl(parsed)) {
      const proxyTarget = getProxyMediaUrl(parsed);
      if (proxyTarget) targetUrl = proxyTarget;
    }

    try {
      const response = await fetch(targetUrl, { method: 'HEAD', mode: 'cors' });
      const contentType = response.headers.get('content-type')?.split(';')[0];
      if (contentType?.startsWith('video/')) return 'video';
      if (contentType?.startsWith('image/')) return 'image';
    } catch {
      // Fall back to the URL extension.
    }

    const filename = getUrlFilename(targetUrl);
    const match = /\.([a-z0-9]+)$/i.exec(filename || '');
    const extension = match?.[1]?.toLowerCase();

    if (['mp4', 'webm', 'ogg', 'ogv', 'mov'].includes(extension)) {
      return 'video';
    }
    if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'avif'].includes(extension)) {
      return 'image';
    }
    return null;
  } catch {
    return null;
  }
}

function getProxyMediaUrl(parsedUrl) {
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

    const urlMatch = /https?:\/\/[^\x00-\x20]+/i.exec(nestedUrl);
    return urlMatch?.[0] || null;
  } catch {
    return null;
  }
}

function getProxyMd5(parsedUrl) {
  const mediaUrl = getProxyMediaUrl(parsedUrl);
  if (!mediaUrl) return null;

  const match = /([a-f0-9]{32})(?:\.[a-z0-9]+)?/i.exec(mediaUrl);
  return match?.[1]?.toLowerCase() || null;
}
