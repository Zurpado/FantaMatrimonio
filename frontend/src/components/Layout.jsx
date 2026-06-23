import React from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { getCurrentUser, setCurrentUser } from "@/lib/api";
import { Wildflower } from "@/components/WildflowerSVG";

const Marquee = () => {
  const words = ["Francesco & Marika", "6 Settembre 2026", "FantaMatrimonio", "Bonus & Malus", "Che vinca il miglior pronostico"];
  const items = Array.from({ length: 2 }).flatMap(() => words);
  return (
    <div className="overflow-hidden border-y border-[#1A2A22]/10 bg-[#F1EBE1] py-3" data-testid="marquee-strip">
      <div className="fm-marquee-track flex whitespace-nowrap gap-12">
        {items.map((w, i) => (
          <span key={i} className="font-heading italic text-xl text-[#1A2A22]/80 flex items-center gap-12">
            {w}
            <Wildflower size={20} />
          </span>
        ))}
      </div>
    </div>
  );
};

export default function Layout({ children }) {
  const user = getCurrentUser();
  const navigate = useNavigate();
  const logout = () => {
    setCurrentUser(null);
    navigate("/");
  };

  return (
    <div className="min-h-screen fm-floral-bg flex flex-col">
      <header className="backdrop-blur-xl bg-white/70 border-b border-[#1A2A22]/10 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-6 md:px-10 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3 group" data-testid="nav-logo-link">
            <Wildflower size={36} />
            <div className="leading-tight">
              <div className="font-heading text-2xl tracking-tight text-[#1A2A22]">FantaMatrimonio</div>
              <div className="text-[10px] uppercase tracking-[0.25em] text-[#5A7247]">Francesco · Marika</div>
            </div>
          </Link>
          <nav className="hidden md:flex items-center gap-8 text-sm">
            <NavLink to="/dashboard" data-testid="nav-dashboard" className={({ isActive }) => `${isActive ? "text-[#C86A4C]" : "text-[#1A2A22]/80"} hover:text-[#C86A4C] transition-colors`}>Pronostici</NavLink>
            <NavLink to="/leaderboard" data-testid="nav-leaderboard" className={({ isActive }) => `${isActive ? "text-[#C86A4C]" : "text-[#1A2A22]/80"} hover:text-[#C86A4C] transition-colors`}>Classifica</NavLink>
            <NavLink to="/gallery" data-testid="nav-gallery" className={({ isActive }) => `${isActive ? "text-[#C86A4C]" : "text-[#1A2A22]/80"} hover:text-[#C86A4C] transition-colors`}>Galleria</NavLink>
            <NavLink to="/admin" data-testid="nav-admin" className={({ isActive }) => `${isActive ? "text-[#C86A4C]" : "text-[#1A2A22]/80"} hover:text-[#C86A4C] transition-colors`}>Admin</NavLink>
          </nav>
          <div className="flex items-center gap-3">
            {user ? (
              <>
                <span className="hidden sm:inline text-xs uppercase tracking-[0.2em] text-[#5A7247]" data-testid="nav-user-label">
                  {user.username}
                </span>
                <button
                  onClick={logout}
                  data-testid="nav-logout-btn"
                  className="text-xs uppercase tracking-[0.2em] text-[#1A2A22]/60 hover:text-[#C86A4C] transition-colors"
                >
                  Esci
                </button>
              </>
            ) : (
              <Link
                to="/"
                data-testid="nav-login-link"
                className="text-xs uppercase tracking-[0.2em] text-[#C86A4C] hover:text-[#B0563A] transition-colors"
              >
                Entra
              </Link>
            )}
          </div>
        </div>
      </header>

      <Marquee />

      <main className="flex-1">{children}</main>

      <footer className="border-t border-[#1A2A22]/10 mt-20 py-10 bg-[#F1EBE1]">
        <div className="max-w-7xl mx-auto px-6 md:px-10 flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-[#1A2A22]/60">
          <div className="flex items-center gap-3">
            <Wildflower size={28} />
            <span className="font-heading italic text-lg">Francesco & Marika · 6 settembre 2026</span>
          </div>
          <div className="text-xs uppercase tracking-[0.25em]">Fatto con amore per il loro grande giorno</div>
        </div>
      </footer>
    </div>
  );
}
