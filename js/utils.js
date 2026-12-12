export function getRGBColor(customColor) {
  const values = customColor.split(' ');
  const rgb = values.slice(0, 3).map((value) => Math.ceil(value * 255));

  if (values.length > 3) {
    return `rgba(${rgb},${values[3]})`;
  }

  return `rgb(${rgb})`;
}

export function getUrlFilename(url) {
  try {
    return new URL(url).pathname.split('/').pop() || null;
  } catch {
    return null;
  }
}

export function decodeBase64(value) {
  if (!value) return null;

  try {
    const base64 = value
      .replaceAll('-', '+')
      .replaceAll('_', '/');
    const padded = base64.padEnd(
      Math.ceil(base64.length / 4) * 4,
      '='
    );
    return atob(padded);
  } catch {
    return null;
  }
}
