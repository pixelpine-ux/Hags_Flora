import React from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import { Quote } from "../types";

interface DashboardPipelineChartProps {
  quotes: Quote[];
  onNavigate: (tab: string) => void;
  onAddProductClick?: () => void;
}

const DashboardPipelineChart = ({ quotes, onNavigate, onAddProductClick }: DashboardPipelineChartProps) => {
  const statusValues = quotes.reduce((acc, q) => {
    acc[q.status] = (acc[q.status] || 0) + q.total;
    return acc;
  }, {} as Record<string, number>);

  const chartData = [
    { name: "Draft", value: statusValues["Draft"] || 0, color: "#A5A58D" },
    { name: "Sent", value: statusValues["Sent"] || 0, color: "#8B8B7A" },
    { name: "Accepted", value: statusValues["Accepted"] || 0, color: "#6B705C" },
    { name: "Declined", value: statusValues["Declined"] || 0, color: "#D4D3C9" },
  ];

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "ETB",
      minimumFractionDigits: 0,
    }).format(val);
  };

  return (
    <div className="lg:col-span-2 bg-white p-6 rounded-[32px] border border-natural-border shadow-sm flex flex-col justify-between">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="font-serif text-lg text-natural-dark">Quotation Pipeline Analysis</h3>
          <p className="text-xs text-natural-muted">Total offer values grouped by state</p>
        </div>
        <span className="text-[10px] font-bold bg-natural-light px-3 py-1 rounded-full text-natural-accent">SALES PIPELINE</span>
      </div>

      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 10, right: 10, left: 10, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F0EFEA" />
            <XAxis dataKey="name" stroke="#A5A58D" fontSize={11} tickLine={false} />
            <YAxis
              stroke="#A5A58D"
              fontSize={11}
              tickLine={false}
              tickFormatter={(val) => (val >= 1000 ? `${(val / 1000).toFixed(0)}k` : val)}
            />
            <Tooltip
              formatter={(val: number) => [formatCurrency(val), "Total Offer"]}
              contentStyle={{ background: "#2C3327", border: "none", borderRadius: "12px", color: "#fff" }}
            />
            <Bar dataKey="value" radius={[8, 8, 0, 0]} maxBarSize={50}>
              {chartData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default DashboardPipelineChart;
