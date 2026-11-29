// Background ticker. Timers in hidden pages are throttled to about once a second, but dedicated
// workers are not, so this keeps the session clock and the video-PiP canvas moving while the page is hidden.
let id: ReturnType<typeof setInterval> | undefined

self.onmessage = (e: MessageEvent<{ run: boolean; intervalMs?: number }>) => {
  clearInterval(id)
  if (e.data.run) id = setInterval(() => self.postMessage(0), e.data.intervalMs ?? 50)
}
