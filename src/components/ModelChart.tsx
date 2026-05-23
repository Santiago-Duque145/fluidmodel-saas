import {
  ComposedChart, Scatter, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import type { DataPoint, ModelResult } from '../types';

interface Props {
  rawData: DataPoint[];
  results: ModelResult[];
}

export function ModelChart({ rawData, results }: Props) {
  return (
    <div className="chart-container" id="chart-export">
      <h3 className="chart-title">Visualización de Modelos</h3>
      <ResponsiveContainer width="100%" height={380}>
        <ComposedChart margin={{ top: 10, right: 30, left: 0, bottom: 10 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f8" />
          <XAxis dataKey="x" type="number" domain={['auto', 'auto']} tickFormatter={(v) => v.toFixed(1)} />
          <YAxis type="number" domain={['auto', 'auto']} tickFormatter={(v) => v.toFixed(1)} />
          <Tooltip
            formatter={(value: number) => value.toFixed(4)}
            contentStyle={{ background: '#fff', border: '1px solid #e4e4f0', borderRadius: 8, fontSize: 12 }}
          />
          <Legend />
          <Scatter name="Datos originales" data={rawData} fill="#64748b" opacity={0.6} />
          {results.map((r) => (
            <Line
              key={r.technique}
              type="monotone"
              data={r.predictions}
              dataKey="y"
              name={r.label}
              stroke={r.color}
              strokeWidth={2}
              dot={false}
              legendType="line"
            />
          ))}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
