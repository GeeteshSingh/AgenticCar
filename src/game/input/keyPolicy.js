export function shouldIgnoreHotkey(event) {
  if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return true
  const target = event.target?.closest ? event.target : event.target?.parentElement
  return Boolean(target?.isContentEditable || target?.closest?.('input, textarea, select, [role="textbox"], [contenteditable]:not([contenteditable="false"])'))
}
const codes = new Set(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','KeyW','KeyA','KeyS','KeyD','KeyH','KeyC','KeyP','KeyM','KeyR','Escape', ...Array.from({length:9}, (_, i) => `Digit${i+1}`), ...Array.from({length:9}, (_, i) => `Numpad${i+1}`)])
export function shouldPreventGameKey(event, canvasFocused) {
  return canvasFocused && !shouldIgnoreHotkey(event) && codes.has(event.code)
}
