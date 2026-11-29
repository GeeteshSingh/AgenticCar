export async function shareDrive(navigatorObject, url, tagline) {
  try {
    if (navigatorObject.share) { await navigatorObject.share({ text: tagline, url }); return 'shared' }
    if (navigatorObject.clipboard?.writeText) { await navigatorObject.clipboard.writeText(url); return 'copied' }
  } catch { return 'unavailable' }
  return 'unavailable'
}
