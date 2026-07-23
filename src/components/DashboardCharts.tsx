import React, { lazy, Suspense } from "react";
import { Product, Quote } from "../types";

const DashboardPipelineChart = lazy(() => import("./DashboardPipelineChart"));
const DashboardDistributionChart = lazy(() => import("./DashboardDistributionChart"));

interface DashboardChartsProps {
  products: Product[];
  quotes: Quote[];
  onNavigate: (tab: string) => void;
  onAddProductClick?: () => void;
}

const DashboardCharts = ({ products, quotes, onNavigate, onAddProductClick }: DashboardChartsProps) => {
  return (
    <div id="bento-layout-grid" className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      <Suspense fallback={<div className="p-8 text-sm text-slate-500">Loading pipeline chart...</div>}>
        <DashboardPipelineChart quotes={quotes} onNavigate={onNavigate} onAddProductClick={onAddProductClick} />
      </Suspense>

      <Suspense fallback={<div className="p-8 text-sm text-slate-500">Loading distribution chart...</div>}>
        <DashboardDistributionChart products={products} />
      </Suspense>
    </div>
  );
};

export default DashboardCharts;
