import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, setCurrentUser } from "@/lib/api";
import { Wildflower, Sprig } from "@/components/WildflowerSVG";
import Countdown from "@/components/Countdown";
import { toast } from "sonner";

export default function Landing() {
  const [username, setUsername] = useState("");
  const [eventPassword, setEventPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e?.preventDefault();
    const u = username.trim();
    if (u.length < 2) {
      toast.error("Inserisci un nome utente di almeno 2 caratteri");
      return;
    }
    if (!eventPassword.trim()) {
      toast.error("Inserisci la password dell'evento");
      return;
    }
    setLoading(true);
    try {
      const res = await api.post("/auth/login", { username: u, event_password: eventPassword.trim() });
      setCurrentUser(res.data.player);
      toast.success(res.data.is_new ? `Benvenuto, ${u}! Sei in gioco.` : `Bentornato, ${u}`);
      navigate("/dashboard");
    } catch (err) {
      toast.error(err.response?.data?.detail || "Errore di accesso");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative overflow-hidden">
      {/* Hero */}
      <section className="relative max-w-7xl mx-auto px-6 md:px-10 pt-16 md:pt-24 pb-12">
        <div className="absolute -top-4 -left-6 fm-float opacity-80 hidden md:block">
          <Sprig size={120} />
        </div>
        <div className="absolute top-32 right-0 fm-float opacity-70 hidden md:block" style={{ animationDelay: "1.5s" }}>
          <Sprig size={140} />
        </div>

        <div className="text-center max-w-4xl mx-auto fm-fade-up">
          <div className="text-xs uppercase tracking-[0.4em] text-[#5A7247] mb-6">Edizione 2026 · Unica</div>
          <h1 className="font-heading text-5xl sm:text-7xl md:text-8xl leading-[0.95] text-[#1A2A22]" data-testid="landing-title">
            Fanta<span className="italic text-[#C86A4C]">Matrimonio</span>
          </h1>
          <p className="font-heading text-2xl sm:text-3xl italic text-[#5A7247] mt-6">di Francesco &amp; Marika</p>
          <p className="mt-8 text-base sm:text-lg text-[#1A2A22]/70 max-w-2xl mx-auto leading-relaxed">
            Scommetti su cosa accadrà al ricevimento. Emozioni, outfit, lancio del bouquet, brindisi e
            piccole catastrofi: scegli i tuoi pronostici e conquista la <em>corona di fiori di campo</em>.
          </p>
        </div>

        {/* Countdown */}
        <div className="mt-16 mb-16">
          <div className="text-center text-xs uppercase tracking-[0.3em] text-[#5A7247] mb-4">Manca poco al 6 settembre 2026</div>
          <Countdown />
        </div>

        {/* Login card */}
        <div className="max-w-xl mx-auto bg-white/80 backdrop-blur-md rounded-3xl border border-[#1A2A22]/10 p-8 md:p-10 shadow-[0_20px_60px_rgba(26,42,34,0.06)] fm-fade-up" style={{ animationDelay: "0.2s" }}>
          <div className="flex items-center gap-3 mb-6">
            <Wildflower size={32} />
            <h2 className="font-heading text-3xl text-[#1A2A22]">Entra in gioco</h2>
          </div>
          <p className="text-sm text-[#1A2A22]/60 mb-6">
            Scegli un nome utente e inserisci la <em>password dell'evento</em> che ti hanno comunicato gli sposi.
          </p>
          <form onSubmit={handleLogin} className="space-y-6">
            <div>
              <label className="text-[10px] uppercase tracking-[0.3em] text-[#5A7247] mb-2 block">Il tuo nome / soprannome</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="es. zioGiorgio"
                data-testid="landing-username-input"
                className="w-full bg-transparent border-b-2 border-[#1A2A22]/20 rounded-none px-0 py-3 text-2xl font-heading text-[#1A2A22] placeholder:text-[#1A2A22]/30 focus:outline-none focus:border-[#C86A4C] transition-colors"
                autoFocus
              />
            </div>
            <div>
              <label className="text-[10px] uppercase tracking-[0.3em] text-[#5A7247] mb-2 block">Password dell'evento</label>
              <input
                type="password"
                value={eventPassword}
                onChange={(e) => setEventPassword(e.target.value)}
                placeholder="••••••••"
                data-testid="landing-event-password-input"
                className="w-full bg-transparent border-b-2 border-[#1A2A22]/20 rounded-none px-0 py-3 text-2xl font-heading text-[#1A2A22] placeholder:text-[#1A2A22]/30 focus:outline-none focus:border-[#C86A4C] transition-colors tracking-widest"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              data-testid="landing-login-btn"
              className="w-full bg-[#C86A4C] text-[#F9F8F6] rounded-full px-8 py-4 font-medium hover:bg-[#B0563A] transition-colors shadow-sm disabled:opacity-60 uppercase tracking-[0.2em] text-sm"
            >
              {loading ? "Entro..." : "Inizia a giocare"}
            </button>
          </form>
        </div>
      </section>

      {/* How it works */}
      <section className="max-w-7xl mx-auto px-6 md:px-10 py-20">
        <div className="text-center mb-16">
          <div className="text-xs uppercase tracking-[0.4em] text-[#5A7247] mb-3">Come funziona</div>
          <h2 className="font-heading text-4xl sm:text-5xl text-[#1A2A22]">Tre semplici passi</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { n: "01", t: "Crea il profilo", d: "Scegli un nome utente. Niente registrazioni complicate." },
            { n: "02", t: "Fai i tuoi pronostici", d: "Scegli quali eventi pensi accadranno al matrimonio. Bonus e malus in palio." },
            { n: "03", t: "Vinci la classifica", d: "Più indovini, più punti. La vera sfida inizia il 6 settembre 2026." },
          ].map((s, i) => (
            <div key={s.n} className="bg-[#F1EBE1] rounded-3xl p-8 border border-[#1A2A22]/5 fm-pick-card fm-fade-up" style={{ animationDelay: `${i * 0.1}s` }} data-testid={`how-step-${i}`}>
              <div className="font-heading text-6xl text-[#C86A4C]/40">{s.n}</div>
              <h3 className="font-heading text-2xl mt-4 text-[#1A2A22]">{s.t}</h3>
              <p className="mt-3 text-sm text-[#1A2A22]/70 leading-relaxed">{s.d}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
