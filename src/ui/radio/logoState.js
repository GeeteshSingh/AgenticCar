const failed = new Set()
export const logoAvailable = url => Boolean(url) && !failed.has(url)
export function rememberFailedLogo(url) { if (url) failed.add(url) }
