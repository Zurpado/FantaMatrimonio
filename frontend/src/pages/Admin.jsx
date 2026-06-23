import React, { useEffect, useMemo, useState } from "react";
import { api, adminHeaders, getAdminPassword } from "@/lib/api";
import { Wildflower } from "@/components/WildflowerSVG";
import { toast } from "sonner";

const emptyForm = { title: "", description: "", points: 5, type: "bonus", category: "Generale" };

export default function Admin() {
  const [authed, setAuthed] = useState(!!getAdminPassword());
  const [password, setPassword] = useState("");
  const [events, setEvents] = useState([]);
  const [players, setPlayers] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [activeTab, setActiveTab] = useState("events");

  const loadAll = async () => {
    setLoading(true);
    try {
      const [e, p, s] = await Promise.all([api.get("/events"), api.get("/leaderboard"), api.get("/stats")]);
      setEvents(e.data);
      setPlayers(p.data);
      setStats(s.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authed) loadAll();
  }, [authed]);

  const tryLogin = async (e) => {
    e?.preventDefault();
    try {
      await api.post("/auth/admin", { password });
      localStorage.setItem("fm_admin_pwd", password);
      setAuthed(true);
      toast.success("Accesso admin riuscito");
    } catch (err) {
      toast.error("Password admin errata");
    }
  };

  const logout = () => {
    localStorage.removeItem("fm_admin_pwd");
    setAuthed(false);
  };

  const submitForm = async (e) => {
    e?.preventDefault();
    const payload = {
      ...form,
      points: form.type === "malus" ? -Math.abs(parseInt(form.points, 10) || 0) : Math.abs(parseInt(form.points, 10) || 0),
    };
    try {
      if (editing) {
        await api.put(`/admin/events/${editing}`, payload, { headers: adminHeaders() });
        toast.success("Evento aggiornato");
      } else {
        await api.post("/admin/events", payload, { headers: adminHeaders() });
        toast.success("Evento creato");
      }
      setEditing(null);
      setForm(emptyForm);
      await loadAll();
    } catch (err) {
      toast.error(err.response?.data?.detail || "Errore");
    }
  };

  const startEdit = (ev) => {
    setEditing(ev.id);
    setForm({
      title: ev.title,
      description: ev.description || "",
      points: Math.abs(ev.points),
      type: ev.type,
      category: ev.category || "Generale",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const remove = async (id) => {
    if (!window.confirm("Eliminare l'evento?")) return;
    try {
      await api.delete(`/admin/events/${id}`, { headers: adminHeaders() });
      toast.success("Eliminato");
      await loadAll();
    } catch (err) {
      toast.error("Errore eliminazione");
    }
  };

  const trigger = async (id) => {
    try {
      const res = await api.post(`/admin/events/${id}/trigger`, null, { headers: adminHeaders() });
      toast.success(`Evento accaduto! ${res.data.affected_players.length} giocatori +${res.data.points}p`);
      await loadAll();
    } catch (err) {
      toast.error(err.response?.data?.detail || "Errore");
    }
  };

  const untrigger = async (id) => {
    if (!window.confirm("Annullare l'evento (rimuove i punti assegnati)?")) return;
    try {
      await api.post(`/admin/events/${id}/untrigger`, null, { headers: adminHeaders() });
      toast.success("Evento annullato");
      await loadAll();
    } catch (err) {
      toast.error("Errore");
    }
  };

  const grouped = useMemo(() => {
    const map = {};
    events.forEach((e) => {
      const c = e.category || "Generale";
      if (!map[c]) map[c] = [];
      map[c].push(e);
    });
    return map;
  }, [events]);

  if (!authed) {
    return (
      <div className="max-w-md mx-auto px-6 py-24">
        <div className="text-center mb-10">
          <Wildflower size={48} className="mx-auto" />
          <h1 className="font-heading text-4xl mt-4 text-[#1A2A22]">Accesso Admin</h1>
          <p className="text-sm text-[#1A2A22]/60 mt-2">Solo per gli organizzatori</p>
        </div>
        <form onSubmit={tryLogin} className="bg-white rounded-3xl border border-[#1A2A22]/10 p-8 space-y-5">
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            data-testid="admin-password-input"
            className="w-full bg-transparent border-b-2 border-[#1A2A22]/20 px-0 py-3 text-xl font-heading text-[#1A2A22] placeholder:text-[#1A2A22]/30 focus:outline-none focus:border-[#C86A4C]"
            autoFocus
          />
          <button
            type="submit"
            data-testid="admin-login-btn"
            className="w-full bg-[#1A2A22] text-[#F9F8F6] rounded-full px-8 py-3 text-xs uppercase tracking-[0.25em] hover:bg-[#0D1812] transition-colors"
          >
            Entra
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-6 md:px-10 py-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
        <div>
          <div className="text-xs uppercase tracking-[0.4em] text-[#5A7247] mb-3">Area Amministratore</div>
          <h1 className="font-heading text-5xl md:text-6xl text-[#1A2A22]">Pannello <span className="italic text-[#C86A4C]">Admin</span></h1>
        </div>
        <button onClick={logout} data-testid="admin-logout-btn" className="text-xs uppercase tracking-[0.25em] text-[#C86A4C] hover:text-[#B0563A] self-start">Esci da Admin</button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
        {[
          { l: "Giocatori", v: stats.players ?? 0, key: "players" },
          { l: "Eventi", v: stats.events ?? 0, key: "events" },
          { l: "Accaduti", v: stats.triggered_events ?? 0, key: "triggered" },
          { l: "Foto", v: stats.photos ?? 0, key: "photos" },
        ].map((s) => (
          <div key={s.l} className="bg-[#F1EBE1] rounded-3xl p-5 border border-[#1A2A22]/5" data-testid={`stat-${s.key}`}>
            <div className="text-[10px] uppercase tracking-[0.3em] text-[#5A7247]">{s.l}</div>
            <div className="font-heading text-4xl text-[#1A2A22] tabular-nums">{s.v}</div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-8 border-b border-[#1A2A22]/10">
        {[
          { id: "events", l: "Eventi & Punteggi" },
          { id: "players", l: "Giocatori" },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            data-testid={`admin-tab-${t.id}`}
            className={`px-5 py-3 text-xs uppercase tracking-[0.25em] transition-colors border-b-2 -mb-px ${
              activeTab === t.id ? "text-[#C86A4C] border-[#C86A4C]" : "text-[#1A2A22]/60 border-transparent hover:text-[#1A2A22]"
            }`}
          >
            {t.l}
          </button>
        ))}
      </div>

      {activeTab === "events" && (
        <>
          {/* Form */}
          <div className="bg-white rounded-3xl border border-[#1A2A22]/10 p-6 md:p-8 mb-10">
            <h2 className="font-heading text-2xl text-[#1A2A22] mb-5">{editing ? "Modifica evento" : "Nuovo evento"}</h2>
            <form onSubmit={submitForm} className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Titolo"
                required
                data-testid="admin-form-title"
                className="bg-transparent border-b-2 border-[#1A2A22]/20 px-0 py-2 font-heading text-xl text-[#1A2A22] focus:outline-none focus:border-[#C86A4C]"
              />
              <input
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                placeholder="Categoria"
                data-testid="admin-form-category"
                className="bg-transparent border-b-2 border-[#1A2A22]/20 px-0 py-2 font-heading text-xl text-[#1A2A22] focus:outline-none focus:border-[#C86A4C]"
              />
              <input
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Descrizione"
                data-testid="admin-form-description"
                className="bg-transparent border-b-2 border-[#1A2A22]/20 px-0 py-2 text-base text-[#1A2A22] focus:outline-none focus:border-[#C86A4C] md:col-span-2"
              />
              <div className="flex items-center gap-4">
                <label className="text-[10px] uppercase tracking-[0.3em] text-[#5A7247]">Tipo</label>
                <select
                  value={form.type}
                  onChange={(e) => setForm({ ...form, type: e.target.value })}
                  data-testid="admin-form-type"
                  className="bg-transparent border-b-2 border-[#1A2A22]/20 py-2 focus:outline-none focus:border-[#C86A4C]"
                >
                  <option value="bonus">Bonus</option>
                  <option value="malus">Malus</option>
                </select>
              </div>
              <input
                type="number"
                value={form.points}
                onChange={(e) => setForm({ ...form, points: e.target.value })}
                placeholder="Punti (valore assoluto)"
                required
                min="0"
                data-testid="admin-form-points"
                className="bg-transparent border-b-2 border-[#1A2A22]/20 px-0 py-2 font-heading text-xl text-[#1A2A22] focus:outline-none focus:border-[#C86A4C]"
              />
              <div className="md:col-span-2 flex gap-3">
                <button
                  type="submit"
                  data-testid="admin-form-submit"
                  className="bg-[#C86A4C] hover:bg-[#B0563A] text-[#F9F8F6] rounded-full px-8 py-3 text-xs uppercase tracking-[0.25em] transition-colors"
                >
                  {editing ? "Aggiorna" : "Aggiungi evento"}
                </button>
                {editing && (
                  <button
                    type="button"
                    onClick={() => { setEditing(null); setForm(emptyForm); }}
                    className="bg-transparent border border-[#1A2A22] text-[#1A2A22] rounded-full px-8 py-3 text-xs uppercase tracking-[0.25em] hover:bg-[#1A2A22] hover:text-[#F9F8F6] transition-colors"
                  >
                    Annulla
                  </button>
                )}
              </div>
            </form>
          </div>

          {/* Events list grouped by category */}
          {loading ? (
            <div className="text-center text-[#5A7247] py-10">Caricamento...</div>
          ) : (
            <div className="space-y-10">
              {Object.entries(grouped).map(([cat, items]) => (
                <div key={cat}>
                  <h3 className="font-heading text-3xl text-[#1A2A22] mb-4">{cat}</h3>
                  <div className="space-y-3">
                    {items.map((e) => (
                      <div
                        key={e.id}
                        data-testid={`admin-event-row-${e.id}`}
                        className={`bg-white rounded-2xl border p-5 flex flex-col md:flex-row gap-4 items-start md:items-center justify-between ${
                          e.triggered ? "border-[#5A7247]/40 bg-[#5A7247]/5" : "border-[#1A2A22]/10"
                        }`}
                      >
                        <div className="flex-1">
                          <div className="flex items-center gap-3 flex-wrap">
                            <span
                              className={`px-3 py-1 rounded-full text-xs font-medium border ${
                                e.points >= 0
                                  ? "bg-[#5A7247]/10 text-[#5A7247] border-[#5A7247]/20"
                                  : "bg-[#C86A4C]/10 text-[#C86A4C] border-[#C86A4C]/20"
                              }`}
                            >
                              {e.points > 0 ? "+" : ""}{e.points}
                            </span>
                            <span className="font-heading text-xl text-[#1A2A22]">{e.title}</span>
                            {e.triggered && <span className="text-[10px] uppercase tracking-[0.25em] text-[#5A7247]">✓ Accaduto</span>}
                          </div>
                          {e.description && <p className="text-sm text-[#1A2A22]/60 mt-1">{e.description}</p>}
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {!e.triggered ? (
                            <button
                              onClick={() => trigger(e.id)}
                              data-testid={`admin-trigger-${e.id}`}
                              className="bg-[#5A7247] hover:bg-[#4A6237] text-[#F9F8F6] rounded-full px-4 py-2 text-[10px] uppercase tracking-[0.25em] transition-colors"
                            >
                              Assegna
                            </button>
                          ) : (
                            <button
                              onClick={() => untrigger(e.id)}
                              data-testid={`admin-untrigger-${e.id}`}
                              className="bg-transparent border border-[#5A7247] text-[#5A7247] rounded-full px-4 py-2 text-[10px] uppercase tracking-[0.25em] hover:bg-[#5A7247] hover:text-[#F9F8F6] transition-colors"
                            >
                              Annulla
                            </button>
                          )}
                          <button
                            onClick={() => startEdit(e)}
                            data-testid={`admin-edit-${e.id}`}
                            className="bg-transparent border border-[#1A2A22] text-[#1A2A22] rounded-full px-4 py-2 text-[10px] uppercase tracking-[0.25em] hover:bg-[#1A2A22] hover:text-[#F9F8F6] transition-colors"
                          >
                            Modifica
                          </button>
                          <button
                            onClick={() => remove(e.id)}
                            data-testid={`admin-delete-${e.id}`}
                            className="bg-transparent border border-[#C86A4C] text-[#C86A4C] rounded-full px-4 py-2 text-[10px] uppercase tracking-[0.25em] hover:bg-[#C86A4C] hover:text-[#F9F8F6] transition-colors"
                          >
                            Elimina
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {activeTab === "players" && (
        <div className="bg-white rounded-3xl border border-[#1A2A22]/10 overflow-hidden">
          <table className="w-full">
            <thead className="bg-[#F1EBE1]">
              <tr>
                <th className="text-left p-4 text-[10px] uppercase tracking-[0.25em] text-[#5A7247]">Giocatore</th>
                <th className="text-right p-4 text-[10px] uppercase tracking-[0.25em] text-[#5A7247]">Punti</th>
                <th className="text-right p-4 text-[10px] uppercase tracking-[0.25em] text-[#5A7247]">Iscritto il</th>
              </tr>
            </thead>
            <tbody>
              {players.map((p) => (
                <tr key={p.id} data-testid={`admin-player-row-${p.username}`} className="border-t border-[#1A2A22]/5">
                  <td className="p-4 font-heading text-xl text-[#1A2A22]">{p.username}</td>
                  <td className="p-4 text-right font-heading text-xl tabular-nums">{p.score}</td>
                  <td className="p-4 text-right text-xs text-[#1A2A22]/60">{new Date(p.created_at).toLocaleDateString("it-IT")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
