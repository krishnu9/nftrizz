"use client"

import { useEffect, useRef, useState } from "react"
import { cn } from "@/lib/utils"

type Point = { label: string; value: number; note?: string }

const HEIGHT = 200
const PAD = { top: 12, right: 8, bottom: 24, left: 44 }
const number = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 })
const axis = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1, notation: "compact" })

/** Round axis values covering min to max. */
function ticks(min: number, max: number, whole: boolean): number[] {
  if (max <= min) max = min + 1
  const raw = (max - min) / 3
  const mag = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((x) => x >= raw && (!whole || Number.isInteger(x)))!
  const out: number[] = []
  for (let v = Math.floor(min / step) * step; ; v += step) {
    out.push(v)
    if (v >= max) return out
  }
}

/** One series as a line or bars, with a tooltip by mouse, touch or arrow keys, and a table view. */
export function Chart({
  title,
  kind,
  points,
  unit = "SOL",
  className,
}: {
  title: string
  kind: "line" | "bar"
  points: Point[]
  unit?: string
  className?: string
}) {
  const box = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  const [active, setActive] = useState<number | null>(null)
  const [table, setTable] = useState(false)

  useEffect(() => {
    if (!box.current) return
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    observer.observe(box.current)
    return () => observer.disconnect()
  }, [table])

  // With no points there's no range to scale to, so fall back to 0.
  const values = points.length ? points.map((p) => p.value) : [0]
  const scale = ticks(kind === "bar" ? 0 : Math.min(...values), Math.max(...values), unit !== "SOL")
  const [low, high] = [scale[0], scale[scale.length - 1]]
  const plotW = Math.max(0, width - PAD.left - PAD.right)
  const plotH = HEIGHT - PAD.top - PAD.bottom
  const slot = plotW / Math.max(1, points.length)
  const x = (i: number) =>
    PAD.left + (kind === "bar" ? slot * (i + 0.5) : points.length > 1 ? (plotW * i) / (points.length - 1) : plotW / 2)
  const y = (v: number) => PAD.top + plotH * (1 - (v - low) / (high - low))
  const labelled = [0, Math.floor((points.length - 1) / 2), points.length - 1].filter((v, i, a) => a.indexOf(v) === i)
  const at = active === null ? null : points[active]
  const barW = Math.min(24, Math.max(1, slot - 2))

  const onMove = (clientX: number) => {
    const px = clientX - box.current!.getBoundingClientRect().left - PAD.left
    const i = kind === "bar" ? Math.floor(px / slot) : Math.round((px / plotW) * (points.length - 1))
    setActive(Math.min(points.length - 1, Math.max(0, i)))
  }

  return (
    <figure className={cn("min-w-0", className)}>
      <figcaption className="mb-3 flex items-baseline justify-between gap-3">
        <h3 className="text-base font-bold">{title}</h3>
        {points.length > 0 && (
          <button type="button" onClick={() => setTable(!table)} className="text-muted-foreground hover:text-foreground text-sm">
            {table ? "Show chart" : "Show table"}
          </button>
        )}
      </figcaption>
      {points.length === 0 ? (
        <p className="bg-surface text-muted-foreground grid h-[200px] place-items-center rounded-xl text-sm">Nothing to chart yet</p>
      ) : table ? (
        <div className="h-[200px] overflow-y-auto">
          <table className="w-full text-sm tabular-nums">
            <tbody>
              {points.map((p, i) => (
                <tr key={i} className="border-b">
                  <th scope="row" className="text-muted-foreground py-1.5 text-left font-normal">{p.label}</th>
                  <td className="text-right">{number.format(p.value)} {unit}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div
          ref={box}
          className="relative h-[200px] touch-pan-y"
          tabIndex={0}
          role="group"
          aria-label={`${title}. Use the arrow keys to read values.`}
          onPointerMove={(e) => onMove(e.clientX)}
          onPointerDown={(e) => onMove(e.clientX)}
          onPointerLeave={() => setActive(null)}
          onBlur={() => setActive(null)}
          onKeyDown={(e) => {
            const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0
            if (!step) return
            e.preventDefault()
            setActive((i) => Math.min(points.length - 1, Math.max(0, i === null ? points.length - 1 : i + step)))
          }}
        >
          {width > 0 && (
            <svg width={width} height={HEIGHT} aria-hidden className="block">
              {scale.map((v) => (
                <g key={v}>
                  <line x1={PAD.left} x2={width - PAD.right} y1={y(v)} y2={y(v)} className="stroke-border" />
                  <text x={PAD.left - 8} y={y(v) + 4} textAnchor="end" className="fill-muted-foreground text-xs tabular-nums">{axis.format(v)}</text>
                </g>
              ))}
              {labelled.map((i) => (
                <text
                  key={i} x={x(i)} y={HEIGHT - 6}
                  textAnchor={points.length === 1 || (kind === "bar" && slot > 60) ? "middle" : i === 0 ? "start" : i === points.length - 1 ? "end" : "middle"}
                  className="fill-muted-foreground text-xs"
                >
                  {points[i].label}
                </text>
              ))}
              {kind === "line" ? (
                <>
                  <path
                    d={`M${points.map((p, i) => `${x(i)},${y(p.value)}`).join("L")}L${x(points.length - 1)},${y(low)}L${x(0)},${y(low)}Z`}
                    className="fill-primary opacity-10"
                  />
                  <path
                    d={`M${points.map((p, i) => `${x(i)},${y(p.value)}`).join("L")}`}
                    fill="none" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" className="stroke-primary"
                  />
                  {points.length === 1 && <circle cx={x(0)} cy={y(points[0].value)} r={4} className="fill-primary" />}
                  {at && active !== null && (
                    <>
                      <line x1={x(active)} x2={x(active)} y1={PAD.top} y2={PAD.top + plotH} className="stroke-muted-foreground" />
                      <circle cx={x(active)} cy={y(at.value)} r={5} strokeWidth={2} className="fill-primary stroke-background" />
                    </>
                  )}
                </>
              ) : (
                points.map((p, i) => {
                  const h = y(low) - y(p.value)
                  if (h <= 0) return null
                  const r = Math.min(4, h, barW / 2)
                  const left = x(i) - barW / 2
                  return (
                    <path
                      key={i}
                      d={`M${left},${y(low)}v${-(h - r)}q0,${-r} ${r},${-r}h${barW - 2 * r}q${r},0 ${r},${r}v${h - r}Z`}
                      className={cn("fill-primary", active !== null && active !== i && "opacity-40")}
                    />
                  )
                })
              )}
            </svg>
          )}
          {at && active !== null && (
            <div
              role="status"
              className="bg-foreground text-background pointer-events-none absolute top-0 z-10 rounded-lg px-3 py-1.5 text-xs whitespace-nowrap"
              style={x(active) > width / 2 ? { right: width - x(active) + 10 } : { left: x(active) + 10 }}
            >
              <span className="block text-sm font-bold tabular-nums">{number.format(at.value)} {unit}</span>
              {at.label}{at.note && `, ${at.note}`}
            </div>
          )}
        </div>
      )}
    </figure>
  )
}
