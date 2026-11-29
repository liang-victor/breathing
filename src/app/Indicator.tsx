import type { IndicatorStyle } from './settings'

interface Props {
  style: IndicatorStyle
  /** 0..1 */
  level: number
  color: string
}

export function Indicator({ style, level, color }: Props) {
  if (style === 'bar') {
    return (
      <div className="bar-wrap" aria-hidden="true">
        <div className="bar" style={{ height: `${level * 100}%`, ['--phase-color' as string]: color }} />
      </div>
    )
  }
  const scale = 0.35 + 0.65 * level
  return (
    <div className="circle-wrap" aria-hidden="true">
      <div className="circle-track" />
      <div className="circle" style={{ transform: `scale(${scale})`, ['--phase-color' as string]: color }} />
    </div>
  )
}
