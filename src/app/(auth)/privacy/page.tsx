import Link from 'next/link';
import { site } from '../../../../config/site';

export const metadata = { title: 'Privacy' };

/** Informativa ex artt. 13-14 GDPR. Fill in the [brackets] with the group's real details before going live. */
export default function Privacy() {
  return (
    <main className="page" style={{ maxWidth: 680, margin: '0 auto' }}>
      <h1 style={{ fontSize: 40, margin: '10px 0 16px' }}>Informativa privacy</h1>
      <div className="stack" style={{ lineHeight: 1.6 }}>
        <p><b>Titolare del trattamento:</b> {site.name}, gruppo informale rappresentato da [nome e cognome della referente], email [indirizzo email del gruppo].</p>
        <p><b>Quali dati:</b> nome, soprannome, email, foto profilo (facoltativa), modello della moto, telefono (facoltativo, visibile solo alle fondatrici), iscrizioni agli eventi con eventuale ospite e preferenze per il pranzo (comprese note su intolleranze, se le scrivi), foto caricate.</p>
        <p><b>Perché:</b> organizzare gli eventi del gruppo e permettere alle socie di iscriversi e condividere le foto. Base giuridica: il tuo consenso e l’adesione al gruppo (art. 6.1.a e 6.1.b GDPR). Le note su intolleranze alimentari sono trattate solo con il tuo consenso esplicito (art. 9.2.a) e sono visibili solo alle fondatrici.</p>
        <p><b>Foto:</b> sono visibili solo alle socie registrate, in un’area privata. Prima del salvataggio vengono ridotte e viene rimossa la posizione GPS. Puoi cancellare le tue foto in ogni momento; per una foto in cui compari caricata da altre, chiedi a una fondatrice di rimuoverla.</p>
        <p><b>Dove:</b> i dati sono conservati su Supabase (database e file, regione UE) e il sito è servito da Vercel. Le mappe usano Google Maps: quando apri una mappa, Google riceve il tuo indirizzo IP. Le email sono inviate tramite [Resend / il servizio scelto]. Non vendiamo né cediamo i dati a nessuno.</p>
        <p><b>Quanto tempo:</b> finché resti nel gruppo. Se elimini l’account, cancelliamo subito profilo, iscrizioni e foto; i backup vengono sovrascritti entro 30 giorni.</p>
        <p><b>I tuoi diritti:</b> accesso, rettifica, cancellazione, portabilità, revoca del consenso, opposizione (artt. 15-22 GDPR). Dal tuo <Link href="/profilo">profilo</Link> puoi scaricare tutti i tuoi dati e cancellare l’account in autonomia. Puoi presentare reclamo al Garante per la protezione dei dati personali (garanteprivacy.it).</p>
        <p><b>Cookie:</b> usiamo solo un cookie tecnico per tenerti collegata e la memoria del browser per il tema chiaro/scuro. Nessun cookie di profilazione o statistica.</p>
        <p className="small muted">Ultimo aggiornamento: [data].</p>
      </div>
    </main>
  );
}
