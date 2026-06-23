import React, { useEffect, useRef, useState } from "react";
import { api, getCurrentUser, photoUrl } from "@/lib/api";
import { Wildflower } from "@/components/WildflowerSVG";
import { toast } from "sonner";

export default function Gallery() {
  const user = getCurrentUser();
  const [photos, setPhotos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [caption, setCaption] = useState("");
  const fileRef = useRef(null);
  const [lightbox, setLightbox] = useState(null);

  const load = async () => {
    try {
      const res = await api.get("/photos");
      setPhotos(res.data);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const onPick = () => fileRef.current?.click();

  const onUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!user) {
      toast.error("Devi accedere per caricare una foto");
      return;
    }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("uploader", user.username);
      fd.append("caption", caption);
      await api.post("/photos", fd, { headers: { "Content-Type": "multipart/form-data" } });
      toast.success("Foto caricata!");
      setCaption("");
      await load();
    } catch (err) {
      toast.error(err.response?.data?.detail || "Upload fallito");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-6 md:px-10 py-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
        <div>
          <div className="text-xs uppercase tracking-[0.4em] text-[#5A7247] mb-3">Memorie · Ricordi · Sorrisi</div>
          <h1 className="font-heading text-5xl md:text-6xl text-[#1A2A22]">La <span className="italic text-[#C86A4C]">galleria</span></h1>
          <p className="mt-4 text-[#1A2A22]/70 max-w-2xl">
            Carica le tue foto del matrimonio. Tutte le immagini sono visibili a tutti i giocatori.
          </p>
        </div>
        {user && (
          <div className="bg-white rounded-3xl border border-[#1A2A22]/10 p-5 flex flex-col gap-3 min-w-[280px]">
            <input
              type="text"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Didascalia (facoltativa)"
              data-testid="gallery-caption-input"
              className="bg-transparent border-b border-[#1A2A22]/20 px-0 py-2 font-heading italic text-[#1A2A22] placeholder:text-[#1A2A22]/30 focus:outline-none focus:border-[#C86A4C] transition-colors"
            />
            <input ref={fileRef} type="file" accept="image/*" onChange={onUpload} className="hidden" data-testid="gallery-file-input" />
            <button
              onClick={onPick}
              disabled={uploading}
              data-testid="gallery-upload-btn"
              className="bg-[#C86A4C] hover:bg-[#B0563A] text-[#F9F8F6] rounded-full px-6 py-3 text-xs uppercase tracking-[0.25em] transition-colors disabled:opacity-60"
            >
              {uploading ? "Carico..." : "Carica una foto"}
            </button>
          </div>
        )}
      </div>

      {loading ? (
        <div className="text-center py-20 text-[#5A7247]" data-testid="gallery-loading">Caricamento...</div>
      ) : photos.length === 0 ? (
        <div className="text-center py-20 bg-[#F1EBE1] rounded-3xl border border-[#1A2A22]/5" data-testid="gallery-empty">
          <Wildflower size={60} className="mx-auto" />
          <div className="font-heading text-3xl italic text-[#1A2A22] mt-4">Nessuna foto ancora</div>
          <p className="mt-2 text-sm text-[#1A2A22]/60">Sii il primo a condividere un ricordo!</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {photos.map((p) => (
            <button
              key={p.id}
              onClick={() => setLightbox(p)}
              data-testid={`gallery-photo-${p.id}`}
              className="group relative aspect-square overflow-hidden rounded-2xl bg-[#F1EBE1] border border-[#1A2A22]/10 fm-pick-card"
            >
              <img
                src={photoUrl(p.id)}
                alt={p.caption || `foto di ${p.uploader}`}
                loading="lazy"
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
                <div className="text-xs text-white/80 uppercase tracking-[0.2em]">{p.uploader}</div>
                {p.caption && <div className="text-sm text-white font-heading italic truncate">{p.caption}</div>}
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Lightbox */}
      {lightbox && (
        <div
          onClick={() => setLightbox(null)}
          data-testid="gallery-lightbox"
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-6"
        >
          <div className="max-w-5xl w-full" onClick={(e) => e.stopPropagation()}>
            <img src={photoUrl(lightbox.id)} alt={lightbox.caption} className="w-full max-h-[80vh] object-contain rounded-2xl" />
            <div className="mt-4 flex items-center justify-between text-[#F9F8F6]">
              <div>
                <div className="text-xs uppercase tracking-[0.25em] text-[#A8C5D6]">{lightbox.uploader}</div>
                {lightbox.caption && <div className="font-heading text-2xl italic">{lightbox.caption}</div>}
              </div>
              <button
                onClick={() => setLightbox(null)}
                data-testid="gallery-lightbox-close"
                className="text-xs uppercase tracking-[0.25em] text-[#F9F8F6]/80 hover:text-[#C86A4C]"
              >
                Chiudi
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
