import { forwardRef } from 'react';
import { BarElement, CategoryScale, Chart as ChartJS, Legend, LinearScale, Title, Tooltip, type Chart, type ChartData, type ChartOptions, type Plugin } from 'chart.js';
import { Bar } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

/** Value labels on top of bars (the original used chartjs-plugin-datalabels with toFixed(2)). */
const valueLabels: Plugin<'bar'> = {
  id: 'oppValueLabels',
  afterDatasetsDraw(chart) {
    const { ctx } = chart;
    ctx.save();
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillStyle = '#1e293b';
    ctx.textAlign = 'center';
    chart.data.datasets.forEach((ds, di) => {
      const meta = chart.getDatasetMeta(di);
      if (meta.hidden) return;
      meta.data.forEach((bar, i) => {
        const v = ds.data[i];
        if (typeof v !== 'number' || Number.isNaN(v)) return;
        ctx.fillText(v.toFixed(2), bar.x, bar.y - 4);
      });
    });
    ctx.restore();
  },
};

// Colour-blind-safe pair (Okabe–Ito orange / blue) with distinct patterns via border style.
export const PRE_COLORS = { backgroundColor: 'rgba(230, 159, 0, 0.35)', borderColor: 'rgb(180, 120, 0)', borderWidth: 2 };
export const POST_COLORS = { backgroundColor: 'rgba(0, 114, 178, 0.35)', borderColor: 'rgb(0, 90, 140)', borderWidth: 2 };

export interface PrePostChartProps {
  labels: string[];
  pre: number[];
  post: number[];
  title: string;
  max: number;
  preLabel?: string;
  postLabel?: string;
  ariaLabel: string;
}

export const PrePostChart = forwardRef<Chart<'bar'>, PrePostChartProps>(function PrePostChart(
  { labels, pre, post, title, max, preLabel = 'Pre', postLabel = 'Post', ariaLabel }, ref,
) {
  const data: ChartData<'bar'> = {
    labels,
    datasets: [
      { label: preLabel, data: pre, ...PRE_COLORS },
      { label: postLabel, data: post, ...POST_COLORS },
    ],
  };
  const options: ChartOptions<'bar'> = {
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    layout: { padding: { top: 18 } },
    plugins: { title: { display: true, text: title }, legend: { position: 'bottom' }, tooltip: { callbacks: { label: (c) => `${c.dataset.label}: ${Number(c.raw).toFixed(2)}` } } },
    scales: { y: { beginAtZero: true, suggestedMin: 0, suggestedMax: max } },
  };
  return (
    <div className="relative h-72 w-full">
      <Bar ref={ref as never} data={data} options={options} plugins={[valueLabels]} role="img" aria-label={ariaLabel} />
    </div>
  );
});

/** Accessible data table that mirrors a chart (screen readers, copy-paste). */
export function PrePostTable({ labels, pre, post, caption }: { labels: string[]; pre: number[]; post: number[]; caption: string }) {
  return (
    <table className="mt-3 w-full text-sm">
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr className="border-b border-slate-200 text-slate-600"><th scope="col" className="py-1 text-start font-medium" /><th scope="col" className="py-1 text-end font-medium">Pre</th><th scope="col" className="py-1 text-end font-medium">Post</th><th scope="col" className="py-1 text-end font-medium">Δ</th></tr>
      </thead>
      <tbody>
        {labels.map((l, i) => (
          <tr key={l} className="border-b border-slate-100">
            <th scope="row" className="py-1 text-start font-normal">{l}</th>
            <td className="py-1 text-end tabular-nums">{(pre[i] ?? 0).toFixed(2)}</td>
            <td className="py-1 text-end tabular-nums">{(post[i] ?? 0).toFixed(2)}</td>
            <td className="py-1 text-end tabular-nums">{((post[i] ?? 0) - (pre[i] ?? 0)).toFixed(2)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
