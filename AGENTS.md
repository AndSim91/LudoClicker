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
