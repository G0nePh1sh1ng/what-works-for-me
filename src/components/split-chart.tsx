"use client";

import { useEffect, useRef, useState } from "react";
import type { ChartData } from "@/lib/model/explain";

const HEIGHT = 300;
const EDGE = { top: 34, right: 12, bottom: 48, left: 46 };
/** Whole-number levers stack dots on top of each other, so they are spread a little. */
const SPREAD = 0.34;

export function SplitChart({ data, title }: { data: ChartData; title: string }) {
  const frame = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(640);
  const [active, setActive] = useState<number | null>(null);

  useEffect(() => {
    const element = frame.current;
    if (!element) {
      return;
    }
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const levers = data.points.map((point) => point.lever);
  const isWhole = levers.every(Number.isInteger);
  const [first, last] = [Math.min(...levers), Math.max(...levers)];
  const margin = isWhole ? 0.6 : Math.max(0.15, (last - first) * 0.05);
  const [xMin, xMax] = [first - margin, last + margin];
  const limit = niceLimit(data.points.map((point) => point.outcome));
  const x = (value: number) =>
    EDGE.left + ((value - xMin) / (xMax - xMin)) * (width - EDGE.left - EDGE.right);
  const y = (value: number) =>
    EDGE.top +
    ((limit.high - value) / (limit.high - limit.low)) *
      (HEIGHT - EDGE.top - EDGE.bottom);

  const dots = data.points.map((point, index) => ({
    ...point,
    isBetter: point.lever > data.cut === data.betterAbove,
    cx: x(point.lever + (isWhole ? (((index * 0.618) % 1) - 0.5) * 2 * SPREAD : 0)),
    cy: y(point.outcome),
  }));
  const nextUp = Math.min(...levers.filter((value) => value > data.cut));
  const split = x((data.cut + nextUp) / 2);
  const [left, right] = [EDGE.left, width - EDGE.right];
  const sides = [
    {
      from: left,
      to: split,
      mean: data.meanBelow,
      label: data.belowLabel,
      isBetter: !data.betterAbove,
    },
    {
      from: split,
      to: right,
      mean: data.meanAbove,
      label: data.aboveLabel,
      isBetter: data.betterAbove,
    },
  ];
  const picked = active === null ? null : dots[active];

  function pick(event: React.PointerEvent<SVGSVGElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const [px, py] = [event.clientX - box.left, event.clientY - box.top];
    let nearest = -1;
    let distance = 24 ** 2;
    dots.forEach((dot, index) => {
      const gap = (dot.cx - px) ** 2 + (dot.cy - py) ** 2;
      if (gap < distance) {
        [nearest, distance] = [index, gap];
      }
    });
    setActive(nearest === -1 ? null : nearest);
  }

  return (
    <figure>
      <figcaption className="text-sm text-soft">{data.yLabel}</figcaption>
      <div className="relative mt-1" ref={frame}>
        <svg
          aria-label={title}
          className="block touch-pan-y"
          height={HEIGHT}
          onPointerDown={pick}
          onPointerLeave={(event) => {
            // Lifting a finger also counts as leaving, and a tapped value should stay.
            if (event.pointerType === "mouse") {
              setActive(null);
            }
          }}
          onPointerMove={pick}
          role="img"
          width="100%"
        >
          {limit.ticks.map((tick) => (
            <g key={tick}>
              <line
                stroke={tick === 0 ? "#8793aa" : "#e3e9f2"}
                x1={left}
                x2={right}
                y1={y(tick)}
                y2={y(tick)}
              />
              <text
                fill="#52607a"
                fontSize={12}
                textAnchor="end"
                x={left - 8}
                y={y(tick) + 4}
              >
                {tick > 0 ? `+${tick}` : tick}%
              </text>
            </g>
          ))}
          <line
            stroke="#16213a"
            strokeDasharray="4 4"
            x1={split}
            x2={split}
            y1={EDGE.top - 6}
            y2={HEIGHT - EDGE.bottom}
          />
          {dots.map((dot, index) => (
            <circle
              cx={dot.cx}
              cy={dot.cy}
              fill={dot.isBetter ? "#2f5fd0" : "#c2571a"}
              fillOpacity={active === index ? 1 : 0.42}
              key={index}
              r={active === index ? 6 : 4}
              stroke="#ffffff"
              strokeWidth={1}
            />
          ))}
          {sides.map((side) => (
            <g key={side.label}>
              <line
                stroke="#ffffff"
                strokeWidth={7}
                x1={side.from + 4}
                x2={side.to - 4}
                y1={y(side.mean)}
                y2={y(side.mean)}
              />
              <line
                stroke={side.isBetter ? "#2f5fd0" : "#c2571a"}
                strokeWidth={3}
                x1={side.from + 4}
                x2={side.to - 4}
                y1={y(side.mean)}
                y2={y(side.mean)}
              />
            </g>
          ))}
          {ticksFor(levers, isWhole, width).map((tick) => (
            <text
              fill="#52607a"
              fontSize={12}
              key={tick}
              textAnchor="middle"
              x={x(tick)}
              y={HEIGHT - EDGE.bottom + 18}
            >
              {data.tickLabels[tick] ?? tick}
            </text>
          ))}
          <text
            fill="#52607a"
            fontSize={12}
            textAnchor="middle"
            x={(left + right) / 2}
            y={HEIGHT - 8}
          >
            {data.xLabel}
          </text>
        </svg>
        {picked ? (
          <div
            className="pointer-events-none absolute z-10 rounded-md bg-ink px-2.5 py-1.5 text-sm whitespace-nowrap text-white"
            style={{
              left: Math.min(Math.max(picked.cx, 80), width - 80),
              top: picked.cy - 12,
              transform: "translate(-50%, -100%)",
            }}
          >
            {data.tickLabels[picked.lever] ?? picked.lever}: {signed(picked.outcome)}
          </div>
        ) : null}
      </div>
      <ul className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-sm">
        {sides.map((side) => (
          <li className="flex items-center gap-2" key={side.label}>
            <span
              aria-hidden="true"
              className={`h-[3px] w-5 ${side.isBetter ? "bg-better" : "bg-other"}`}
            />
            {side.label}: average {signed(side.mean)}
          </li>
        ))}
      </ul>
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer text-soft">Show the numbers</summary>
        <div className="mt-2 max-h-64 overflow-auto">
          <table className="plain-table">
            <thead>
              <tr>
                <th scope="col">{data.xLabel}</th>
                <th scope="col">Times</th>
                <th scope="col">Average</th>
              </tr>
            </thead>
            <tbody>
              {rowsFor(data.points).map((row) => (
                <tr key={row.lever}>
                  <td>{data.tickLabels[row.lever] ?? row.lever}</td>
                  <td>{row.count}</td>
                  <td>{signed(row.mean)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-soft">
            Adjusted for the same things as the headline, such as your long-term trend
            and changes in reps, so these differ from raw averages of your log.
          </p>
        </div>
      </details>
    </figure>
  );
}

function signed(value: number): string {
  return `${value >= 0 ? "+" : "-"}${Math.abs(value).toFixed(1)}%`;
}

function niceLimit(values: number[]): { low: number; high: number; ticks: number[] } {
  const low = Math.min(0, ...values);
  const high = Math.max(0, ...values);
  const step = [1, 2, 5, 10, 20, 50].find((size) => (high - low) / size <= 6) ?? 100;
  const from = Math.floor(low / step);
  const to = Math.ceil(high / step);
  return {
    low: from * step,
    high: to * step,
    ticks: Array.from({ length: to - from + 1 }, (_, index) => (from + index) * step),
  };
}

function ticksFor(levers: number[], isWhole: boolean, width: number): number[] {
  const [first, last] = [Math.min(...levers), Math.max(...levers)];
  const most = Math.max(3, Math.floor(width / 70));
  const step = Math.max(1, Math.ceil((last - first) / most));
  if (!isWhole && last - first < 2) {
    return [...new Set(levers)]
      .sort((left, right) => left - right)
      .filter((_, index, all) => index % Math.ceil(all.length / most) === 0);
  }
  const start = Math.ceil(first);
  return Array.from(
    { length: Math.floor((last - start) / step) + 1 },
    (_, index) => start + index * step,
  );
}

function rowsFor(points: ChartData["points"]) {
  const groups = new Map<number, number[]>();
  for (const { lever, outcome } of points) {
    groups.set(lever, [...(groups.get(lever) ?? []), outcome]);
  }
  return [...groups]
    .sort(([left], [right]) => left - right)
    .map(([lever, outcomes]) => ({
      lever,
      count: outcomes.length,
      mean: outcomes.reduce((total, value) => total + value, 0) / outcomes.length,
    }));
}
