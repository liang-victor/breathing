// Video Picture-in-Picture fallback (Safari, iOS): the session is drawn to a canvas and streamed
// into a <video>, which the browser can float. Only the native play/pause control is interactive.

export const videoPipSupported = () =>
  typeof document !== 'undefined' &&
  'pictureInPictureEnabled' in document &&
  document.pictureInPictureEnabled &&
  typeof HTMLCanvasElement.prototype.captureStream === 'function'

export interface VideoPip {
  canvas: HTMLCanvasElement
  video: HTMLVideoElement
  close(): void
}

/**
 * Must be called from a user gesture. `draw` is called once before playback so the stream has a frame.
 * `onPlayPause` reports the user pressing the PiP window's play/pause control.
 */
export async function openVideoPip(opts: {
  draw: (canvas: HTMLCanvasElement) => void
  onPlayPause: (playing: boolean) => void
  onClose: () => void
}): Promise<VideoPip> {
  const canvas = document.createElement('canvas')
  canvas.width = 320
  canvas.height = 320
  opts.draw(canvas)

  const video = document.createElement('video')
  video.muted = true
  video.playsInline = true
  video.srcObject = canvas.captureStream(30)
  // Kept in the DOM (some browsers require it) but out of sight.
  Object.assign(video.style, { position: 'fixed', width: '1px', height: '1px', opacity: '0', pointerEvents: 'none', bottom: '0' })
  document.body.appendChild(video)

  let closed = false
  const onPlay = () => opts.onPlayPause(true)
  const onPause = () => opts.onPlayPause(false)
  const close = () => {
    if (closed) return
    closed = true
    video.removeEventListener('play', onPlay)
    video.removeEventListener('pause', onPause)
    if (document.pictureInPictureElement === video) void document.exitPictureInPicture().catch(() => {})
    video.srcObject = null
    video.remove()
    opts.onClose()
  }
  video.addEventListener('leavepictureinpicture', close)

  try {
    await video.play()
    await video.requestPictureInPicture()
  } catch (err) {
    close()
    throw err
  }
  video.addEventListener('play', onPlay)
  video.addEventListener('pause', onPause)
  return { canvas, video, close }
}
