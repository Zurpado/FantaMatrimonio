import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, getCurrentUser, setCurrentUser } from "@/lib/api";
import { Wildflower } from "@/components/WildflowerSVG";
import { toast } from "sonner";

export default function Dashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState(getCurrentUser());
  const [events, setEvents] = useState([]);
  const [selected, setSelected] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeCategory, setActiveCategory] = useState("Tutti");

  useEffect(() => {
    if (!user) {
      navigate("/");
      return;
    }
    (async () => {
      try {
        const [eventsRes, predRes, playerRes] = await Promise.all([
          api.get("/events"),
          api.get(`/predictions/${encodeURIComponent(user.username)}`),
          api.get(`/players/${encodeURIComponent(user.username)}`),
        ]);
        setEvents(eventsRes.data);
        setSelected(new Set(predRes.data.event_ids || []));
        setUser(playerRes.data.player);
        setCurrentUser(playerRes.data.player);
      } catch (err) {
        toast.error("Errore nel caricamento dati");
      } finally {
        setLoading(false);
      }
    })();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const categories = useMemo(() => {
    const set = new Set(events.map((e) => e.category || "Generale"));
    return ["Tutti", ...Array.from(set)];
  }, [events]);

  const filtered = useMemo(() => {
    if (activeCategory === "Tutti") return events;
    return events.filter((e) => (e.category || "Generale") === activeCategory);
  }, [events, activeCategory]);

  const triggeredCount = events.filter((e) => e.triggered).length;
  const isLocked = triggeredCount > 0;

  const toggle = (id) => {
    if (isLocked) return;
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const save = async () => {
    setSaving(true);
    try {
      await api.post("/predictions", { username: user.username, event_ids: Array.from(selected) });
      toast.success(`Pronostici salvati: ${selected.size}`);
    } catch (err) {
      toast.error(err.response?.data?.detail || "Errore salvataggio");
    } finally {
      setSaving(false);
    }
  };

  const potentialPoints = events
    .filter((e) => selected.has(e.id))
    .reduce((acc, e) => acc + e.points, 0);

  if (loading) return <div className="p-10 text-center text-[#5A7247]" data-testid="dashboard-loading">Caricamento...</div>;

  return (
    <div className="max-w-7xl mx-auto px-6 md:px-10 py-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
        <div>
          <div className="text-xs uppercase tracking-[0.4em] text-[#5A7247] mb-3">Ciao, {user?.username}</div>
          <h1 className="font-heading text-5xl md:text-6xl text-[#1A2A22]">I tuoi pronostici</h1>
          <p className="mt-4 text-[#1A2A22]/70 max-w-2xl">
            Seleziona gli eventi che pensi accadranno al matrimonio. Ogni evento vale punti positivi (bonus) o negativi (malus). Non c'è limite alla quantità di scelte.
          </p>
        </div>
        <div className="bg-white rounded-3xl border border-[#1A2A22]/10 p-6 min-w-[240px]">
          <div className="text-[10px] uppercase tracking-[0.3em] text-[#5A7247]">Punteggio attuale</div>
          <div className="font-heading text-5xl text-[#1A2A22] tabular-nums" data-testid="dashboard-current-score">{user?.score ?? 0}</div>
          <div className="mt-4 text-[10px] uppercase tracking-[0.3em] text-[#5A7247]">Pronostici fatti</div>
          <div className="font-heading text-2xl text-[#C86A4C] tabular-nums" data-testid="dashboard-pick-count">{selected.size}</div>
          <div className="mt-2 text-xs text-[#1A2A22]/60">Potenziale: <span className={potentialPoints >= 0 ? "text-[#5A7247] font-medium" : "text-[#C86A4C] font-medium"}>{potentialPoints > 0 ? "+" : ""}{potentialPoints}</span></div>
        </div>
      </div>

      {isLocked && (
        <div className="bg-[#C86A4C]/10 border border-[#C86A4C]/30 rounded-2xl p-4 mb-8 text-sm text-[#C86A4C]" data-testid="dashboard-locked-banner">
          🌿 I pronostici sono chiusi: il matrimonio è iniziato! Vai alla <a href="/leaderboard" className="underline">classifica</a> per vedere il tuo punteggio.
        </div>
      )}

      {/* Category tabs */}
      <div className="flex flex-wrap gap-2 mb-8">
        {categories.map((c) => (
          <button
            key={c}
            onClick={() => setActiveCategory(c)}
            data-testid={`category-tab-${c}`}
            className={`px-5 py-2 rounded-full text-xs uppercase tracking-[0.2em] border transition-all ${
              activeCategory === c
                ? "bg-[#1A2A22] text-[#F9F8F6] border-[#1A2A22]"
                : "bg-transparent text-[#1A2A22] border-[#1A2A22]/20 hover:border-[#1A2A22]"
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      {/* Events grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((e) => {
          const isSel = selected.has(e.id);
          return (
            <button
              key={e.id}
              type="button"
              onClick={() => toggle(e.id)}
              disabled={isLocked}
              data-testid={`event-card-${e.id}`}
              className={`fm-pick-card text-left bg-white rounded-2xl border-2 p-6 ${
                isSel ? "selected border-[#C86A4C]" : "border-[#1A2A22]/10"
              } ${isLocked ? "opacity-70 cursor-not-allowed" : "cursor-pointer"}`}
            >
              <div className="flex items-start justify-between gap-3 mb-3">
                <span className="text-[10px] uppercase tracking-[0.25em] text-[#5A7247]">{e.category || "Generale"}</span>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-medium border ${
                    e.points >= 0
                      ? "bg-[#5A7247]/10 text-[#5A7247] border-[#5A7247]/20"
                      : "bg-[#C86A4C]/10 text-[#C86A4C] border-[#C86A4C]/20"
                  }`}
                >
                  {e.points > 0 ? "+" : ""}
                  {e.points}
                </span>
              </div>
              <h3 className="font-heading text-xl text-[#1A2A22] leading-snug">{e.title}</h3>
              {e.description && <p className="mt-2 text-sm text-[#1A2A22]/60 leading-relaxed">{e.description}</p>}
              <div className="mt-4 flex items-center justify-between">
                <span className="text-[10px] uppercase tracking-[0.25em] text-[#1A2A22]/50">
                  {e.triggered ? "Evento accaduto" : isSel ? "Pronosticato" : "Tocca per scegliere"}
                </span>
                {isSel && <Wildflower size={22} />}
              </div>
            </button>
          );
        })}
      </div>

      {/* Save bar */}
      {!isLocked && (
        <div className="sticky bottom-4 mt-12 z-30">
          <div className="max-w-2xl mx-auto bg-[#1A2A22] text-[#F9F8F6] rounded-full px-6 py-3 flex items-center justify-between shadow-2xl">
            <div className="text-xs uppercase tracking-[0.25em]">
              {selected.size} pronostici · potenziale {potentialPoints > 0 ? "+" : ""}{potentialPoints}
            </div>
            <button
              onClick={save}
              disabled={saving}
              data-testid="dashboard-save-btn"
              className="bg-[#C86A4C] hover:bg-[#B0563A] text-[#F9F8F6] rounded-full px-6 py-2 text-xs uppercase tracking-[0.25em] transition-colors disabled:opacity-60"
            >
              {saving ? "Salvo..." : "Salva pronostici"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
