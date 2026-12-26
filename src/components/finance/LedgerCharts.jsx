'use client';

import { useMemo } from 'react';
import { formatDay, formatMoney } from '@/lib/finance/shared';
import { FLOW_COLORS, SERIES_COLORS, balancePoints, monthlyByCategory, monthlyFlow } from './chartData';
import { ChartCard, ColumnChart, LineChart } from './charts';

const signed = (paise) => `${paise < 0 ? '−' : '+'}${formatMoney(Math.abs(paise))}`;

/** The ledger as charts: balance over time, cash flow by month, and spending by category. */
export function LedgerCharts({ ordered, entries, budgets }) {
    const points = useMemo(() => balancePoints(ordered), [ordered]);
    const flow = useMemo(() => monthlyFlow(entries), [entries]);
    const byCategory = useMemo(() => monthlyByCategory(entries, budgets), [entries, budgets]);
    const noEntries = entries.length === 0 ? 'The chart starts with the first entry.' : null;
    const noSpending = byCategory.series.length === 0 ? 'The chart starts with the first expense.' : null;

    return (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-2 xl:grid-cols-3">
            <ChartCard
                eyebrow="Balance"
                title="Balance over time"
                empty={noEntries}
                table={{
                    columns: ['Date', 'Change', 'Balance'],
                    rows: points.map((point) => ({ key: point.date, cells: [formatDay(point.date), signed(point.change), formatMoney(point.value)] })),
                }}
            >
                {points.length > 0 && <LineChart points={points} color={SERIES_COLORS[0]} name="Balance" endLabel />}
            </ChartCard>

            <ChartCard
                eyebrow="Cash flow by month"
                title="Money in and out"
                empty={noEntries}
                legend={[
                    { label: 'Money in', color: FLOW_COLORS.in },
                    { label: 'Money out', color: FLOW_COLORS.out },
                ]}
                table={{
                    columns: ['Month', 'Money in', 'Money out', 'Net'],
                    rows: flow.map((band) => ({ key: band.key, cells: [band.title, formatMoney(band.values.in), formatMoney(band.values.out), signed(band.values.in - band.values.out)] })),
                }}
            >
                <ColumnChart
                    mode="diverging"
                    bands={flow}
                    series={[
                        { key: 'in', label: 'Money in', color: FLOW_COLORS.in, sign: 1 },
                        { key: 'out', label: 'Money out', color: FLOW_COLORS.out, sign: -1 },
                    ]}
                    total={(band) => ({ label: 'net', value: signed(band.values.in - band.values.out) })}
                />
            </ChartCard>

            <ChartCard
                className="lg:col-span-2 xl:col-span-1"
                eyebrow="Spending by month"
                title="By category"
                empty={noEntries ?? noSpending}
                legend={byCategory.series.map((item) => ({ label: item.label, color: item.color }))}
                table={{
                    columns: ['Month', ...byCategory.series.map((item) => item.label), 'Total'],
                    rows: byCategory.bands.map((band) => {
                        const values = byCategory.series.map((item) => band.values[item.key] ?? 0);
                        return { key: band.key, cells: [band.title, ...values.map((value) => formatMoney(value)), formatMoney(values.reduce((sum, value) => sum + value, 0))] };
                    }),
                }}
            >
                <ColumnChart
                    mode="stacked"
                    bands={byCategory.bands}
                    series={byCategory.series}
                    total={(band) => ({ label: 'total', value: formatMoney(Object.values(band.values).reduce((sum, value) => sum + value, 0)) })}
                />
            </ChartCard>
        </div>
    );
}
