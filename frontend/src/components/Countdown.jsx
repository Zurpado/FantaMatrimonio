import React, { useEffect, useState } from "react";

const WEDDING_DATE = new Date("2026-09-06T16:00:00+02:00");

const calc = () => {
  const now = new Date();
  const diff = WEDDING_DATE.getTime() - now.getTime();
  if (diff <= 0) return { d: 0, h: 0, m: 0, s: 0, past: true };
  const d = Math.floor(diff / (1000 * 60 * 60 * 24));
  const h = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const m = Math.floor((diff / (1000 * 60)) % 60);
  const s = Math.floor((diff / 1000) % 60);
  return { d, h, m, s, past: false };
};

export default function Countdown() {
  const [t, setT] = useState(calc());
  useEffect(() => {
    const id = setInterval(() => setT(calc()), 1000);
    return () => clearInterval(id);
  }, []);

  const cell = (val, label, key) => (
    <div className="flex flex-col items-center" data-testid={`countdown-${key}`}>
      <div className="font-heading text-5xl sm:text-6xl md:text-7xl text-[#1A2A22] leading-none tabular-nums">
        {String(val).padStart(2, "0")}
      </div>
      <div className="text-[10px] sm:text-xs uppercase tracking-[0.3em] text-[#5A7247] mt-2">{label}</div>
    </div>
  );

  if (t.past) {
    return (
      <div className="text-center py-6">
        <div className="font-heading text-3xl italic text-[#C86A4C]" data-testid="countdown-finished">
          Il grande giorno è arrivato! 🌿
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-end justify-center gap-6 md:gap-12 py-6" data-testid="countdown-container">
      {cell(t.d, "giorni", "days")}
      <div className="font-heading text-4xl text-[#C86A4C]/40 pb-7">·</div>
      {cell(t.h, "ore", "hours")}
      <div className="font-heading text-4xl text-[#C86A4C]/40 pb-7">·</div>
      {cell(t.m, "minuti", "minutes")}
      <div className="font-heading text-4xl text-[#C86A4C]/40 pb-7">·</div>
      {cell(t.s, "secondi", "seconds")}
    </div>
  );
}
