import React, { useEffect, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { api, getCurrentUser } from "@/lib/api";
import { Wildflower } from "@/components/WildflowerSVG";

const EventRow = ({ event, variant }) => {
  const colors = {
    won: event.points >= 0 ? "border-[#5A7247]/40 bg-[#5A7247]/5" : "border-[#C86A4C]/40 bg-[#C86A4C]/5",
    pending: "border-[#1A2A22]/10 bg-white",
    missed: "border-[#1A2A22]/10 bg-[#F1EBE1]/50",
  };
  return (
    <div className={`rounded-2xl border p-4 flex items-start justify-between gap-4 ${colors[variant]}`} data-testid={`profile-event-${event.id}`}>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1 flex-wrap">
          <span className="text-[10px] uppercase tracking-[0.25em] text-[#5A7247]">{event.category || "Generale"}</span>
          {variant === "won" && <span className="text-[10px] uppercase tracking-[0.25em] text-[#5A7247]">✓ Accaduto</span>}
          {variant === "pending" && <span className="text-[10px] uppercase tracking-[0.25em] text-[#1A2A22]/50">In attesa</span>}
          {variant === "missed" && <span className="text-[10px] uppercase tracking-[0.25em] text-[#C86A4C]/70">Persa</span>}
        </div>
        <div className="font-heading text-lg text-[#1A2A22] leading-snug">{event.title}</div>
        {event.triggered_at && (
          <div className="text-xs text-[#1A2A22]/50 mt-1">
            {new Date(event.triggered_at).toLocaleString("it-IT", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}
          </div>
        )}
      </div>
      <span
        className={`px-3 py-1 rounded-full text-xs font-medium border flex-shrink-0 ${
          event.points >= 0
            ? "bg-[#5A7247]/10 text-[#5A7247] border-[#5A7247]/20"
            : "bg-[#C86A4C]/10 text-[#C86A4C] border-[#C86A4C]/20"
        }`}
      >
        {event.points > 0 ? "+" : ""}{event.points}
      </span>
    </div>
  );
};

export default function Profile() {
  const navigate = useNavigate();
  const { username: paramUsername } = useParams();
  const currentUser = getCurrentUser();
  const username = paramUsername || currentUser?.username;
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("history");

  useEffect(() => {
    if (!username) {
      navigate("/");
      return;
    }
    let cancelled = false;
    const load = async () => {
      try {
        const res = await api.get(`/players/${encodeURIComponent(username)}/profile`);
        if (!cancelled) setData(res.data);
      } catch {
        if (!cancelled) setData(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    const id = setInterval(load, 10000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [username, navigate]);

  if (loading) return <div className="p-10 text-center text-[#5A7247]" data-testid="profile-loading">Caricamento...</div>;
  if (!data) return (
    <div className="p-10 text-center" data-testid="profile-not-found">
      <p className="text-[#1A2A22]/70">Giocatore non trovato.</p>
      <Link to="/leaderboard" className="text-[#C86A4C] underline text-sm mt-4 inline-block">Torna alla classifica</Link>
    </div>
  );

  const { player, rank, total_players, stats, triggered_predictions, pending_predictions, missed_events } = data;
  const isMe = currentUser?.username === player.username;

  const tabs = [
    { id: "history", l: "Storico punti", count: triggered_predictions.length },
    { id: "pending", l: "In attesa", count: pending_predictions.length },
    { id: "missed", l: "Mancati", count: missed_events.length },
  ];

  return (
    <div className="max-w-5xl mx-auto px-6 md:px-10 py-12">
      {/* Header card */}
      <div className="bg-white rounded-3xl border border-[#1A2A22]/10 p-8 md:p-10 mb-8">
        <div className="flex items-start justify-between gap-6 flex-wrap">
          <div className="flex items-center gap-5">
            <Wildflower size={56} />
            <div>
              <div className="text-xs uppercase tracking-[0.4em] text-[#5A7247] mb-2">
                {isMe ? "Il tuo profilo" : "Profilo giocatore"}
              </div>
              <h1 className="font-heading text-5xl md:text-6xl text-[#1A2A22] leading-none">{player.username}</h1>
              {rank && (
                <div className="mt-3 text-sm text-[#1A2A22]/60">
                  Posizione <span className="font-heading text-xl text-[#C86A4C]">#{rank}</span> su {total_players}
                </div>
              )}
            </div>
          </div>
          <div className="text-right">
            <div className="text-[10px] uppercase tracking-[0.3em] text-[#5A7247]">Punteggio</div>
            <div className={`font-heading text-7xl tabular-nums leading-none ${player.score >= 0 ? "text-[#1A2A22]" : "text-[#C86A4C]"}`} data-testid="profile-score">
              {player.score > 0 ? "+" : ""}{player.score}
            </div>
          </div>
        </div>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
        <div className="bg-[#5A7247]/10 rounded-2xl p-5 border border-[#5A7247]/20" data-testid="profile-stat-earned">
          <div className="text-[10px] uppercase tracking-[0.3em] text-[#5A7247]">Punti vinti</div>
          <div className="font-heading text-4xl text-[#5A7247] tabular-nums">+{stats.total_earned}</div>
        </div>
        <div className="bg-[#C86A4C]/10 rounded-2xl p-5 border border-[#C86A4C]/20" data-testid="profile-stat-lost">
          <div className="text-[10px] uppercase tracking-[0.3em] text-[#C86A4C]">Punti persi</div>
          <div className="font-heading text-4xl text-[#C86A4C] tabular-nums">{stats.total_lost}</div>
        </div>
        <div className="bg-[#A8C5D6]/10 rounded-2xl p-5 border border-[#A8C5D6]/30" data-testid="profile-stat-pending">
          <div className="text-[10px] uppercase tracking-[0.3em] text-[#1A2A22]/60">Potenziale</div>
          <div className="font-heading text-4xl text-[#1A2A22] tabular-nums">{stats.pending_potential > 0 ? "+" : ""}{stats.pending_potential}</div>
        </div>
        <div className="bg-[#F1EBE1] rounded-2xl p-5 border border-[#1A2A22]/10" data-testid="profile-stat-hit-rate">
          <div className="text-[10px] uppercase tracking-[0.3em] text-[#5A7247]">Tasso indovinati</div>
          <div className="font-heading text-4xl text-[#1A2A22] tabular-nums">{stats.hit_rate}%</div>
          <div className="text-[10px] text-[#1A2A22]/50 mt-1">{triggered_predictions.length}/{stats.triggered_total} eventi</div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 border-b border-[#1A2A22]/10 flex-wrap">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            data-testid={`profile-tab-${t.id}`}
            className={`px-5 py-3 text-xs uppercase tracking-[0.25em] transition-colors border-b-2 -mb-px ${
              tab === t.id ? "text-[#C86A4C] border-[#C86A4C]" : "text-[#1A2A22]/60 border-transparent hover:text-[#1A2A22]"
            }`}
          >
            {t.l} <span className="ml-1 text-[#1A2A22]/40">({t.count})</span>
          </button>
        ))}
      </div>

      {/* Content */}
      {tab === "history" && (
        <div className="space-y-3">
          {triggered_predictions.length === 0 ? (
            <div className="text-center py-12 text-[#1A2A22]/60 bg-[#F1EBE1]/50 rounded-3xl" data-testid="profile-history-empty">
              <Wildflower size={48} className="mx-auto mb-3" />
              <p>Nessun pronostico ancora vinto. Il matrimonio non è iniziato o non hai ancora indovinato!</p>
            </div>
          ) : (
            triggered_predictions.map((e) => <EventRow key={e.id} event={e} variant="won" />)
          )}
        </div>
      )}

      {tab === "pending" && (
        <div className="space-y-3">
          {pending_predictions.length === 0 ? (
            <div className="text-center py-12 text-[#1A2A22]/60 bg-[#F1EBE1]/50 rounded-3xl" data-testid="profile-pending-empty">
              <p>Nessun pronostico in attesa. <Link to="/dashboard" className="text-[#C86A4C] underline">Aggiungine</Link>!</p>
            </div>
          ) : (
            pending_predictions.map((e) => <EventRow key={e.id} event={e} variant="pending" />)
          )}
        </div>
      )}

      {tab === "missed" && (
        <div className="space-y-3">
          {missed_events.length === 0 ? (
            <div className="text-center py-12 text-[#1A2A22]/60 bg-[#F1EBE1]/50 rounded-3xl" data-testid="profile-missed-empty">
              <p>Nessuna occasione mancata. Per ora!</p>
            </div>
          ) : (
            <>
              <p className="text-sm text-[#1A2A22]/60 italic mb-2">
                Eventi accaduti che non avevi pronosticato. Punti che avresti potuto guadagnare (o perdere):
              </p>
              {missed_events.map((e) => <EventRow key={e.id} event={e} variant="missed" />)}
            </>
          )}
        </div>
      )}
    </div>
  );
}
