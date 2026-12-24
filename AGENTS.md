# Istruzioni di lavoro del progetto

## Principi architetturali

- Costruire in moduli piccoli e isolati.
- Mantenere ogni componente riutilizzabile.
- Preferire architetture semplici a soluzioni ingegnose ma complesse.
- Evitare componenti, servizi e moduli monolitici ("God components", "God
  services" e "God modules").
- Progettare fin dall'inizio tenendo conto della scalabilità.
- Considerare sempre la sicurezza e verificare criticamente le soluzioni
  generate dall'AI.

## Dimensioni dei testi

- Prima di aggiungere o modificare testi, misura nel browser almeno due
  elementi equivalenti della stessa schermata e riusane stile e gerarchia.
  Controlla il risultato su desktop e sul telefono più stretto.
- Nelle schede compatte usa le variabili di `src/styles/typography.css`.
  Badge e annotazioni usano `--font-size-caption` (11 px), dati, percentuali
  ed etichette `--font-size-detail` (12 px). I titoli di scheda seguono quelli
  esistenti (16 px su desktop). Mantieni le dimensioni dei comandi e le
  impostazioni di accessibilità.
- A parità di funzione, evidenzia con peso o colore. Evita di ingrandire
  i numeri o di far crescere i caratteri con la larghezza della scheda.
  Se lo spazio è poco, abbrevia l'etichetta o compatta il valore.

## Stabilità dei comandi

- Su tutte le schermate, soprattutto su telefono, mantieni fermi i comandi
  che si possono premere in sequenza. Quando cambiano prezzi, quantità,
  avvisi o azioni disponibili, riserva lo spazio necessario o mostra i
  contenuti variabili dopo i comandi. Un nuovo tocco o clic nello stesso
  punto deve ripetere l'azione o non avere effetto se è disattivata.

## Atleti LudoSport

- Ogni scena usa il motore comune in `src/features/people`. Il profilo
  (`athleteMotion.ts`) determina Forma, divisa e specialità. Per le luci usa
  `athleteEquipment.ts` e `AthleteLights.tsx`.
- Scegli le pose dal vocabolario `POSES` in `athletePoses.ts`. Se manca un
  gesto, aggiungilo lì con un nome legato al movimento e rendilo riutilizzabile
  nelle scene compatibili. Lascia alla scena tempi, inquadratura e scenografia.
- Per i duelli usa `BoutPair` e la geometria condivisa in `src/features/arena`.
  Le scintille seguono l'incrocio delle luci. Le doppie spade alternano le
  mani per atleta e il saberstaff inverte le estremità durante i recuperi.

## Test

- Per impostazione predefinita, limitarsi al controllo minimo sufficiente: test
  unitari del modulo interessato, lint del file/area modificata o una verifica
  manuale essenziale.
- I test approfonditi e i test specifici del flusso di gioco sono eccezioni
  deliberate: eseguirli solo quando stiamo esplicitamente verificando quel
  flusso, quando la modifica lo attraversa in modo sostanziale o quando esiste
  un rischio concreto di regressione.
- Se un controllo ampio è necessario, eseguire prima i controlli rapidi e non
  ripetere inutilmente test già superati.

## Pubblicazione

- Quando l'utente chiede di applicare modifiche al codice, eseguire i controlli
  pertinenti e pubblicare subito con commit e push su `main`, senza chiedere
  una seconda conferma, salvo indicazioni diverse.
- Includere solo le modifiche richieste. Verificare il commit remoto e la
  versione effettivamente online su Vercel. Segnalare eventuali blocchi.
- Prima del push verificare le miniature della LudoWiki sulla versione da
  pubblicare con `node scripts/scene-previews.mjs --if-changed`. Includere
  gli eventuali aggiornamenti generati, perché Vercel non dispone di Chromium.

## Regole di gioco

- Ogni ramo degli Upgrade ha al massimo **10 potenziamenti** visibili
  (decisione del 06/10/2026). Per aggiungerne uno a un ramo pieno bisogna
  prima valutare se integrarlo in un potenziamento esistente oppure eliminarne
  un altro per fargli posto. Il controllo è in `src/content/upgrades.test.ts`.
