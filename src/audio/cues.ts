// Synthesized cue sounds (ADR 3). Everything is generated with oscillators and gain envelopes.

export type CueName = 'inhale' | 'exhale' | 'holdStart' | 'holdEnd'

export interface CueHandle {
  cancel(): void
}

interface Partial {
  freq: number
  /** Frequency to glide to over the note, if any. */
  to?: number
  gain: number
}

class CuePlayer {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private volume = 0.6

  /** Must be called from a user gesture (e.g. the Start button) for mobile browsers to allow sound. */
  unlock() {
    if (!this.ctx) {
      const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!Ctx) return
      this.ctx = new Ctx()
      this.master = this.ctx.createGain()
      this.master.gain.value = this.volume
      this.master.connect(this.ctx.destination)
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume()
  }

  setVolume(volume: number) {
    this.volume = volume
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(volume, this.ctx.currentTime, 0.02)
  }

  /** Plays a cue at a performance.now() timestamp (default: immediately). */
  play(name: CueName, at?: number): CueHandle {
    const t = this.toContextTime(at)
    if (t === null) return noop
    switch (name) {
      case 'inhale':
        return this.note(t, 0.7, [{ freq: 330, to: 440, gain: 0.5 }])
      case 'exhale':
        return this.note(t, 0.7, [{ freq: 440, to: 330, gain: 0.5 }])
      case 'holdStart':
        return this.note(t, 1.6, bell(220, 0.55))
      case 'holdEnd': {
        const a = this.note(t, 0.9, bell(523.25, 0.35))
        const b = this.note(t + 0.18, 1.1, bell(659.25, 0.35))
        return { cancel: () => (a.cancel(), b.cancel()) }
      }
    }
  }

  /** A very soft, short tick for counting seconds through holds. */
  tick(at?: number): CueHandle {
    const t = this.toContextTime(at)
    if (t === null) return noop
    return this.note(t, 0.08, [{ freq: 1200, gain: 0.08 }], 0.002)
  }

  private toContextTime(at?: number) {
    if (!this.ctx || !this.master) return null
    const delay = at === undefined ? 0 : Math.max(0, (at - performance.now()) / 1000)
    return this.ctx.currentTime + delay
  }

  private note(start: number, duration: number, partials: Partial[], attack = 0.04): CueHandle {
    const ctx = this.ctx!
    const env = ctx.createGain()
    env.gain.setValueAtTime(0.0001, start)
    env.gain.exponentialRampToValueAtTime(1, start + attack)
    env.gain.exponentialRampToValueAtTime(0.0001, start + duration)
    env.connect(this.master!)
    const oscs = partials.map((p) => {
      const osc = ctx.createOscillator()
      const g = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(p.freq, start)
      if (p.to) osc.frequency.exponentialRampToValueAtTime(p.to, start + duration * 0.8)
      g.gain.value = p.gain
      osc.connect(g).connect(env)
      osc.start(start)
      osc.stop(start + duration + 0.05)
      return osc
    })
    oscs[0]!.onended = () => env.disconnect()
    return {
      cancel: () => {
        for (const osc of oscs) {
          try {
            osc.stop()
          } catch {
            // already stopped
          }
        }
        env.disconnect()
      },
    }
  }
}

/** A soft bell: fundamental plus quieter inharmonic partials. */
function bell(freq: number, gain: number): Partial[] {
  return [
    { freq, gain },
    { freq: freq * 2.01, gain: gain * 0.3 },
    { freq: freq * 3.03, gain: gain * 0.12 },
  ]
}

const noop: CueHandle = { cancel() {} }

export const cuePlayer = new CuePlayer()
