/** Saves text as a file via a temporary download link. */
export function downloadText(filename: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** e.g. breathing-2026-11-29.json, in local time. */
export function exportFilename(now = new Date()) {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `breathing-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.json`
}
