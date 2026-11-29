// Document Picture-in-Picture (Chrome/Edge 116+): a real always-on-top window that can host our HTML (ADR 1).

interface DocumentPictureInPicture {
  requestWindow(options?: { width?: number; height?: number }): Promise<Window>
  window: Window | null
}

declare global {
  interface Window {
    documentPictureInPicture?: DocumentPictureInPicture
  }
}

export const documentPipSupported = () => typeof window !== 'undefined' && 'documentPictureInPicture' in window

/** Opens the PiP window (must be called from a user gesture) and copies the page's styles into it. */
export async function openDocumentPip(width = 300, height = 340): Promise<Window> {
  const pip = await window.documentPictureInPicture!.requestWindow({ width, height })
  for (const sheet of Array.from(document.styleSheets)) {
    try {
      const style = pip.document.createElement('style')
      style.textContent = Array.from(sheet.cssRules, (r) => r.cssText).join('\n')
      pip.document.head.appendChild(style)
    } catch {
      // Cross-origin sheet: link it instead.
      if (sheet.href) {
        const link = pip.document.createElement('link')
        link.rel = 'stylesheet'
        link.href = sheet.href
        pip.document.head.appendChild(link)
      }
    }
  }
  for (const { name, value } of Array.from(document.documentElement.attributes)) {
    pip.document.documentElement.setAttribute(name, value)
  }
  pip.document.title = 'Breathing'
  return pip
}
