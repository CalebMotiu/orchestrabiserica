/**
 * E7-08 — /dev/mic (development builds only): what the mic pipeline sees, to
 * tune thresholds on real instruments. Waveform, level against the noise gate,
 * pitch and clarity, spectral flux with its onset threshold and the onsets
 * found, chroma bars with the best chord match. Not translated: developer tool.
 */
import { useEffect, useRef, useState } from 'react'
import { parseChordSymbol } from '@/core/chords'
import { createMicAnalyzer, type MicAnalysis } from '@/features/mic/analysis'
import { matchChord } from '@/features/mic/chroma'
import { toDb } from '@/features/mic/dsp/fft'
import { MicGate } from '@/features/mic/MicGate'
import { MicLevel } from '@/features/mic/MicLevel'
import { micInput } from '@/features/mic/input'
import { useMicFrames, useMicGate, useMicState } from '@/features/mic/useMic'
import { useSettingsStore } from '@/features/progress/settingsStore'

const PITCH_CLASSES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
const CHORDS = ['C', 'D', 'E', 'G', 'A', 'Am', 'Em', 'Dm', 'G7', 'D7', 'E7', 'A7'].map(
  parseChordSymbol,
)
/** Flux history drawn: ~4 s of hops. */
const HISTORY = 400

interface Snapshot {
  analysis: MicAnalysis
  waveform: Float32Array
  gate: number
  chord: string | null
}

export function Component() {
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-4 p-4">
      <h1 className="text-h1">Mic debug</h1>
      <MicGate layout="page">
        <MicDebug />
      </MicGate>
    </main>
  )
}

