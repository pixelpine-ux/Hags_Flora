import React from "react";

interface LogoProps {
  className?: string;
  showText?: boolean;
  size?: "sm" | "md" | "lg";
  darkBg?: boolean;
}

export default function Logo({ className = "", showText = true, size = "md", darkBg = false }: LogoProps) {
  // Dimensions based on size preset
  const symbolSize = size === "sm" ? "h-6 w-6" : size === "lg" ? "h-24 w-24" : "h-10 w-10";
  
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      {/* High-Fidelity SVG Monogram replicating the attached image logo */}
      <svg 
        viewBox="0 0 100 100" 
        fill="none" 
        xmlns="http://www.w3.org/2000/svg" 
        className={`${symbolSize} shrink-0`}
      >
        {/* Left vertical pillar with 3D shadow facets */}
        <path 
          d="M20 25 L38 15 L38 75 L20 85 Z" 
          fill="#8B5CF6" 
        />
        <path 
          d="M38 15 L48 20 L48 65 L38 75 Z" 
          fill="#6D28D9" 
          opacity="0.8"
        />

        {/* Right vertical pillar with 3D shadow facets */}
        <path 
          d="M80 25 L62 15 L62 75 L80 85 Z" 
          fill="#8B5CF6" 
        />
        <path 
          d="M62 15 L52 20 L52 65 L62 75 Z" 
          fill="#6D28D9" 
          opacity="0.95"
        />

        {/* Interlocking dynamic diagonal middle bar making the H monogram */}
        <path 
          d="M38 45 L62 65 L62 50 L38 30 Z" 
          fill="#7C3AED" 
        />
        <path 
          d="M38 45 L52 56.6 L52 41.6 L38 30 Z" 
          fill="#C084FC" 
          opacity="0.9"
        />
      </svg>

      {showText && (
        <div className="flex flex-col text-left">
          <span className={`font-sans font-black tracking-tight leading-none text-sm md:text-base uppercase ${
            darkBg ? "text-natural-sand" : "text-natural-dark"
          }`}>
            Hags Flora Trading
          </span>
          <span className={`text-[8px] md:text-[9px] uppercase tracking-[0.18em] font-extrabold leading-none mt-1 ${
            darkBg ? "text-natural-accent" : "text-indigo-600"
          }`}>
            Hotel Amenities & Supplies
          </span>
        </div>
      )}
    </div>
  );
}
