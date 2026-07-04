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
      {/* High-Fidelity Geometric 'H' Monogram matching the attached image */}
      <svg 
        viewBox="0 0 120 120" 
        fill="none" 
        xmlns="http://www.w3.org/2000/svg" 
        className={`${symbolSize} shrink-0`}
      >
        <defs>
          {/* Exact vibrant violet and purple color scheme from user's attached logo */}
          <linearGradient id="violetPrimary" x1="30" y1="20" x2="60" y2="100" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#8B5CF6" />
            <stop offset="100%" stopColor="#6D28D9" />
          </linearGradient>
          <linearGradient id="violetLight" x1="40" y1="20" x2="80" y2="80" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#A78BFA" />
            <stop offset="100%" stopColor="#7C3AED" />
          </linearGradient>
          <linearGradient id="indigoDeep" x1="60" y1="30" x2="100" y2="110" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#6366F1" />
            <stop offset="100%" stopColor="#3730A3" />
          </linearGradient>
          <linearGradient id="purpleRoyal" x1="20" y1="20" x2="100" y2="100" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#7C3AED" />
            <stop offset="100%" stopColor="#4C1D95" />
          </linearGradient>
          
          <filter id="logoShadow" x="-10%" y="-10%" width="120%" height="120%">
            <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#4C1D95" floodOpacity="0.18" />
          </filter>
        </defs>
 
        <g filter="url(#logoShadow)">
          {/* Left Vertical Outer Ribbon Pillar */}
          <path 
            d="M38 85 L38 38 L54 30 L54 77 Z" 
            fill="url(#violetPrimary)" 
          />
          
          {/* Top-Left Diagonal Fold (angles down-right towards center) */}
          <path 
            d="M54 30 L70 38 L70 54 L54 46 Z" 
            fill="url(#violetLight)" 
          />
 
          {/* Middle Connecting Crossbar Facet */}
          <path 
            d="M54 46 L70 54 L70 70 L54 62 Z" 
            fill="url(#indigoDeep)" 
          />
 
          {/* Right Vertical Outer Ribbon Pillar */}
          <path 
            d="M82 35 L82 82 L66 90 L66 43 Z" 
            fill="url(#purpleRoyal)" 
          />
          
          {/* Bottom-Right Diagonal Fold (angles up-left towards center) */}
          <path 
            d="M66 90 L50 82 L50 66 L66 74 Z" 
            fill="url(#violetLight)" 
          />
        </g>
      </svg>
 
      {showText && (
        <div className="flex flex-col text-left">
          <span className={`font-sans font-black tracking-tight leading-none text-sm md:text-base uppercase ${
            darkBg ? "text-natural-sand" : "text-natural-dark"
          }`}>
            Hags Flora Trading
          </span>
          <span className={`text-[8px] md:text-[9px] uppercase tracking-[0.18em] font-extrabold leading-none mt-1 ${
            darkBg ? "text-natural-accent" : "text-natural-accent"
          }`}>
            Hotel Amenities & Supplies
          </span>
        </div>
      )}
    </div>
  );
}
