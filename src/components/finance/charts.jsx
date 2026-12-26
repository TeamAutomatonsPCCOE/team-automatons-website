'use client';

import { useEffect, useRef, useState } from 'react';
import { formatDay, formatMoney } from '@/lib/finance/shared';

/*
 * Small SVG charts for the finance page, drawn to the site's dark panels:
 * thin marks, hairline grid, 2px gaps between touching marks, labels in
 * text colours (never the data colour), a hover and keyboard tooltip, and a
 * table view of every chart.
 */

const INK = {
    text: '#9a9cad',
    grid: 'rgba(255,255,255,0.07)',
    axis: 'rgba(255,255,255,0.2)',
    surface: '#0f1116',
    hover: 'rgba(255,255,255,0.04)',
};
const GAP = 2;
const RADIUS = 4;
const AXIS_FONT = { fontSize: 11, fill: INK.text, style: { fontVariantNumeric: 'tabular-nums' } };

const COMPACT = new Intl.NumberFormat('en-IN', { notation: 'compact', style: 'currency', currency: 'INR', maximumFractionDigits: 1 });
/** ₹20K, ₹1.5L, ₹2.5Cr: short enough for an axis. */
export const compactMoney = (paise) => COMPACT.format(paise / 100);

const DAY_SHORT = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const shortDay = (day) => DAY_SHORT.format(new Date(`${day}T00:00:00Z`));

/** Round tick values from below `min` to above `max`, about `count` steps, always through 0. */
function niceTicks(min, max, count = 4) {
    let low = Math.min(0, min);
    let high = Math.max(0, max);
    if (high === low) high = low + 100_000;
    const raw = (high - low) / count;
    const power = 10 ** Math.floor(Math.log10(raw));
    const step = [1, 2, 2.5, 5, 10].map((factor) => factor * power).find((candidate) => candidate >= raw);
    low = Math.floor(low / step) * step;
    high = Math.ceil(high / step) * step;
    const ticks = [];
    for (let value = low; value <= high + step / 2; value += step) ticks.push(Math.round(value));
    return ticks;
}

/** The element's width, kept up to date as the layout changes. */
function useWidth() {
    const ref = useRef(null);
    const [width, setWidth] = useState(0);
    useEffect(() => {
        const element = ref.current;
        if (!element) return undefined;
        const observer = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
        observer.observe(element);
        return () => observer.disconnect();
    }, []);
    return [ref, width];
}

/** A bar with its data end rounded and its baseline end square. */
function barPath(x, top, width, height, roundTop) {
    const r = Math.min(RADIUS, width / 2, height);
    if (height <= 0) return '';
    if (roundTop) {
        return `M${x},${top + height}V${top + r}Q${x},${top} ${x + r},${top}H${x + width - r}Q${x + width},${top} ${x + width},${top + r}V${top + height}Z`;
    }
    const bottom = top + height;
    return `M${x},${top}V${bottom - r}Q${x},${bottom} ${x + r},${bottom}H${x + width - r}Q${x + width},${bottom} ${x + width},${bottom - r}V${top}Z`;
}

// ---------------------------------------------------------------- the card

function Legend({ items }) {
    return (
        <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-mute">
            {items.map((item) => (
                <li key={item.label} className="inline-flex items-center gap-1.5">
                    {item.kind === 'line' ? (
                        <span aria-hidden className="h-0.5 w-3.5 rounded-full" style={{ background: item.color }} />
                    ) : item.kind === 'dash' ? (
                        <span aria-hidden className="w-3.5 border-t-[1.5px] border-dashed" style={{ borderColor: item.color }} />
                    ) : (
                        <span aria-hidden className="h-2.5 w-2.5 rounded-[3px]" style={{ background: item.color }} />
                    )}
                    {item.label}
                </li>
            ))}
        </ul>
    );
}

