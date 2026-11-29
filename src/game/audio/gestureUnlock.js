export function createGestureUnlock(unlock, onSuccess) {
  let complete = false, pending = null
  return () => {
    if (complete) return Promise.resolve(true)
    if (pending) return pending
    try {
      pending = Promise.resolve(unlock()).then(ok => {
        if (ok) { complete = true; onSuccess() }
        return Boolean(ok)
      }).catch(() => false).finally(() => { pending = null })
      return pending
    } catch { return Promise.resolve(false) }
  }
}
