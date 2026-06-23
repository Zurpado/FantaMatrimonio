import React, { useEffect, useState } from "react";
import { api, getCurrentUser } from "@/lib/api";
import { Wildflower } from "@/components/WildflowerSVG";

export default function Leaderboard() {
  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const me = getCurrentUser();

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const res = await api.get("/leaderboard");
        if (!cancelled) setPlayers(res.data);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    const id = setInterval(load, 8000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, []);

  const podiumColors = ["#C86A4C", "#5A7247", "#A8C5D6"];

  return (
    <div className="max-w-5xl mx-auto px-6 md:px-10 py-12">
      <div className="text-center mb-16">
        <div className="text-xs uppercase tracking-[0.4em] text-[#5A7247] mb-3">Live · Aggiornata ogni 8 secondi</div>
        <h1 className="font-heading text-5xl md:text-7xl text-[#1A2A22]">La <span className="italic text-[#C86A4C]">classifica</span></h1>
        <p className="mt-4 text-[#1A2A22]/70 max-w-2xl mx-auto">
          Più indovini eventi, più sali. La gloria attende. (E magari un bicchiere di prosecco.)
        </p>
      </div>

      {loading ? (
        <div className="text-center py-20 text-[#5A7247]" data-testid="leaderboard-loading">Caricamento...</div>
      ) : players.length === 0 ? (
        <div className="text-center py-20 text-[#1A2A22]/60" data-testid="leaderboard-empty">
          Nessun giocatore ancora. Sii il primo!
        </div>
      ) : (
        <>
          {/* Podium */}
          <div className="grid grid-cols-3 gap-4 mb-12 items-end">
            {[1, 0, 2].map((position) => {
              const p = players[position];
              if (!p) return <div key={position} />;
              const heights = ["h-32", "h-44", "h-24"];
              const labels = ["2°", "1°", "3°"];
              const map = { 0: 1, 1: 0, 2: 2 };
              return (
                <div key={position} className="flex flex-col items-center" data-testid={`podium-position-${position + 1}`}>
                  <Wildflower color={podiumColors[position]} size={position === 0 ? 56 : 40} />
                  <div className="font-heading text-2xl md:text-3xl text-[#1A2A22] mt-2 truncate max-w-full px-2">{p.username}</div>
                  <div className="font-heading text-3xl md:text-4xl text-[#C86A4C] tabular-nums">{p.score}</div>
                  <div className={`${heights[map[position]]} w-full bg-[#F1EBE1] rounded-t-2xl mt-3 flex items-center justify-center border-t border-x border-[#1A2A22]/10`}>
                    <span className="font-heading text-5xl text-[#1A2A22]/40">{labels[map[position]]}</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Full table */}
          <div className="bg-white rounded-3xl border border-[#1A2A22]/10 overflow-hidden">
            <table className="w-full">
              <thead className="bg-[#F1EBE1]">
                <tr>
                  <th className="text-left p-4 text-[10px] uppercase tracking-[0.25em] text-[#5A7247] w-16">Pos.</th>
                  <th className="text-left p-4 text-[10px] uppercase tracking-[0.25em] text-[#5A7247]">Giocatore</th>
                  <th className="text-right p-4 text-[10px] uppercase tracking-[0.25em] text-[#5A7247]">Punti</th>
                </tr>
              </thead>
              <tbody>
                {players.map((p, i) => (
                  <tr
                    key={p.id}
                    data-testid={`leaderboard-row-${i}`}
                    className={`border-t border-[#1A2A22]/5 ${
                      me?.username === p.username ? "bg-[#C86A4C]/5" : ""
                    }`}
                  >
                    <td className="p-4 font-heading text-2xl text-[#1A2A22]/60">{i + 1}</td>
                    <td className="p-4">
                      <span className="font-heading text-xl text-[#1A2A22]">{p.username}</span>
                      {me?.username === p.username && (
                        <span className="ml-3 text-[10px] uppercase tracking-[0.25em] text-[#C86A4C]">Tu</span>
                      )}
                    </td>
                    <td className="p-4 text-right">
                      <span className={`font-heading text-2xl tabular-nums ${p.score >= 0 ? "text-[#5A7247]" : "text-[#C86A4C]"}`}>
                        {p.score > 0 ? "+" : ""}{p.score}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
