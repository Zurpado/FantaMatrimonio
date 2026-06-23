# FantaMatrimonio — Francesco & Marika

## Original Problem Statement (IT)
> Ciao, vorrei creare un web app in stile fanta sanremo, ma relativa ad un matrimonio di francesco e marika. Dovrà prevedere bonus e malus su cosa succederà al ricevimento del matrimonio, outfit degli sposi e degli invitati, se gli sposi/parenti/testimoni si emozioneranno... Utilizza un tema con piccoli fiori di campo.

## User Choices
- Login: prima username-only, poi aggiornato a **username + event password condivisa** (`amore2026`)
- Admin: pannello dedicato per CRUD eventi + trigger punteggi
- Eventi: lista predefinita di ~30 eventi tipici matrimonio (modificabile dall'admin)
- Feature attive: pronostici pre-matrimonio + classifica live + galleria foto
- Data: 6 settembre 2026

## Architecture
- Backend: FastAPI + MongoDB + Emergent Object Storage (foto)
- Frontend: React + Tailwind + shadcn/ui + sonner toast
- Auth: shared event password (env `EVENT_PASSWORD`) + admin password (env `ADMIN_PASSWORD`)
- Tema: "piccoli fiori di campo" — palette terracotta/sage/cream con Cormorant Garamond + Outfit

## What's been implemented (2026-06-23)
- Landing page con countdown live al 6/9/2026, marquee editoriale, illustrazioni SVG di fiori di campo
- Login username + event password
- Dashboard pronostici (30 eventi seedati, raggruppati per categoria, selezione multipla, calcolo punti potenziali)
- Leaderboard live (refresh ogni 8s, podio top 3, riga evidenziata per l'utente corrente)
- Galleria foto con upload via Emergent Object Storage + lightbox
- Pannello Admin: stats, CRUD eventi, trigger/untrigger eventi (assegnazione/rollback punti automatico)
- Lock automatico dei pronostici dopo il primo evento trigger
- 11/11 test backend passati, frontend e2e verificato

## Personas
- Invitati (giocatori): scelgono pronostici, guardano classifica, caricano foto
- Sposi/organizzatori (admin): gestiscono eventi, assegnano punti durante la festa

## Roadmap / Backlog
### P1
- Pagina profilo giocatore con cronologia eventi vinti/persi
- Notifiche push o real-time della classifica via WebSocket
- Limite per pronostici (es. max N eventi scelti) configurabile dall'admin

### P2
- Categorie/tags personalizzati per eventi
- Pulsante "condividi su WhatsApp" della classifica
- Cancellazione foto da parte dell'uploader
- Export CSV della classifica
- Rate limiting su /auth/login
