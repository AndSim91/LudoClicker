# LudoClicker

*Un incremental game dell'Ordine delle Onde*

Incremental game per browser, basato sul [Game Design Document](./GAME_DESIGN_DOCUMENT.md), che racconta cosa vuol dire far crescere una scuola di LudoSport: dalla prima email d'invito fino a una rete di scuole con i più grandi campioni della storia.

È un omaggio a LudoSport, un gesto d'amore per lo sport e per la sua comunità: lo ha fatto un iscritto che si prende un po' in giro, per far conoscere il mondo LudoSport dentro e fuori le sue mura.

La veste del gioco è la **Modalità Onde**. Con **F9** il gioco si traveste da Outlook per Windows (**Modalità Outlook**), così si può continuare a giocare anche quando qualcuno guarda lo schermo.

## Avvio

```bash
npm install
npm run dev
```

## Trailer verticale

Nella [pagina Admin](https://ludo-clicker.vercel.app/?admin=true) usa **Genera ed esporta il trailer**
per scaricare l'ultimo trailer pubblicato. Il browser unisce video e musica al clic.
Le build del gioco, anche su Vercel, copiano le tracce già pronte da `public/trailer/`.
Per aggiornare il trailer online esegui `npm run trailer:publish` e includi tutte le
modifiche a `public/trailer/` nel commit da pubblicare.

Con `npm run dev` il progetto controlla l'anteprima locale all'avvio e dopo i salvataggi.
Quando cambiano le scene usate nella V11 o le loro risorse, genera un nuovo
[`LudoClicker-trailer-9x16-45s.mp4`](./outputs/trailer/LudoClicker-trailer-9x16-45s.mp4).
Per forzare l'esportazione usa `npm run trailer`.
La [guida del generatore](./scripts/trailer/README.md) descrive i font necessari,
le riprese e le opzioni di aggiornamento.

## Verifica

```bash
npm test
```

`npm test` esegue in sequenza lint, test unitari Vitest, build TypeScript/Vite e
test end-to-end Playwright su Chromium. Gli scenari browser usano un
salvataggio di gioco deterministico costruito dagli stessi moduli di produzione,
così coprono caricamento, interazioni e persistenza senza dipendere da dati
personali o da un salvataggio locale esistente.

Al primo utilizzo, se Chromium non è già disponibile per la versione installata
di Playwright:

```bash
npx playwright install chromium
```

Il gioco non invia email e non accede a servizi esterni: destinatari, messaggi e progressi sono simulati e salvati esclusivamente in `localStorage`.

### Misurare il finale con il motore

`--cthulhu` cerca ogni mese una squadra di sei che possa superare entrambe
le soglie con tutti i tocchi del sigillo riusciti. Anche i duelli di prova
misurano questo potenziale massimo.
In `cthulhu.json` distingue la prima squadra sopra le soglie, la prima con
tutti i Segreti e la prima con costellazione completa e fondi sufficienti.
Riporta le vittorie su 64 duelli di prova a parità di squadra, senza alterare
la partita. Un valore `null` indica una condizione mai osservata.

Per valutare il finale all'ottava sede, si può fondare appena possibile le
prime sette volte e restare nell'ottava scuola fino a ottenere squadra,
Segreti e fondi. Il motore mantiene le regole del gioco e non effettua la sfida.
Con `--reputation atleti` confronta Genetica seguita da Formazione con la
distribuzione uniforme, usando gli stessi semi per entrambe le strategie.

```bash
node scripts/motore.mjs --prepara-finale --fondazioni-rapide 7 --scuole 8 --reputation atleti --partite 6 --seme 2 --ore-scuola 7
```

## Funzioni disponibili

- composizione incrementale, priorità dei destinatari e invio automatico delle campagne;
- tre inviti per aprire Eventi, incluso il primo del tutorial. Su schermi stretti «Cartelle» e «Nuovo messaggio» alternano lista e bozza;
- Posta in arrivo con stato letto/non letto;
- Posta inviata cliccabile con stato del funnel;
- shop Upgrade con entrate previste al minuto;
- Eventi con volantinaggio gratuito e dimostrazione programmata;
- conversione contatto → prova → iscritto → quote;
- collaboratori, assegnazioni automatiche, Social e percorso delle Forme;
- maestria dei collaboratori per ruolo, con cinque gradi e notifiche di avanzamento;
- attrezzatura, manutenzione e 85 potenziamenti distribuiti su 10 rami;
- traguardi, eventi narrativi e protezione dalle serie sfortunate;
- pausa completa del gioco durante la chiusura: avanza solo mentre è aperto;
- tornei automatici con classifiche Arena e Stile, qualificazioni e premi;
- fondazione di nuove scuole, reputazione e bonus permanenti di rete;
- finale segreto nei Tornei Open dopo le 25 stelle della costellazione (8 sedi, inclusa la sede madre) e le 24 schede segrete del Ludodex. Sei atleti devono battere Cthulhu in Arena e in Stile. La partita continua in modalità libera;
- salvataggi locali versionati, backup, migrazioni, export/import e reset con doppia conferma.

## Nota sui marchi

Questo progetto è un'opera indipendente e non è affiliato, sponsorizzato o approvato da Microsoft, Outlook, Windows, LudoSport o da altri titolari di marchi eventualmente citati. I riferimenti a LudoSport sono un omaggio allo sport; quelli a Outlook e Windows servono solo al camuffamento della Modalità Outlook; tutti gli indirizzi e i destinatari del gioco sono inventati.