function DataTable({ columns, rows }) {
    return (
        <div className="mt-4 max-h-80 overflow-auto rounded-xl border border-line" data-lenis-prevent>
            <table className="w-full text-sm">
                <thead className="sticky top-0 bg-panel-2">
                    <tr>
                        {columns.map((column, i) => (
                            <th key={column} scope="col" className={`whitespace-nowrap px-3 py-2 text-xs font-normal text-dim ${i ? 'text-right' : 'text-left'}`}>
                                {column}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {rows.map((row) => (
                        <tr key={row.key} className="border-t border-line">
                            {row.cells.map((cell, i) => (
                                <td key={columns[i]} className={`whitespace-nowrap px-3 py-2 ${i ? 'text-right font-mono tabular-nums text-mute' : 'text-ink'}`}>
                                    {cell}
                                </td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

/** A panel holding one chart, its legend, and a switch to the same numbers as a table. */
export function ChartCard({ eyebrow, title, legend, table, empty, className = '', children }) {
    const [asTable, setAsTable] = useState(false);
    return (
        <section className={`panel flex min-w-0 flex-col p-5 sm:p-6 ${className}`}>
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                    <p className="eyebrow">{eyebrow}</p>
                    <h3 className="mt-1 text-lg font-semibold tracking-tight text-ink">{title}</h3>
                </div>
                {!empty && table && (
                    <button
                        type="button"
                        onClick={() => setAsTable((value) => !value)}
                        aria-pressed={asTable}
                        className="shrink-0 rounded-full border border-line px-3 py-1 text-xs text-mute transition-colors hover:border-line-strong hover:text-ink"
                    >
                        {asTable ? 'Show chart' : 'Show table'}
                    </button>
                )}
            </div>
            {empty ? (
                <p className="mt-6 text-sm text-mute">{empty}</p>
            ) : asTable ? (
                <DataTable {...table} />
            ) : (
                <>
                    {legend?.length > 0 && <Legend items={legend} />}
                    {/* Plots sit at the bottom, so charts side by side share one baseline. */}
                    <div className="mt-auto pt-4">{children}</div>
                </>
            )}
        </section>
    );
}

/** The hover readout: values lead, names follow, each keyed by a short line of its colour. */
function Tooltip({ x, width, title, rows }) {
    const flip = x > width * 0.55;
    return (
        <div
            aria-hidden
            className="pointer-events-none absolute top-0 z-10 min-w-36 rounded-xl border border-line-strong bg-panel-2/95 px-3 py-2 text-xs shadow-xl backdrop-blur-md"
            style={flip ? { right: Math.max(0, width - x + 12) } : { left: x + 12 }}
        >
            <p className="text-dim">{title}</p>
            <ul className="mt-1 space-y-1">
                {rows.map((row) => (
                    <li key={row.label} className="flex items-center gap-2 whitespace-nowrap">
                        <span aria-hidden className="h-0.5 w-3 shrink-0 rounded-full" style={{ background: row.color ?? 'transparent' }} />
                        <span className="font-mono text-sm font-semibold tabular-nums text-ink">{row.value}</span>
                        <span className="text-mute">{row.label}</span>
                    </li>
                ))}
            </ul>
        </div>
    );
}

// ---------------------------------------------------------------- line

/**
 * A running total over time, drawn as steps (it holds its value until the
 * next change), with an optional dashed reference line for each target.
 */
export function LineChart({ points, color, name, refs = [], endLabel = false, height = 220 }) {
    const [ref, width] = useWidth();
    const [active, setActive] = useState(null);

    const pad = { top: 18, right: 12, bottom: 26, left: 54 };
    const values = [...points.map((point) => point.value), ...refs.map((line) => line.value)];
    const ticks = niceTicks(Math.min(...values), Math.max(...values));
    const yMin = ticks[0];
    const yMax = ticks[ticks.length - 1];
    const plotW = Math.max(1, width - pad.left - pad.right);
    const plotH = height - pad.top - pad.bottom;
    const times = points.map((point) => Date.parse(`${point.date}T00:00:00Z`));
    const t0 = times[0];
    const t1 = times[times.length - 1];
    const x = (i) => pad.left + (t1 === t0 ? plotW / 2 : ((times[i] - t0) / (t1 - t0)) * plotW);
    const y = (value) => pad.top + (1 - (value - yMin) / (yMax - yMin)) * plotH;
    const zero = y(0);

    let line = '';
    points.forEach((point, i) => {
        line += i === 0 ? `M${x(0)},${y(point.value)}` : `H${x(i)}V${y(point.value)}`;
    });
    const area = points.length > 1 ? `${line}V${zero}H${x(0)}Z` : '';

    // Reference labels sit above their line; a second one too close goes below.
    const refMarks = refs.map((mark) => ({ ...mark, y: y(mark.value) })).sort((a, b) => a.y - b.y);
    refMarks.forEach((mark, i) => {
        mark.labelY = i > 0 && mark.y - refMarks[i - 1].y < 16 ? mark.y + 13 : mark.y - 5;
    });

    function nearest(clientX, rect) {
        const px = clientX - rect.left;
        let best = 0;
        points.forEach((_, i) => {
            if (Math.abs(x(i) - px) < Math.abs(x(best) - px)) best = i;
        });
        return best;
    }

    function onKeyDown(event) {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        event.preventDefault();
        setActive((current) => {
            const from = current ?? points.length - 1;
            return event.key === 'ArrowLeft' ? Math.max(0, from - 1) : Math.min(points.length - 1, from + 1);
        });
    }

    const last = points[points.length - 1];
    // The end figure sits above the line's end, or below it when a reference label is in the way.
    const endAbove = Math.max(pad.top + 4, y(last.value) - 10);
    const endY = refMarks.some((mark) => Math.abs(mark.labelY - endAbove) < 14) ? y(last.value) + 18 : endAbove;
    const summary = `${name}: ${formatMoney(points[0].value)} on ${formatDay(points[0].date)}, ${formatMoney(last.value)} on ${formatDay(last.date)}. Use the arrow keys to read each day.`;
    const shown = active === null ? null : points[active];

    return (
        <div ref={ref} className="relative" style={{ height }}>
            {width > 0 && (
                <svg
                    width={width}
                    height={height}
                    role="img"
                    aria-label={summary}
                    tabIndex={0}
                    className="block touch-pan-y select-none rounded-lg outline-offset-2"
                    onPointerMove={(event) => setActive(nearest(event.clientX, event.currentTarget.getBoundingClientRect()))}
                    onPointerLeave={() => setActive(null)}
                    onFocus={() => setActive(points.length - 1)}
                    onBlur={() => setActive(null)}
                    onKeyDown={onKeyDown}
                >
                    {ticks.map((tick) => (
                        <g key={tick}>
                            <line x1={pad.left} x2={width - pad.right} y1={y(tick)} y2={y(tick)} stroke={tick === 0 ? INK.axis : INK.grid} strokeWidth={1} shapeRendering="crispEdges" />
                            <text x={pad.left - 8} y={y(tick)} dy="0.32em" textAnchor="end" {...AXIS_FONT}>
                                {compactMoney(tick)}
                            </text>
                        </g>
                    ))}
                    <text x={x(0)} y={height - 6} textAnchor={points.length > 1 ? 'start' : 'middle'} {...AXIS_FONT}>
                        {shortDay(points[0].date)}
                    </text>
                    {points.length > 1 && (
                        <text x={x(points.length - 1)} y={height - 6} textAnchor="end" {...AXIS_FONT}>
                            {shortDay(last.date)}
                        </text>
                    )}

                    {area && <path d={area} fill={color} fillOpacity={0.1} />}
                    {points.length > 1 && <path d={line} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />}

                    {refMarks.map((mark) => (
                        <g key={mark.label}>
                            <line x1={pad.left} x2={width - pad.right} y1={mark.y} y2={mark.y} stroke={INK.text} strokeWidth={1.5} strokeDasharray="6 4" />
                            <text x={width - pad.right} y={mark.labelY} textAnchor="end" {...AXIS_FONT}>
                                {mark.label} {formatMoney(mark.value, { round: true })}
                            </text>
                        </g>
                    ))}

                    {points.length === 1 && <circle cx={x(0)} cy={y(points[0].value)} r={4} fill={color} stroke={INK.surface} strokeWidth={2} />}
                    {endLabel && !shown && points.length > 1 && (
                        <>
                            <circle cx={x(points.length - 1)} cy={y(last.value)} r={4} fill={color} stroke={INK.surface} strokeWidth={2} />
                            <text x={x(points.length - 1) - 8} y={endY} textAnchor="end" fontSize={12} fontWeight={600} fill="#ededf2">
                                {formatMoney(last.value, { round: true })}
                            </text>
                        </>
                    )}
                    {shown && (
                        <>
                            <line x1={x(active)} x2={x(active)} y1={pad.top} y2={pad.top + plotH} stroke={INK.axis} strokeWidth={1} shapeRendering="crispEdges" />
                            <circle cx={x(active)} cy={y(shown.value)} r={4} fill={color} stroke={INK.surface} strokeWidth={2} />
                        </>
                    )}
                </svg>
            )}
            {shown && (
                <Tooltip
                    x={x(active)}
                    width={width}
                    title={formatDay(shown.date)}
                    rows={[
                        { label: name, value: formatMoney(shown.value), color },
                        { label: 'that day', value: `${shown.change >= 0 ? '+' : '−'}${formatMoney(Math.abs(shown.change))}` },
                    ]}
                />
            )}
        </div>
    );
}

// ---------------------------------------------------------------- columns

/**
 * Columns per period. "stacked" piles every series up from the baseline;
 * "diverging" puts series with sign 1 above the line and sign -1 below it.
 * `total(band)` gives the extra tooltip row (a total or a net).
 */
export function ColumnChart({ bands, series, mode = 'stacked', total, height = 220 }) {
    const [ref, width] = useWidth();
    const [active, setActive] = useState(null);

    const pad = { top: 12, right: 8, bottom: 26, left: 54 };
    const value = (band, item) => band.values[item.key] ?? 0;
    let high = 0;
    let low = 0;
    for (const band of bands) {
        if (mode === 'stacked') {
            high = Math.max(high, series.reduce((sum, item) => sum + value(band, item), 0));
        } else {
            for (const item of series) {
                if (item.sign < 0) low = Math.min(low, -value(band, item));
                else high = Math.max(high, value(band, item));
            }
        }
    }
    const ticks = niceTicks(low, high);
    const yMin = ticks[0];
    const yMax = ticks[ticks.length - 1];
    const plotW = Math.max(1, width - pad.left - pad.right);
    const plotH = height - pad.top - pad.bottom;
    const y = (v) => pad.top + (1 - (v - yMin) / (yMax - yMin)) * plotH;
    const zero = y(0);
    const bandW = plotW / Math.max(1, bands.length);
    const colW = Math.min(24, Math.max(4, bandW * 0.6));
    const everyOther = bandW < 34;

    function columns(band, i) {
        const left = pad.left + bandW * i + (bandW - colW) / 2;
        const shapes = [];
        if (mode === 'stacked') {
            const parts = series.filter((item) => value(band, item) > 0);
            let acc = 0;
            parts.forEach((item, index) => {
                const top = y(acc + value(band, item));
                const bottom = y(acc) - (index > 0 ? GAP : 0);
                acc += value(band, item);
                const h = bottom - top;
                if (h > 0.5) shapes.push(<path key={item.key} d={barPath(left, top, colW, h, index === parts.length - 1)} fill={item.color} />);
            });
        } else {
            for (const item of series) {
                const v = value(band, item);
                if (!v) continue;
                if (item.sign < 0) {
                    const h = y(-v) - zero - 1;
                    if (h > 0.5) shapes.push(<path key={item.key} d={barPath(left, zero + 1, colW, h, false)} fill={item.color} />);
                } else {
                    const h = zero - y(v) - 1;
                    if (h > 0.5) shapes.push(<path key={item.key} d={barPath(left, y(v), colW, h, true)} fill={item.color} />);
                }
            }
        }
        return shapes;
    }

    function describe(band) {
        const parts = series.filter((item) => mode !== 'stacked' || value(band, item) > 0).map((item) => `${item.label} ${formatMoney(value(band, item))}`);
        const extra = total?.(band);
        return `${band.title}: ${parts.join(', ')}${extra ? `, ${extra.label} ${extra.value}` : ''}`;
    }

    const shown = active === null ? null : bands[active];
    const tooltipRows = shown
        ? [
              ...series.filter((item) => mode !== 'stacked' || value(shown, item) > 0).map((item) => ({ label: item.label, value: formatMoney(value(shown, item)), color: item.color })),
              ...(total ? [total(shown)] : []),
          ]
        : [];

    return (
        <div ref={ref} className="relative" style={{ height }}>
            {width > 0 && (
                <svg width={width} height={height} className="block select-none" onPointerLeave={() => setActive(null)}>
                    {ticks.map((tick) => (
                        <g key={tick}>
                            <line x1={pad.left} x2={width - pad.right} y1={y(tick)} y2={y(tick)} stroke={tick === 0 ? INK.axis : INK.grid} strokeWidth={1} shapeRendering="crispEdges" />
                            <text x={pad.left - 8} y={y(tick)} dy="0.32em" textAnchor="end" {...AXIS_FONT}>
                                {compactMoney(Math.abs(tick))}
                            </text>
                        </g>
                    ))}
                    {bands.map((band, i) => (
                        <g key={band.key}>
                            {active === i && <rect x={pad.left + bandW * i} y={pad.top} width={bandW} height={plotH} fill={INK.hover} rx={6} />}
                            {columns(band, i)}
                            {(!everyOther || i % 2 === 0 || i === bands.length - 1) && (
                                <text x={pad.left + bandW * (i + 0.5)} y={height - 6} textAnchor="middle" {...AXIS_FONT}>
                                    {band.label}
                                </text>
                            )}
                            <rect
                                x={pad.left + bandW * i}
                                y={pad.top}
                                width={bandW}
                                height={plotH}
                                fill="transparent"
                                tabIndex={0}
                                role="img"
                                aria-label={describe(band)}
                                className="outline-none focus-visible:stroke-signal-soft"
                                strokeWidth={1.5}
                                onPointerEnter={() => setActive(i)}
                                onPointerMove={() => setActive(i)}
                                onFocus={() => setActive(i)}
                                onBlur={() => setActive(null)}
                            />
                        </g>
                    ))}
                </svg>
            )}
            {shown && <Tooltip x={pad.left + bandW * (active + 0.5)} width={width} title={shown.title} rows={tooltipRows} />}
        </div>
    );
}

// ---------------------------------------------------------------- target bars

/**
 * One row per line: a bar for what was spent and a dashed tick for the
 * target, on one shared scale, with both figures printed.
 */
export function TargetBars({ rows, color }) {
    const max = Math.max(1, ...rows.flatMap((row) => [row.actual, row.target]));
    return (
        <ul className="space-y-4">
            {rows.map((row) => {
                const over = row.target > 0 && row.actual > row.target;
                return (
                    <li key={row.key}>
                        <div className="flex items-baseline justify-between gap-3 text-sm">
                            <span className="min-w-0 truncate text-ink">{row.label}</span>
                            <span className="shrink-0 font-mono text-xs tabular-nums text-mute">
                                <span className="text-ink">{formatMoney(row.actual, { round: true })}</span>
                                {row.target > 0 && ` of ${formatMoney(row.target, { round: true })}`}
                            </span>
                        </div>
                        <div className="relative mt-2 h-2">
                            <div className="absolute inset-0 rounded-full bg-white/6" />
                            {row.actual > 0 && <div className="absolute inset-y-0 left-0 rounded-r-sm" style={{ width: `${(row.actual / max) * 100}%`, background: color }} />}
                            {row.target > 0 && (
                                <div aria-hidden className="absolute -inset-y-1 border-l-[1.5px] border-dashed" style={{ left: `calc(${(row.target / max) * 100}% - 0.75px)`, borderColor: INK.text }} />
                            )}
                        </div>
                        {over && <p className="mt-1 text-xs text-mute">{formatMoney(row.actual - row.target, { round: true })} over the estimate</p>}
                    </li>
                );
            })}
        </ul>
    );
}
