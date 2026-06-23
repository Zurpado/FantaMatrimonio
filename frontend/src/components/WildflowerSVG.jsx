import React from "react";

// Small wildflower SVG decorations
export const Wildflower = ({ className = "", color = "#C86A4C", size = 48 }) => (
  <svg
    viewBox="0 0 64 64"
    width={size}
    height={size}
    className={className}
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <path d="M32 56 C 32 42 28 36 22 30" stroke="#5A7247" strokeWidth="1.2" strokeLinecap="round" />
    <path d="M22 30 C 20 28 18 26 18 22" stroke="#5A7247" strokeWidth="1" strokeLinecap="round" />
    <path d="M22 30 C 22 26 24 22 28 20" stroke="#5A7247" strokeWidth="1" strokeLinecap="round" />
    <ellipse cx="17" cy="20" rx="3" ry="6" fill="#5A7247" opacity="0.6" transform="rotate(-30 17 20)" />
    <ellipse cx="29" cy="18" rx="3" ry="6" fill="#5A7247" opacity="0.6" transform="rotate(30 29 18)" />
    {/* flower head: 5 petals */}
    {[0, 72, 144, 216, 288].map((deg) => (
      <ellipse key={deg} cx="32" cy="14" rx="3" ry="6" fill={color} opacity="0.85" transform={`rotate(${deg} 32 18)`} />
    ))}
    <circle cx="32" cy="18" r="2" fill="#E9C46A" />
  </svg>
);

export const Sprig = ({ className = "", color = "#5A7247", size = 64 }) => (
  <svg viewBox="0 0 64 100" width={size} height={size * (100 / 64)} className={className} fill="none" aria-hidden="true">
    <path d="M32 96 L 32 8" stroke={color} strokeWidth="1.2" strokeLinecap="round" />
    {[20, 35, 50, 65, 80].map((y, i) => (
      <g key={y}>
        <ellipse cx="22" cy={y} rx="3" ry="7" fill={color} opacity="0.7" transform={`rotate(-35 22 ${y})`} />
        <ellipse cx="42" cy={y + 6} rx="3" ry="7" fill={color} opacity="0.7" transform={`rotate(35 42 ${y + 6})`} />
      </g>
    ))}
    {/* tiny flower at top */}
    {[0, 90, 180, 270].map((d) => (
      <circle key={d} cx={32 + Math.cos((d * Math.PI) / 180) * 4} cy={8 + Math.sin((d * Math.PI) / 180) * 4} r="2.4" fill="#C86A4C" opacity="0.85" />
    ))}
    <circle cx="32" cy="8" r="1.8" fill="#E9C46A" />
  </svg>
);