function MicDebug() {
  const { sampleRate, ambientRms } = useMicState()
  const gate = useMicGate()
  const sensitivity = useSettingsStore((s) => s.micSensitivity)
  const setSensitivity = useSettingsStore((s) => s.setMicSensitivity)
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null)
  const [onsetCount, setOnsetCount] = useState(0)
  const flux = useRef<{ flux: number; threshold: number; onset: boolean }[]>([])
  const latest = useRef<Snapshot | null>(null)
  const fluxCanvas = useRef<HTMLCanvasElement>(null)
  const waveCanvas = useRef<HTMLCanvasElement>(null)

  const analyzer = useRef<{
    rate: number
    analyzer: ReturnType<typeof createMicAnalyzer>
  } | null>(null)

  useMicFrames((frame) => {
    if (analyzer.current?.rate !== frame.sampleRate) {
      analyzer.current = {
        rate: frame.sampleRate,
        analyzer: createMicAnalyzer({
          sampleRate: frame.sampleRate,
          gate,
          chroma: true,
          onFlux: (_t, value, threshold) => {
            flux.current.push({ flux: value, threshold, onset: false })
            if (flux.current.length > HISTORY) flux.current.shift()
          },
        }),
      }
    }
    const a = analyzer.current.analyzer.process(frame)
    if (a.onset !== null) {
      const last = flux.current.at(-1)
      if (last) last.onset = true
    }
    let chord: string | null = null
    if (a.chroma) {
      const best = CHORDS.map((c) => ({ c, m: matchChord(a.chroma as Float32Array, c) })).sort(
        (x, y) => y.m.confidence - x.m.confidence,
      )[0]
      chord = best ? `${best.m.symbol} (${best.m.confidence.toFixed(2)})` : null
    }
    latest.current = { analysis: a, waveform: frame.samples.slice(), gate: gate(), chord }
    if (a.onset !== null) setOnsetCount((n) => n + 1)
  }, sampleRate !== null)

  // Screen refresh: state at ~30 fps, canvases on every animation frame.
  useEffect(() => {
    const id = setInterval(() => setSnapshot(latest.current), 33)
    let raf = 0
    const draw = () => {
      drawWave(waveCanvas.current, latest.current)
      drawFlux(fluxCanvas.current, flux.current)
      raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)
    return () => {
      clearInterval(id)
      cancelAnimationFrame(raf)
    }
  }, [])

  const a = snapshot?.analysis
  const max = a?.chroma ? Math.max(...a.chroma, 1e-6) : 1
  return (
    <div className="flex flex-col gap-4 font-mono text-small">
      <MicLevel />
      <label className="flex items-center gap-3">
        sensitivity {sensitivity.toFixed(2)}
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={sensitivity}
          onChange={(e) => void setSensitivity(Number(e.target.value))}
          className="flex-1"
        />
      </label>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-1 sm:grid-cols-4">
        <dt>sample rate</dt>
        <dd>{sampleRate ?? '–'} Hz</dd>
        <dt>ambient</dt>
        <dd>{ambientRms === null ? 'measuring…' : `${toDb(ambientRms).toFixed(1)} dB`}</dd>
        <dt>level</dt>
        <dd>{a ? `${toDb(a.rms).toFixed(1)} dB` : '–'}</dd>
        <dt>gate</dt>
        <dd>
          {snapshot ? `${toDb(snapshot.gate).toFixed(1)} dB` : '–'}{' '}
          {a?.gateOpen ? 'OPEN' : 'closed'}
        </dd>
        <dt>pitch</dt>
        <dd>
          {a?.pitch.hz
            ? `${a.pitch.hz.toFixed(1)} Hz · midi ${a.pitch.midi} · ${a.pitch.cents?.toFixed(0)}¢`
            : '–'}
        </dd>
        <dt>clarity</dt>
        <dd>{a ? a.pitch.clarity.toFixed(3) : '–'}</dd>
        <dt>onsets</dt>
        <dd>{onsetCount}</dd>
        <dt>best chord</dt>
        <dd>{snapshot?.chord ?? '–'}</dd>
        <dt>audio time</dt>
        <dd>{micInput.now().toFixed(2)} s</dd>
      </dl>

      <section>
        <h2 className="font-bold">waveform (last frame)</h2>
        <canvas
          ref={waveCanvas}
          width={720}
          height={120}
          className="w-full rounded-md bg-surface-sunken"
        />
      </section>
      <section>
        <h2 className="font-bold">spectral flux (blue), threshold (orange), onsets (red)</h2>
        <canvas
          ref={fluxCanvas}
          width={720}
          height={140}
          className="w-full rounded-md bg-surface-sunken"
        />
      </section>
      <section>
        <h2 className="font-bold">chroma</h2>
        <div className="flex h-32 items-end gap-1">
          {PITCH_CLASSES.map((name, i) => (
            <div key={name} className="flex flex-1 flex-col items-center gap-1">
              <div
                className="w-full rounded-t-sm bg-primary"
                style={{ height: `${((a?.chroma?.[i] ?? 0) / max) * 100}px` }}
              />
              <span>{name}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}

function drawWave(canvas: HTMLCanvasElement | null, snap: Snapshot | null) {
  const ctx = canvas?.getContext('2d')
  if (!canvas || !ctx) return
  const { width: w, height: h } = canvas
  ctx.clearRect(0, 0, w, h)
  if (!snap) return
  // Gate lines.
  ctx.strokeStyle = '#e8590c55'
  for (const y of [h / 2 - snap.gate * (h / 2) * 4, h / 2 + snap.gate * (h / 2) * 4]) {
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(w, y)
    ctx.stroke()
  }
  ctx.strokeStyle = '#1c7ed6'
  ctx.beginPath()
  const data = snap.waveform
  for (let i = 0; i < data.length; i++) {
    const x = (i / data.length) * w
    // ×4 so a normal pluck fills the box.
    const y = h / 2 - (data[i] ?? 0) * (h / 2) * 4
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.stroke()
}

function drawFlux(
  canvas: HTMLCanvasElement | null,
  history: readonly { flux: number; threshold: number; onset: boolean }[],
) {
  const ctx = canvas?.getContext('2d')
  if (!canvas || !ctx) return
  const { width: w, height: h } = canvas
  ctx.clearRect(0, 0, w, h)
  const top = Math.max(0.5, ...history.map((p) => Math.max(p.flux, p.threshold)))
  const x = (i: number) => (i / HISTORY) * w
  const y = (v: number) => h - (v / top) * (h - 8)
  const line = (key: 'flux' | 'threshold', color: string) => {
    ctx.strokeStyle = color
    ctx.beginPath()
    history.forEach((p, i) => (i === 0 ? ctx.moveTo(x(i), y(p[key])) : ctx.lineTo(x(i), y(p[key]))))
    ctx.stroke()
  }
  line('threshold', '#e8590c')
  line('flux', '#1c7ed6')
  ctx.fillStyle = '#c92a2a'
  history.forEach((p, i) => {
    if (p.onset) ctx.fillRect(x(i) - 1, 0, 3, h)
  })
}
