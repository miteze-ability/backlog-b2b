'use client';

import React, { useMemo } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, LineChart, Line, ComposedChart, Legend
} from 'recharts';

interface ParetoChartProps {
  data: Record<string, number>;
  title: string;
  color?: string;
  maxItems?: number;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div style={{
        background: '#1a2235',
        border: '1px solid rgba(255,255,255,0.1)',
        borderRadius: 10,
        padding: '10px 14px',
        fontSize: 13,
      }}>
        <p style={{ color: '#f1f5f9', fontWeight: 600, marginBottom: 6, maxWidth: 200, wordBreak: 'break-word', whiteSpace: 'normal' }}>{label}</p>
        {payload.map((p: { color: string; name: string; value: number }, i: number) => (
          <p key={i} style={{ color: p.color }}>
            {p.name}: <strong>{typeof p.value === 'number' && p.name.includes('%') ? `${p.value.toFixed(1)}%` : p.value}</strong>
          </p>
        ))}
      </div>
    );
  }
  return null;
};

export default function ParetoChart({ data, title, color = '#3b82f6', maxItems = 15 }: ParetoChartProps) {
  const chartData = useMemo(() => {
    const sorted = Object.entries(data)
      .sort((a, b) => b[1] - a[1])
      .slice(0, maxItems);

    const total = sorted.reduce((s, [, v]) => s + v, 0);
    let cumulative = 0;

    return sorted.map(([name, value]) => {
      cumulative += value;
      return {
        name: name.length > 20 ? name.slice(0, 20) + '…' : name,
        fullName: name,
        value,
        pct: parseFloat(((cumulative / total) * 100).toFixed(1)),
      };
    });
  }, [data, maxItems]);

  if (chartData.length === 0) {
    return (
      <div className="card" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 40 }}>
        Sem dados para exibir
      </div>
    );
  }

  return (
    <div className="card">
      <h3 style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 20 }}>
        {title}
      </h3>
      <ResponsiveContainer width="100%" height={320}>
        <ComposedChart data={chartData} margin={{ top: 5, right: 30, left: 0, bottom: 80 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
          <XAxis
            dataKey="name"
            tick={{ fill: '#64748b', fontSize: 11 }}
            angle={-40}
            textAnchor="end"
            interval={0}
          />
          <YAxis yAxisId="left" tick={{ fill: '#64748b', fontSize: 11 }} />
          <YAxis yAxisId="right" orientation="right" tickFormatter={(v) => `${v}%`} tick={{ fill: '#94a3b8', fontSize: 11 }} domain={[0, 100]} />
          <Tooltip content={<CustomTooltip />} />
          <Legend wrapperStyle={{ color: '#94a3b8', fontSize: 12, paddingTop: 10 }} />
          <Bar yAxisId="left" dataKey="value" name="Qtd" fill={color} radius={[4, 4, 0, 0]} opacity={0.85} />
          <Line yAxisId="right" type="monotone" dataKey="pct" name="% Acum" stroke="#f59e0b" strokeWidth={2} dot={{ fill: '#f59e0b', r: 3 }} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
