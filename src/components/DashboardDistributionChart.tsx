import React from "react";
import {
  PieChart,
  Pie,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import { Product } from "../types";

interface DashboardDistributionChartProps {
  products: Product[];
}

const DashboardDistributionChart = ({ products }: DashboardDistributionChartProps) => {
  const categoryData = Object.entries(
    products.reduce((acc, p) => {
      acc[p.category] = (acc[p.category] || 0) + p.quantity;
      return acc;
    }, {} as Record<string, number>)
  ).map(([name, value]) => ({ name, value }));

  const COLORS = ["#2C3327", "#C6A15B", "#C06C5F", "#7FA074", "#587E8D", "#7C6885"];

  return (
    <div className="bg-white p-6 rounded-[32px] border border-natural-border shadow-sm flex flex-col justify-between">
      <div className="mb-4">
        <h3 className="font-serif text-lg text-natural-dark">Inventory Distribution</h3>
        <p className="text-xs text-natural-muted">Current stock units by category</p>
      </div>

      <div className="h-44 w-full flex items-center justify-center">
        {categoryData.length > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={categoryData} cx="50%" cy="50%" innerRadius={50} outerRadius={70} paddingAngle={3} dataKey="value">
                {categoryData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip formatter={(val) => [`${val} units`, "StockVolume"]} />
            </PieChart>
          </ResponsiveContainer>
        ) : (
          <p className="text-xs text-natural-muted">No stock data available</p>
        )}
      </div>

      <div className="space-y-1.5 mt-2 max-h-32 overflow-y-auto pr-1">
        {categoryData.map((item, idx) => (
          <div key={item.name} className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[idx % COLORS.length] }}></span>
              <span className="text-natural-dark truncate max-w-[130px] font-medium">{item.name}</span>
            </div>
            <span className="font-mono font-bold text-natural-accent">{item.value} units</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default DashboardDistributionChart;
