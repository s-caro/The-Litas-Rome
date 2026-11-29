# Cose da fare a mano

Spunta man mano. I dettagli di ogni passo sono nel [README](README.md).

## Account (tutti gratuiti)
- [ ] **GitHub**: repository `The-Litas-Rome` (fatto ✓)
- [ ] **Supabase**: progetto in regione Central EU (Frankfurt) → README §4.1
- [ ] **Vercel**: account collegato a GitHub, progetto importato dal repository → README §4.2
- [ ] **Google Cloud**: progetto con fatturazione attiva → README §5.1
- [ ] (facoltativo) **Resend** per le email, con il tuo dominio verificato → README §4.3

## Database
- [ ] Eseguire `supabase/migrations/0001_init.sql` nel SQL Editor di Supabase
- [ ] Authentication → URL Configuration: Site URL e Redirect URL `…/auth/callback`
- [ ] Authentication → Email Templates: i 3 link con `token_hash` (README §4.1 punto 6), testi in italiano
- [ ] (consigliato) Authentication → SMTP con Resend

## Google Maps
- [ ] Attivare **Maps JavaScript API**, **Places API (New)** e **Routes API**
- [ ] Creare la chiave API e limitarla al **sito** (`https://TUO-SITO/*`) e alle **3 API**
- [ ] Creare un **Map ID** (JavaScript, Vector)
- [ ] **Budget** con avvisi (es. 5 €) e **quote giornaliere** più basse → README §5.2

## Variabili d'ambiente su Vercel (Settings → Environment Variables)
- [ ] `NEXT_PUBLIC_SUPABASE_URL`
- [ ] `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- [ ] `SUPABASE_SECRET_KEY` (segreta)
- [ ] `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`
- [ ] `NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID`
- [ ] `NEXT_PUBLIC_SITE_URL` (es. `https://litasroma.it`, senza barra finale)
- [ ] `CRON_SECRET` (stringa casuale lunga)
- [ ] (facoltativo) `RESEND_API_KEY`, `EMAIL_FROM`

## Primo avvio
- [ ] Deploy su Vercel e apertura del sito
- [ ] `npm run create-founder -- tua@email.it "Nome Cognome"` (con `.env.local` che punta al progetto online)
- [ ] Accesso, poi prova a creare un giro con 5+ tappe e ad aprire i link "Parte 1/2" dal telefono
- [ ] Creare il primo codice invito e mandarlo alle socie
- [ ] (se hai caricato i dati di esempio) `npm run seed:remove`

## Contenuti e privacy
- [ ] Completare l'informativa privacy (parti tra [parentesi]) in `src/app/(auth)/privacy/page.tsx`
- [ ] Verificare con The Litas l'uso del logo per il chapter di Roma
- [ ] Rivedere i testi in `messages/it.ts`
- [ ] (facoltativo) Foto di copertina della home in `public/brand/hero.jpg`

## Dominio (facoltativo)
- [ ] Comprare il dominio (es. su un registrar italiano)
- [ ] Vercel → Domains → aggiungi dominio e imposta i DNS indicati
- [ ] Aggiornare `NEXT_PUBLIC_SITE_URL`, il Site URL di Supabase e le restrizioni della chiave Google

## Manutenzione
- [ ] Backup mensile con `npm run backup` (copia la cartella `backups/` al sicuro)
- [ ] Se il sito non viene aperto per 7 giorni, Supabase Free mette il progetto in pausa: riattivalo dal pannello (con eventi regolari non succede)
