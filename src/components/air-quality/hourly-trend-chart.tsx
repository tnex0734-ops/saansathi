"use client";

import React, { useMemo, useState } from "react";
import { Table, TrendingUp } from "lucide-react";
import type { HourlyForecastPoint } from "@/types/air-quality";
import { formatHourLabel } from "@/lib/utils/format";

interface HourlyTrendChartProps {
  points: HourlyForecastPoint[];
  isDemo: boolean;
  isStale: boolean;
  bestWindowLabel: string;
}

export function HourlyTrendChart({
  points,
  isDemo,
  isStale,
  bestWindowLabel,
}: HourlyTrendChartProps) {
  const [showTable, setShowTable] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState<number>(0);

  const daySlice = useMemo(() => {
    const valid = points.filter((p) => typeof p.pm25 === "number").slice(0, 24);
    return valid;
  }, [points]);

  if (daySlice.length < 2) {
    return (
      <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface-soft)] p-5 text-sm text-[var(--ink-muted)]">
        Hourly forecast trend is unavailable right now. Check official local CPCB bulletins before scheduling outdoor activity.
      </div>
    );
  }

  const values = daySlice.map((p) => p.pm25 ?? 0);
  const maxVal = Math.max(...values, 40);
  const minVal = Math.min(...values);

  const width = 640;
  const height = 210;
  const padLeft = 40;
  const padRight = 16;
  const padTop = 20;
  const padBottom = 34;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const coords = daySlice.map((pt, idx) => {
    const x = padLeft + (idx / Math.max(1, daySlice.length - 1)) * plotW;
    const y = padTop + plotH - ((pt.pm25 ?? 0) / maxVal) * plotH;
    return { x, y, pt };
  });

  const linePath = coords
    .map((c, idx) => `${idx === 0 ? "M" : "L"}${c.x.toFixed(1)},${c.y.toFixed(1)}`)
    .join(" ");

  const firstCoord = coords[0];
  const lastCoord = coords[coords.length - 1];
  const activeCoord = coords[Math.min(selectedIndex, coords.length - 1)];
  if (!firstCoord || !lastCoord || !activeCoord) {
    return null;
  }

  const areaPath = `${linePath} L${lastCoord.x.toFixed(1)},${(
    padTop + plotH
  ).toFixed(1)} L${firstCoord.x.toFixed(1)},${(padTop + plotH).toFixed(1)} Z`;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-medium text-[var(--ink-muted)]">
          <TrendingUp className="h-4 w-4 text-[var(--brand)]" aria-hidden="true" />
          <span>
            24h modelled PM2.5 trend (µg/m³){isDemo ? " · DEMO" : ""}
            {isStale ? " · STALE" : ""}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setShowTable((v) => !v)}
          aria-expanded={showTable}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--surface-soft)]"
        >
          <Table className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{showTable ? "Show chart" : "Data table"}</span>
        </button>
      </div>

      {!showTable ? (
        <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-3">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-[var(--ink)] tabular-nums">
              {formatHourLabel(activeCoord.pt.time)}: {activeCoord.pt.pm25} µg/m³ PM2.5
              {activeCoord.pt.pm10 !== null ? ` · ${activeCoord.pt.pm10} µg/m³ PM10` : ""}
            </span>
            <span className="text-[var(--ink-muted)]">
              Range: {Math.round(minVal)}–{Math.round(maxVal)} µg/m³
            </span>
          </div>

          <svg
            viewBox={`0 0 ${width} ${height}`}
            role="img"
            aria-label={`24-hour modelled PM2.5 trend chart ranging from ${Math.round(minVal)} to ${Math.round(maxVal)} micrograms per cubic metre.`}
            className="h-auto w-full overflow-visible"
          >
            {/* Horizontal grid lines */}
            {[0, 0.5, 1].map((ratio) => {
              const y = padTop + plotH * (1 - ratio);
              const labelVal = Math.round(maxVal * ratio);
              return (
                <g key={ratio}>
                  <line
                    x1={padLeft}
                    y1={y}
                    x2={width - padRight}
                    y2={y}
                    stroke="#dce5dd"
                    strokeDasharray="4 4"
                    strokeWidth="1"
                  />
                  <text
                    x={padLeft - 8}
                    y={y + 4}
                    textAnchor="end"
                    fontSize="11"
                    fill="#4b5f5a"
                    className="tabular-nums"
                  >
                    {labelVal}
                  </text>
                </g>
              );
            })}

            {/* Area fill */}
            <path d={areaPath} fill="#ddece5" opacity="0.65" />

            {/* Line */}
            <path
              d={linePath}
              fill="none"
              stroke={isStale ? "#94591b" : "#1f5b50"}
              strokeWidth="2.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Interactive dots */}
            {coords.map((c, idx) => {
              const isSelected = idx === selectedIndex;
              return (
                <g key={c.pt.time}>
                  <circle
                    cx={c.x}
                    cy={c.y}
                    r={isSelected ? 5.5 : 3}
                    fill={isSelected ? "#d99a43" : "#1f5b50"}
                    stroke="#ffffff"
                    strokeWidth="1.5"
                  />
                  <circle
                    cx={c.x}
                    cy={c.y}
                    r={14}
                    fill="transparent"
                    className="cursor-pointer"
                    onClick={() => setSelectedIndex(idx)}
                  />
                </g>
              );
            })}

            {/* X-axis labels every 6 hours */}
            {coords
              .filter((_, idx) => idx % 6 === 0 || idx === coords.length - 1)
              .map((c) => (
                <text
                  key={c.pt.time}
                  x={c.x}
                  y={height - 10}
                  textAnchor="middle"
                  fontSize="11"
                  fill="#4b5f5a"
                  className="tabular-nums"
                >
                  {formatHourLabel(c.pt.time)}
                </text>
              ))}
          </svg>

          {/* Keyboard-accessible hour selector strip */}
          <div className="mt-2 flex items-center gap-2">
            <label htmlFor="hour-slider" className="text-xs font-medium text-[var(--ink-muted)]">
              Inspect hour:
            </label>
            <input
              id="hour-slider"
              type="range"
              min={0}
              max={daySlice.length - 1}
              value={selectedIndex}
              onChange={(e) => setSelectedIndex(Number(e.target.value))}
              aria-label="Inspect modelled hourly forecast value"
              aria-valuetext={`${formatHourLabel(activeCoord.pt.time)}: ${activeCoord.pt.pm25 ?? "unavailable"} micrograms per cubic metre PM2.5`}
              className="h-2 flex-1 accent-[var(--brand)]"
            />
          </div>
        </div>
      ) : (
        <div className="max-h-64 overflow-y-auto rounded-xl border border-[var(--line)] bg-[var(--surface)]">
          <table className="w-full text-left text-xs">
            <caption className="sr-only">
              24-hour modelled PM2.5, PM10, and NO2 forecast trend in micrograms per cubic metre
            </caption>
            <thead className="sticky top-0 bg-[var(--surface-soft)] text-[var(--ink)]">
              <tr>
                <th scope="col" className="px-3 py-2 font-semibold">Hour</th>
                <th scope="col" className="px-3 py-2 font-semibold">PM2.5 (µg/m³)</th>
                <th scope="col" className="px-3 py-2 font-semibold">PM10 (µg/m³)</th>
                <th scope="col" className="px-3 py-2 font-semibold">NO2 (µg/m³)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)] tabular-nums">
              {daySlice.map((row) => (
                <tr key={row.time}>
                  <th scope="row" className="px-3 py-1.5 font-medium text-[var(--ink)]">
                    {formatHourLabel(row.time)}
                  </th>
                  <td className="px-3 py-1.5 text-[var(--ink)]">{row.pm25 ?? "—"}</td>
                  <td className="px-3 py-1.5 text-[var(--ink-muted)]">{row.pm10 ?? "—"}</td>
                  <td className="px-3 py-1.5 text-[var(--ink-muted)]">{row.no2 ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="text-xs text-[var(--ink-muted)]">
        Relative daytime dip: <strong className="text-[var(--ink)]">{bestWindowLabel}</strong>. Modelled estimates are for relative timing only—never an official CPCB AQI or safety certification.
      </p>
    </div>
  );
}
