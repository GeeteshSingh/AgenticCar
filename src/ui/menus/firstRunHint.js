const KEY = 'wayfound-drive-hint-seen'
export function shouldShowDriveHint(storage) { try { return storage.getItem(KEY) !== 'yes' } catch { return true } }
export function dismissDriveHint(storage) { try { storage.setItem(KEY, 'yes') } catch { /* Unavailable storage only affects persistence. */ } }
