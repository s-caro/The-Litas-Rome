# Litas Rome · il sito

Il sito privato di Litas Rome: un calendario dell'anno con countdown, giri in moto con un costruttore di percorsi su Google Maps, aperilitas, iscrizioni con +1 e pranzo, lista d'attesa, foto, archivio per anno e area fondatrici. È fatto per il telefono e si installa come app.

Tutti i testi del sito sono in **`messages/it.ts`**. Nome, colori, luoghi preferiti e impostazioni dell'anno sono in **`config/site.ts`**.

---

## Indice
1. [Cosa c'è dentro](#1-cosa-cè-dentro)
2. [Tecnologie scelte (e perché)](#2-tecnologie-scelte-e-perché)
3. [Avviare il sito sul tuo computer](#3-avviare-il-sito-sul-tuo-computer)
4. [Pubblicare online, passo per passo](#4-pubblicare-online-passo-per-passo)
5. [Google Maps: chiave, limiti e costi](#5-google-maps-chiave-limiti-e-costi)
6. [Creare la prima fondatrice](#6-creare-la-prima-fondatrice)
7. [Invitare le socie](#7-invitare-le-socie)
8. [Logo, colori e testi](#8-logo-colori-e-testi)
9. [Dati di esempio](#9-dati-di-esempio)
10. [Backup](#10-backup)
11. [Installare il sito sul telefono](#11-installare-il-sito-sul-telefono)
12. [Sicurezza e privacy](#12-sicurezza-e-privacy)
13. [Test](#13-test)
14. [Struttura delle cartelle](#14-struttura-delle-cartelle)

La lista delle cose da fare a mano (account, chiavi, dominio) è in **[CHECKLIST.md](CHECKLIST.md)**.

---

## 1. Cosa c'è dentro

| Area | Cosa fa |
|---|---|
| **Accesso** | Gruppo privato: ci si registra con un **codice invito**, oppure si chiede di entrare e una fondatrice approva. Si accede con email e password o con un link via email. C'è il recupero password. |
| **Home** | Logo, poi il **countdown animato** (compare esattamente 7 giorni prima del prossimo evento; prima c'è una scheda tranquilla) e il **calendario dell'anno** (vista mese sul telefono, vista anno) con icone e colori diversi per giri e aperilitas. |
| **Giri** | Costruttore con tappe: ricerca luoghi Google, tipo di tappa (passaggio, caffè, foto, pranzo), orario e nota, trascinamento o frecce ↑/↓, mappa e km/tempo che si aggiornano dal vivo, "evita autostrade", anteprima, bozza o pubblicato. |
| **Link Google Maps** | Creati in automatico nel formato ufficiale. Sul telefono Google accetta **max 3 tappe intermedie** per link, quindi i giri lunghi vengono divisi in **Parte 1, Parte 2…** consecutive, con la spiegazione sulla pagina. |
| **Aperilitas** | Locale scelto con la ricerca Google: nome, indirizzo, mappa e "Apri in Maps". |
| **Iscrizioni** | Per sé o **+1** (nome ospite), **pranzo** sì/no (anche per l'ospite) con note, modifica/cancellazione fino alla scadenza, **lista d'attesa** con promozione automatica ed email. |
| **Fondatrici** | Totali (persone, ospiti, pranzi), export **CSV** e stampa, rimozione dalla lista, chiusura/annullamento eventi, moderazione foto, gestione socie (approva, rendi fondatrice, disattiva), codici invito. |
| **Foto** | Caricamento multiplo dal telefono, solo per chi ha partecipato. Le foto vengono **ridotte e compresse, con miniature, e senza dati GPS (EXIF)**. Galleria con lightbox, nome di chi ha caricato, download. Ognuna cancella le sue, le fondatrici tutte. |
| **Archivio** | Per anno: galleria dei giri (copertina, data, mini-mappa, km, icone delle tappe, partecipanti), poi gli altri eventi e il riepilogo (eventi, km, presenze, le più presenti, le tappe più amate) con piccoli grafici. |
| **Extra** | Aggiungi al calendario (.ics), condividi su WhatsApp, email (nuovo evento, posto liberato, annullamento, promemoria il giorno prima), stato "concluso" con il grazie e l'invito a caricare foto, export **GPX**, meteo del giorno (Open-Meteo, gratis). Nessuna posizione in tempo reale. |
| **App** | PWA installabile, tema scuro, le ultime pagine aperte restano leggibili offline. |

## 2. Tecnologie scelte (e perché)

Confronto delle opzioni più semplici per dati condivisi, account e foto:

| Opzione | Costo per un piccolo gruppo | Facilità per chi non fa devops | Account e permessi | Foto | Note |
|---|---|---|---|---|---|
| **Next.js + Supabase + Vercel** ✅ | **0 €** (piani gratuiti) | Alta: tutto da pannelli web, deploy con un push su GitHub | Inclusi (email, link magico), permessi nel database (RLS) | Storage incluso (1 GB gratis) | **Scelta.** Un solo fornitore per database, login e file, con regione UE. |
| SvelteKit + Supabase + Vercel | 0 € | Alta | Come sopra | Come sopra | Equivalente; Next.js ha più documentazione ed esempi. |
| Next.js + Firebase | 0 € fino a soglie basse | Media | Inclusi | Inclusi | Database non relazionale: liste d'attesa e statistiche sono più scomode. Lo Storage ora richiede il piano a consumo. |
| WordPress + plugin eventi | 5–15 €/mese di hosting | Media | Plugin vari | Sì | Il costruttore di giri e le regole di iscrizione andrebbero comunque scritti a mano, e gli aggiornamenti dei plugin vanno seguiti. |
| VPS (Hetzner ecc.) + Postgres | 4–6 €/mese | Bassa: server da mantenere | Da fare | Da fare | Più controllo, ma ci sono aggiornamenti e backup da gestire. |

**Limiti gratuiti che contano** (Supabase Free): 500 MB di database, **1 GB di file** (circa 4.000–5.000 foto a 2048 px), 50.000 utenti. I progetti gratuiti si **mettono in pausa dopo 7 giorni senza visite** (si riattivano dal pannello). Se il gruppo cresce, il piano Pro costa 25 $/mese. Vercel Hobby è gratuito per uso non commerciale.

## 3. Avviare il sito sul tuo computer

Requisiti: [Node.js 20+](https://nodejs.org) e, per il database locale, [Docker Desktop](https://www.docker.com/products/docker-desktop/).

```bash
npm install
npx supabase start          # avvia database, login e file in locale (la prima volta scarica qualche immagine)
cp .env.example .env.local  # poi incolla i valori stampati da "supabase start" (API URL, anon key, service_role key)
npm run seed                # dati di esempio
npm run dev                 # apri http://localhost:3000
```

Accedi con `fondatrice@esempio.litas` / `EsempioLitas2026!`. Le email di prova si leggono su http://127.0.0.1:54324.

Senza `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` il sito funziona lo stesso: le mappe diventano un disegno semplice e la ricerca luoghi diventa un campo di testo.

## 4. Pubblicare online, passo per passo

### 4.1 Supabase (database, login, foto)
1. Crea un account su [supabase.com](https://supabase.com), poi **New project**. Regione: **Central EU (Frankfurt)**. Salva la password del database in un posto sicuro.
2. **SQL Editor → New query**: incolla tutto il contenuto di `supabase/migrations/0001_init.sql` e premi **Run**. Crea tabelle, permessi, regole delle iscrizioni e lo spazio per le foto.
3. In alto premi **Connect**: copia il **Project URL** (`https://xxxx.supabase.co`). Poi **Project Settings → API Keys**: copia la **Publishable key** (`sb_publishable_…`) e la **Secret key** (`sb_secret_…`, segreta: premi l'occhio per vederla). Le vecchie chiavi anon/service_role funzionano ancora fino al 2027.
4. **Authentication → URL Configuration**: *Site URL* = l'indirizzo del sito (es. `https://litasroma.vercel.app`). In *Redirect URLs* aggiungi `https://TUO-SITO/auth/callback`.
5. **Authentication → Sign In / Providers → Email**: lascia attivo "Confirm email".
6. **Authentication → Emails → Templates** (si possono modificare solo dopo aver collegato un SMTP, punto 7): così i link funzionano anche se aperti da un'app di posta diversa dal browser. Finché non lo fai, i template predefiniti funzionano lo stesso. Sostituisci il link nei template:
   - *Confirm signup*: `{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=email&next=/in-attesa`
   - *Magic Link*: `{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=magiclink`
   - *Reset Password*: `{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=recovery`

   Puoi anche tradurre i testi in italiano.
7. (**Necessario prima di invitare le socie**) **Authentication → Emails → SMTP Settings**: il mittente di Supabase invia poche email l'ora e solo ai membri del team Supabase. Con Resend: host `smtp.resend.com`, porta `465`, utente `resend`, password = API key. Collega lo stesso servizio usato per le notifiche (es. Resend, sezione 4.3).

### 4.2 Vercel (il sito)
1. Crea un account su [vercel.com](https://vercel.com) entrando con GitHub.
2. **Add New → Project** e scegli il repository `The-Litas-Rome`.
3. In **Environment Variables** inserisci le variabili di `.env.example`:

   | Nome | Valore |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | Project URL di Supabase |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key (`sb_publishable_…`) |
   | `SUPABASE_SECRET_KEY` | Secret key (`sb_secret_…`, **segreta**) |
   | `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | chiave Google (sezione 5) |
   | `NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID` | Map ID (sezione 5) |
   | `NEXT_PUBLIC_SITE_URL` | `https://TUO-SITO` (senza barra finale) |
   | `RESEND_API_KEY` / `EMAIL_FROM` | facoltativi, per le email |
   | `CRON_SECRET` | una stringa casuale lunga (es. da un generatore di password) |
4. **Deploy**. Dopo un paio di minuti il sito è online. Ogni push sul ramo principale lo aggiorna da solo.
5. Il promemoria giornaliero (`vercel.json`, ore 18 italiane) parte da solo e usa `CRON_SECRET`.
6. **Dominio tuo** (facoltativo): Vercel → Project → **Domains** → aggiungi `litasroma.it` e segui le istruzioni DNS. Poi aggiorna `NEXT_PUBLIC_SITE_URL`, il *Site URL* di Supabase e le restrizioni della chiave Google.

### 4.3 Email di notifica (facoltativo)
Su [resend.com](https://resend.com) (gratis fino a 3.000 email/mese) verifica il tuo dominio, crea una API key e mettila in `RESEND_API_KEY`. `EMAIL_FROM` diventa per esempio `Litas Rome <ciao@litasroma.it>`. Senza chiave, il sito funziona e le email finiscono solo nel log.

## 5. Google Maps: chiave, limiti e costi

Il sito usa le versioni **attuali** delle API:
- **Maps JavaScript API** (canale `weekly`, caricamento asincrono) per le mappe, con **Advanced Markers**;
- **Places API (New)** tramite il widget `PlaceAutocompleteElement` per cercare luoghi e tappe;
- **Routes API** tramite la classe `Route.computeRoutes` per km e tempo (il vecchio *Directions Service* ora è "legacy");
- **Maps URLs** (`https://www.google.com/maps/dir/?api=1&…`) per i link di navigazione. Sono gratuiti e non usano la chiave.

### 5.1 Creare la chiave
1. Vai su [console.cloud.google.com](https://console.cloud.google.com) e crea un progetto (es. "litas-rome").
2. **Billing**: collega un metodo di pagamento. Serve per usare le API, anche se resti nella quota gratuita.
3. **APIs & Services → Library**: attiva **Maps JavaScript API**, **Places API (New)** e **Routes API**.
4. **APIs & Services → Credentials → Create credentials → API key**.
5. Apri la chiave e imposta le restrizioni:
   - **Application restrictions → Websites**: `https://TUO-SITO/*` (e `http://localhost:3000/*` per provare in locale; toglilo dopo).
   - **API restrictions → Restrict key**: seleziona solo le 3 API qui sopra.
6. **Map ID** (serve per i segnaposto colorati): **Google Maps Platform → Map management → Create map ID**, tipo *JavaScript*, *Vector*. Metti l'ID in `NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID`.

La chiave è "pubblica" per natura (il browser deve vederla), ma le restrizioni impediscono a chiunque altro di usarla.

### 5.2 Mettere un tetto alla spesa
1. **Billing → Budgets & alerts → Create budget**: importo **5 €**, avvisi al 50%, 90% e 100%. Ricevi un'email se succede qualcosa di strano.
2. **APIs & Services → (ogni API) → Quotas**: abbassa i limiti giornalieri. Per esempio *Routes API: Compute Routes* 300/giorno, *Places API (New): Autocomplete* 1.000/giorno, *Maps JavaScript API: Map loads* 2.000/giorno. Oltre il limite le mappe smettono di funzionare per quel giorno, ma non paghi.

### 5.3 Stima dei costi
Dal marzo 2025 Google dà una quota gratuita **mensile per ogni API**: 10.000 caricamenti di mappa, 10.000 richieste di autocompletamento e 10.000 calcoli di percorso (livello *Essentials*).

Per un gruppo di 30 socie, con 3–4 eventi al mese:
- **Mappe**: ~30 socie × 4 eventi × 3 aperture ≈ **400 caricamenti/mese**.
- **Ricerca luoghi**: ~10 tappe × 4 eventi × 10 lettere ≈ **400 richieste/mese**.
- **Percorsi**: ricalcolati solo mentre una fondatrice modifica un giro. Le socie leggono il percorso salvato, quindi sono ≈ **100–200 al mese**.

**Totale previsto: 0 €/mese**, con un margine di oltre 20 volte prima di pagare qualcosa.

### 5.4 Alternativa senza fatturazione
Se preferisci non attivare la fatturazione, il codice è pronto per un'alternativa gratuita (OpenStreetMap + Leaflet, ricerca con Nominatim/Photon, percorsi con OpenRouteService): basta sostituire i 3 file in `src/components/maps/`. Hai scelto Google, quindi non è attiva.

## 6. Creare la prima fondatrice

Dal tuo computer, con `.env.local` che punta al progetto Supabase online:

```bash
npm run create-founder -- tua@email.it "Nome Cognome"
```

Riceverai un'email per scegliere la password. In alternativa aggiungi la password come terzo argomento. Da lì in poi, le altre fondatrici si nominano dal sito: **Admin → Socie → Rendi fondatrice**.

## 7. Invitare le socie

**Admin → Socie → Crea codice invito**. Puoi scegliere quante persone possono usarlo e una scadenza. Poi **WhatsApp** o **Copia invito** inviano un messaggio con il link `…/registrati?codice=LITAS-XXXXXX`. Chi si registra con il codice entra subito, dopo aver confermato l'email. Chi si registra senza codice resta "in attesa" finché una fondatrice non preme **Approva**.

## 8. Logo, colori e testi

- **Logo**: in `public/brand/` ci sono `logo.png` (nero, per sfondi chiari) e `logo-white.png` (chiaro, per il tema scuro e l'intestazione nera). Sostituiscili tenendo gli stessi nomi. Le icone dell'app sono in `public/icons/` (192, 512, maskable 512, apple-touch 180).
- **Colori**: in `config/site.ts` e, per i dettagli, in cima a `src/app/globals.css` (variabili `--red`, `--plum`, `--coffee`, `--photo`, `--lunch`).
- **Testi**: tutti in `messages/it.ts`.
- **Informativa privacy**: `src/app/(auth)/privacy/page.tsx`. Completa le parti tra [parentesi quadre] prima di andare online.
- Rose, banner "ROMA" e icone sono disegni originali in `public/icons.svg`. Il logo ufficiale non è stato modificato.

## 9. Dati di esempio

```bash
npm run seed          # crea 6 account @esempio.litas, 1 richiesta in attesa, 1 invito, 5 eventi (2 futuri, 3 passati) con foto finte
npm run seed:remove   # cancella tutto ciò che è di esempio (account, eventi, iscrizioni, foto)
```

Gli eventi di esempio sono marcati con l'etichetta arancione **Esempio**.

### Archivio reale (eventi passati)

Gli eventi veri già fatti (per esempio dai messaggi del gruppo WhatsApp) si caricano da un file JSON:

```bash
npm run archivio -- data/archivio-2026.json          # crea o aggiorna gli eventi (si può rilanciare)
npm run archivio:remove -- data/archivio-2026.json   # li toglie
```

- Il formato è in `data/archivio.esempio.json`. Ogni evento ha un `id` fisso: rilanciare l'import sostituisce quegli eventi, senza duplicati.
- **I file `data/*.json` non vanno su GitHub** (sono in `.gitignore`): contengono i nomi delle socie e il repository è pubblico.
- Per ogni persona nel file viene creato un account segnaposto `nome@storico.litas`: non può accedere, non riceve email e non ha il consenso foto. Serve solo a mostrare chi c'era.
- Le distanze sono stimate. Con la chiave Google Maps, apri il giro in Admin e salvalo per calcolare il percorso vero.

## 10. Backup

- **Automatico**: Supabase Free non fa backup scaricabili. Il piano Pro li fa ogni giorno.
- **Manuale (consigliato una volta al mese)**: `npm run backup` salva in `backups/<data>/` tutte le tabelle in JSON e tutte le foto (`npm run backup -- --data` per i soli dati). Copia la cartella su un disco o un cloud.
- **Database completo** (per esperte): Supabase → Project Settings → Database → connection string, poi `pg_dump`.

## 11. Installare il sito sul telefono

- **iPhone (Safari)**: apri il sito, tocca **Condividi** (quadrato con freccia) → **Aggiungi alla schermata Home** → **Aggiungi**.
- **Android (Chrome)**: apri il sito, menu **⋮** → **Installa app** (o "Aggiungi a schermata Home").

L'app si apre a schermo intero. Le ultime pagine viste (home, eventi, calendario, archivio) restano leggibili anche senza rete.

## 12. Sicurezza e privacy

- **Permessi controllati due volte**: sul server, ogni pagina e azione verifica il ruolo (`src/lib/auth.ts`), e il **database** applica le stesse regole con Row Level Security (`supabase/migrations/0001_init.sql`). Una socia non può usare azioni da fondatrice né toccare iscrizioni o foto di altre, anche chiamando direttamente le API.
- Le iscrizioni passano da funzioni del database **atomiche**: due persone che prendono l'ultimo posto nello stesso istante non superano il massimo.
- Password gestite da Supabase Auth (hash bcrypt) o link magico. Cookie `httpOnly`, `secure`, `SameSite=Lax`.
- **CSRF**: le Server Actions di Next.js verificano l'origine, e la rotta di upload la controlla esplicitamente. **XSS**: React fa l'escape di tutto, più una Content-Security-Policy stretta (`next.config.ts`).
- Input validati con **zod**. **Limite di tentativi** su login, registrazione e upload.
- Nessun segreto nel browser: la `service_role` key è usata solo sul server.
- **GDPR**: informativa, consenso privacy alla registrazione, consenso foto nel profilo, dati minimi (telefono facoltativo e visibile solo alle fondatrici, note visibili solo alle fondatrici), **"Scarica i miei dati"** ed **"Elimina il mio account"** (cancella anche le foto), foto senza GPS, sito non indicizzato dai motori di ricerca.

## 13. Test

```bash
npm test
```

60 test sulla logica che conta:
- **Permessi** (`tests/permissions.test.ts`): ruoli, bozze, account in attesa o disattivati, profili, iscrizioni, foto, inviti, limite di tentativi. Girano sul vero schema SQL in un Postgres in memoria (PGlite).
- **Iscrizioni** (`tests/signups.test.ts`): +1, pranzo, massimo, lista d'attesa in ordine rigoroso, promozione, scadenza.
- **Link Google Maps** (`tests/maps-links.test.ts`): divisione in parti, ordine e tipi delle tappe, formato URL, lunghezza massima.
- **Countdown** (`tests/countdown.test.ts`): esattamente da 7 giorni prima, anche col cambio dell'ora legale.
- **Archivio** (`tests/archive.test.ts`): anno nel fuso di Roma, riepilogo.
- **Foto ed export** (`tests/photos-exports.test.ts`): tipi, dimensioni, numero, **rimozione GPS verificata**, CSV, .ics, GPX.

## 14. Struttura delle cartelle

```
config/site.ts                ← nome, colori, luoghi, anno, limiti foto e link Maps
messages/it.ts                ← tutti i testi
supabase/migrations/          ← database, permessi, regole iscrizioni
scripts/                      ← create-founder, seed, backup
public/brand/                 ← logo ufficiale
public/icons.svg              ← icone e decorazioni originali
src/app/(auth)/               ← accesso, registrazione, password, privacy
src/app/(app)/                ← pagine riservate (home, eventi, archivio, foto, profilo, admin)
src/app/api/                  ← upload foto, .ics, GPX, CSV, export dati, cron
src/components/               ← componenti (calendario, countdown, editor giri, galleria…)
src/components/maps/          ← Google Maps (caricamento, mappa, ricerca luoghi)
src/lib/                      ← logica: link Maps, countdown, archivio, date, export, permessi
tests/                        ← test
```
