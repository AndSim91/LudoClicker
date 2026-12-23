# Trailer verticale di LudoClicker

Il generatore usa la regia della V11 e riprende le scene del gioco in un browser
isolato, con una scuola di esempio. Non legge né scrive i salvataggi dei giocatori.
Il risultato è un MP4 verticale da 45 secondi, 1080 × 1920 a 25 fotogrammi al secondo.

## Primo avvio

1. Dalla radice del progetto esegui `npm install` e `npx playwright install chromium`.
   FFmpeg, il programma che assembla audio e video, è incluso nelle dipendenze di sviluppo.
2. Usa una copia con licenza di Neo Sans Std. Servono i tre file
   `Neo Sans Std Black Italic.otf`, `Neo Sans Std Bold.otf` e `Neo Sans Std Medium.otf`.
   Su Windows vengono cercati anche tra i font installati. In alternativa copiali
   in `.trailer/fonts/` o indica la loro cartella con `LUDO_TRAILER_FONTS`.
   Sono accettati anche i nomi minuscoli con trattini, ad esempio `neo-sans-std-bold.otf`.
3. Esegui `npm run dev`. Segui i messaggi `[trailer]` nel terminale. Troverai il video
   in `outputs/trailer/LudoClicker-trailer-9x16-45s.mp4`.

## Aggiornamenti

Il server di sviluppo controlla anche le modifiche fatte mentre era spento.
Dopo tre secondi senza altri salvataggi in `src/`, `public/` o `scripts/trailer/`
confronta il codice e gli stili compilati per le riprese, le risorse utilizzate
e la regia con l'ultima esportazione. Se coincidono, lascia il video invariato.
Le modifiche agli stili globali condivisi possono richiedere nuove riprese.

Se una scena cambia durante il montaggio, il controllo automatico scarta il video
superato e riparte. Se manca un file o un controllo fallisce, resta disponibile
l'ultimo MP4 valido. Dopo aver corretto il problema, salva la scena o rilancia
l'esportazione. Il file `outputs/trailer/trailer.json` serve al confronto successivo.
I video di lavoro, i dati di confronto e i font locali sono esclusi da Git.

| Comando | Quando usarlo |
| --- | --- |
| `npm run dev` | Lavori al gioco con aggiornamento automatico attivo. |
| `npm run trailer:watch` | Vuoi lo stesso aggiornamento senza avviare il gioco. Usa un solo osservatore alla volta. |
| `npm run trailer` | Vuoi rifare tutte le riprese una volta. |
| `npm run trailer -- --if-changed` | Vuoi controllare una volta se il video è aggiornato. |
| `npm run trailer:publish` | Vuoi preparare le tracce per il prossimo aggiornamento online. |

Per disattivare temporaneamente le riprese avvia il server con `TRAILER_AUTO=0`.
In PowerShell imposta `$env:TRAILER_AUTO='0'` e poi esegui `npm run dev`.
Per ripristinarle rimuovi la variabile con `Remove-Item Env:TRAILER_AUTO` e riavvia il server.

## Aggiornare il trailer online

La build del gioco copia le tracce da `public/trailer/` in `dist/trailer/` anche
quando la cache di Vercel è vuota. Finché non pubblichi nuove tracce, Admin
continua a esportare l'ultimo trailer pubblicato.

1. Con le dipendenze installate e Chromium di Playwright disponibile, esegui
   `npm run trailer:publish`. Per questo comando bastano i titoli già tracciati
   e i caratteri del gioco. Le riprese sono conservate in `outputs/trailer/portable/` e riusate
   se le scene sono invariate.
2. Controlla il risultato con `npm run build` e `npm run preview`. Apri
   `/?admin=true` nell'anteprima e scarica il trailer.
3. Includi nel commit l'intera modifica a `public/trailer/`, compresa la rimozione
   delle vecchie tracce. Il comando prepara i file sul computer. Il sito li riceve
   alla pubblicazione del commit.

## Esportazione da Admin

Apri il gioco con `?admin=true`, scegli **Admin** e premi **Genera ed esporta il trailer**.
Il browser monta le tracce senza ricomprimerle e avvia il download. Se il browser blocca
il salvataggio automatico, usa **Scarica di nuovo**. Con `npm run dev` Admin usa
l'anteprima locale quando disponibile, altrimenti le tracce in `public/trailer/`.

Il browser carica video, audio e strumenti di montaggio solo al clic. Il parametro
Admin rende visibile il comando e non rappresenta una protezione di accesso.
Le tracce sono file pubblici.

Nelle nuove esportazioni portatili i titoli usano i tracciati delle frasi e del
contatore della V11. Le scritte dentro le scene seguono i ruoli definiti in
`src/styles/typography.module.css`. Le riprese locali con i font originali
usano anche i pesi Medium e Bold di Neo Sans Std per le scene.
Se cambi le scritte, le dimensioni o il contatore,
esegui `npm run trailer:titles` con i font originali e includi `media/titoli.json.gz`
nel commit. I file Medium e Bold restano locali.

## Regia V11

- `stage/` usa i componenti del gioco per la sala, l'invio delle email, l'evento
  al porto, le palestre, le lezioni, l'arena, la Lanterna e il leggendario.
  I dati di esempio fissano armi, divise, colori, assenza degli sponsor e vittoria del bastone.
- `timeline.mjs` stabilisce tempi, velocità e crescita fino a 1.000 iscritti.
  `video/` gestisce ritagli verticali, titoli, transizioni ed effetti.
- Il portatile, la Lanterna e il leggendario usano lo stesso logo trasparente
  in `public/assets/ludoclicker-logo.png`. Per aggiornarlo in tutte e tre le
  inquadrature basta sostituire il PNG mantenendo il nome del file.
- `media/atleti.mp4` contiene solo i cinque secondi di sport reale senza audio.
  La musica proviene da `public/assets/audio/a-story-of-ludoclicker.mp3`.
  Il vecchio MP4 della V11 non è necessario.
- Cambiando un disegno o un'animazione condivisa, le nuove riprese lo recepiscono.
  Per aggiungere una scena, cambiare la durata o adattare l'inquadratura dopo una
  modifica strutturale, intervieni sulla regia e verifica il video.

Per verificare sequenza e aggiornamenti esegui
`npm run test:unit -- scripts/trailer/trailer.test.mjs`.
