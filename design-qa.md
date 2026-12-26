# Design QA — Box SIS collaboratore

- Source visual truth: `C:/Users/Legend/AppData/Local/Temp/codex-clipboard-210bbb30-eb84-454c-9cd8-88f0bd0848d1.png`
- Source dimensions: 336 × 179 px
- Implementation screenshot: unavailable
- Intended viewport: desktop, collapsed SIS card inside the collaborator identity column
- Density normalization: not applicable; implementation capture unavailable
- State: SIS unlocked, Technician course card collapsed

## Full-view comparison evidence

Blocked. The source screenshot is available in the conversation, but the in-app browser could not start because the Windows sandbox returned `CryptUnprotectData failed: 2148073483`. No same-state implementation screenshot could be captured.

## Focused region comparison evidence

Blocked for the same reason. The target region is the Form logo strip followed by the collapsed SIS card.

## Findings and fixes

- [P2] The `SIS` badge text inherited the collaborator text color and had insufficient contrast. Fixed with an explicit white foreground on `.collaborator-copy .technician-course-badge`.
- [P2] The collapsed SIS card shrank to the content width. Fixed by allowing `.collaborator-copy` to fill the remaining identity-column space and setting `.technician-course-control` to `width: 100%`.
- [P2] The course card was previously placed in the assignment controls. Fixed by rendering it immediately after the collaborator's Form logo strip.

## Comparison history

1. Source evidence showed dark `SIS` text and a narrow collapsed card.
2. CSS and component placement fixes were applied.
3. Post-fix visual comparison could not run because browser capture is unavailable.

## Automated verification

- People view tests: 39 passed.
- Targeted ESLint: passed.
- `git diff --check`: passed.

final result: blocked

## Jukebox delle Onde e Negozio musicale · 17 dicembre 2026

### Riferimenti e schermate

Concept 1 del negozio e tendina approvata, entrambi 1672 × 941 px.
Confronto nel browser a 1280 × 720 px, ridimensionando i riferimenti in
proporzione. Le due schermate intere sono state confrontate con le rispettive
viste del gioco nella stessa sessione. Le risorse della partita e il mese
variano con il tempo di gioco.

- Negozio in modalità Onde, con il ramo Attrezzatura sopra l'offerta.
  Il nodo è il secondo, dopo Fornitore ufficiale, come richiesto dopo il
  primo concept. La versione distribuita mostra copertina e scaletta vuota.
- Lettore sopra la mail di benvenuto, a 1:24 di 3:42, volume al 40% e tre
  elementi in coda. Per ricreare questo stato e provare gli acquisti è stato
  usato un catalogo temporaneo con audio silenzioso, esterno al gioco.

### Prima verifica e correzioni

- **P2** La tendina copriva il margine del messaggio. Centrata la nota tra
  entrate e spade, allineati il puntatore e la copertina. Ripresi il motivo
  delle onde, i colori delle barre e le distanze fra i comandi.
- **P2** La quarta riga dell'album era parzialmente tagliata a 720 px.
  Ridotti gli spazi nella testata, allineato il richiamo del riquadro al
  Jukebox e reso esplicito lo stato del catalogo vuoto.
- **P2** Il trascinamento poteva fermarsi dopo una riga. Ora è la lista a
  seguire il puntatore. Verificati anche i movimenti da tastiera.
- **P2** A 1151 px i contatori della barra potevano perdere cifre. Nelle
  finestre intermedie valori ed etichette sono disposti su due righe.

### Seconda verifica

La tendina è larga 366 px e resta a sinistra del messaggio a 1280 px.
Sono visibili la copertina, i comandi, le tre righe e il collegamento al
negozio. Controllati anche una coda di 11 brani, il passaggio a Outlook
con F9 e il ritorno al volume precedente. Nel negozio sono visibili quattro
righe complete a 720 px di altezza. Verificato il passaggio da quattro a
dodici brani posseduti con il pagamento del solo residuo.

Controllate le barre a 1030, 1151 e 1280 px. A 390 × 844 px il negozio
dispone le sezioni in verticale, il ramo scorre al suo interno e la tendina
vuota resta nella finestra. Nessun errore nella console delle due sessioni.
Resta da ascoltare il primo album quando saranno disponibili le registrazioni.

### Acquisto dalla finestra del potenziamento

Verificato a 1280 × 720 px con una nuova partita locale. Il Jukebox resta
da scoprire fino all'acquisto di Fornitore ufficiale. Con spazio sufficiente
sotto il nodo, un clic diretto ha aperto la finestra standard 10 px più in
basso senza spostare la pagina. La scheda Negozio musicale e la nota sono
comparse soltanto dopo l'acquisto da 2.500 €. La pagina è rimasta su
Potenziamenti fino al clic sulla nuova scheda.

final result: passed

## Mini player senza bordo · 17 dicembre 2026

Confrontato il concept 2 senza bordo con la barra del gioco a 1280 × 720 px
in tema Onde. Il riferimento è un ingrandimento della barra. Alla scala
di gioco l'altezza resta di 45 px. Fra fondi e spade compaiono la nota
dorata, il titolo bianco, l'avanzamento turchese e i comandi direttamente
sullo sfondo blu. Nessuna cornice o ombra attorno al lettore.

Al primo controllo il titolo spariva a 1400 px. Riducendo lo spazio per
i contatori e la lama, «The Quiet Law» ora si legge per intero a 1280 e
1400 px. Le icone di cambio brano e pausa sono state ridimensionate per
rispettare le proporzioni del concept. Verificate larghezze da 320 a
1600 px. Sotto 1240 px il lettore usa lo spazio a sinistra. Quando la
barra si restringe, restano accessibili la nota e il comando centrale.

In una partita locale la nota ha aperto la tendina anche a lettore
attivo. Verificati avanzamento, brano successivo e precedente, pausa,
ripresa, muto e ripristino del volume. La tendina è rimasta allineata
alla nota. Nessun errore o avviso nella console durante la prova.

final result: passed

## Mini player a riposo e volume · 17 dicembre 2026

La nota usa ora il disegno originale anche durante l'ascolto. La barra
senza bordo può usare fino a 325 px anziché 260. Controllate le larghezze
320, 390, 570, 1151, 1280, 1440 e 1830 px. In pausa restano la nota,
il titolo e Play. Negli spazi minimi il titolo lascia posto ai comandi.

Verificati apertura del cursore sull'altoparlante, passaggio del mouse
al cursore, regolazione da tastiera, percentuale e chiusura all'uscita.
Nella partita locale «The First Note» è ripartita da 14 secondi dopo la
ricarica e il primo clic richiesto dal browser. Alla seconda ricarica
è rimasta in pausa al secondo 19 fino a Play. Console senza errori.

final result: passed
---

# Pagella e Report annuale · proposta 1 · 17 dicembre 2026

**Riferimento e confronto**

- Concept approvato di 1182 × 1330 pixel. Le due viste sovrapposte corrispondono ciascuna a 1182 × 665 pixel. Confronto a scala naturale, un pixel per punto CSS, senza ritagli né ridimensionamento delle schermate.
- Pagella di luglio e Report annuale. Il confronto finale ha riunito il riferimento completo ed entrambe le catture nello stesso passaggio. Per stemma, trofeo, voti, grafici e comandi inferiori è bastata la vista a dimensione nativa.
- Componenti effettivi del gioco aperti su Scuola, con dati locali di esempio. Anno 3 con 30 prove annullate e confronto con l’anno 2. Anno 4 da settembre a maggio con 152 nuovi iscritti. Tema scuro, interruttore attivo e dettagli chiusi. Nessun salvataggio personale caricato.
- Verifiche complementari a 1280 × 720, 1024 × 640, 820 × 680, 390 × 844 e 320 × 680. Pagella su telefono, report su telefono, tema chiaro senza storico.

**Riscontri e correzioni**

- [P2 risolto] Nelle prime prove di pagella e report i valori avevano quasi lo stesso peso dei titoli. Le etichette ora usano Barlow 400 e i titoli Barlow 700 con un carattere dedicato alle due viste. Ripiego sul carattere di sistema. A 1182 pixel il corpo misura circa 18 pixel, con interlinea 1,25 e spaziatura normale. Titoli e cifre si distinguono senza troncamenti. La resa dei contorni dipende dall’antialiasing del browser.
- [P2 risolto] Su telefono la prima colonna del confronto era più stretta della seconda. Ora le due misure hanno lo stesso spazio sotto ogni materia. A 390 × 844 le due viste iniziali dell’esempio entrano senza scorrere. Sulle finestre più piccole scorre il contenuto centrale. I comandi restano visibili.
- [P2 risolto] Nel tema chiaro lo stemma bianco perdeva contrasto. Ora ha un fondo blu e l’interruttore attivo usa il blu del tema. Nel tema scuro il fondo è blu petrolio, i grafici turchesi e l’azione principale dorata. Le lettere dei voti, i valori sulle barre e il bordo del mese corrente completano gli stati a colori.
- [P2 risolto] A 665 pixel di altezza il piano archiviato finiva sotto la parte visibile. Il pulsante nella barra inferiore apre il riepilogo del piano con spesa e prestito iniziale in testa. Le righe espanse della pagella scorrono in vista.
- Cornice, raggio di 10 pixel, margini, intervalli di circa 16 pixel e due pannelli affiancati riprendono il riferimento. L’ombra interna distingue il pulsante principale. Lo stemma del gioco, la medaglia e le onde in WebP risultano nitidi, con trasparenza pulita. Le icone funzionali sono di Lucide.
- La dicitura «Pianifica il nuovo anno» è riservata alla pagella di luglio. «Ultima pagella» consente la sola lettura. I valori mostrati sono quelli del gioco. Le percentuali delle fonti riguardano chi è arrivato nell’anno e restano vuote quando lo storico è insufficiente.

**Controlli completati**

1. Confrontate la Pianificazione prima e dopo a 1280 × 720. Stesse sezioni, mappa delle Forme, spade, upgrade, fondi, previsioni e conferma. In browser, una spada e un upgrade restano in bozza tornando alla pagella. Il test di interfaccia verifica lo stesso percorso con un corso istruttori.
2. Verificati schede, materie, aiuto, riepilogo, ritorno alla pagella, chiusura dal pulsante e da Esc, ritorno del focus al pulsante in Scuola. Nessun errore nella console delle due anteprime finali. La Pianificazione conserva la conferma esplicita.
3. Controllato il passaggio agosto–settembre. Due iscrizioni complessive e una su un nuovo contatto Social. Verificati anche la mancanza di tornei e i confronti incompleti.
4. Superati 31 test in cinque file relativi a interfaccia, pagella, pianificazione, storico e tempi di gioco. Superati i controlli ESLint sui file interessati e TypeScript sull’applicazione.

**Questioni aperte e rifiniture**

Nessun problema bloccante. La verifica riguarda scenari locali con dati simulati. Il percorso completo di una partita con tutorial non è stato riprodotto. I salvataggi precedenti possono non contenere i numeri del confronto. Il testo originale resta nei dettagli.

[P3] Le curve decorative, la forma di alcune icone e la luminosità dello sfondo differiscono leggermente dall’illustrazione. La freccia aggiunta sul trofeo segnala che si possono leggere le altre menzioni.

final result: passed

## Tornei · Panoramica del circuito

**Confronto del 18 dicembre 2026**

- La proposta approvata mostra le quattro tappe della stagione, un riepilogo della gara selezionata e la prossima gara della scuola.
- Il confronto nel browser usa la stessa partita simulata prima e dopo le rifiniture.
- Immagine di riferimento da 1672 × 941 pixel ridotta a 1280 × 720, finestra del gioco da 1280 × 720 pixel CSS a densità 1. Luglio dell’anno scolastico 4, Accademico selezionato, nessun qualificato al Nazionale.

**Verifica e correzioni**

1. [P2, risolto] Il primo confronto mostrava la barra della prossima gara circa 16 pixel più in basso del previsto e una barra di scorrimento superflua. Ridotti gli spazi dell’intestazione e affiancato il suggerimento sul Network al titolo quando c’è spazio. Al secondo confronto il riepilogo inizia a circa 466 pixel e la prossima gara a 567. Entrambi sono visibili per intero a 1280 × 720.
2. [P2, risolto] Aprendo l’elenco degli atleti si vedeva solo l’intestazione in fondo alla pagina. La vista ora scorre fino al riquadro aperto. Le acquisizioni di dettaglio mostrano i primi cinque atleti e la media, oppure il resoconto esteso con le due discipline, i vincitori, le qualificazioni e i premi.
3. La linea continua verde acqua collega le tappe raggiunte, la selezione è dorata e le tappe successive usano la linea tratteggiata. Le diciture distinguono la gara saltata a giugno dall’esclusione per novembre. Il titolo in Barlow e i nomi delle tappe restano leggibili. La data indica la fine del mese. I piazzamenti e gli iscritti dipendono dalla partita.
4. Verificati anche il tema chiaro e le finestre più strette, fino a 390 × 844. Per le colonne più strette di 550 pixel il percorso diventa verticale. Nelle finestre basse si scorre per raggiungere il fondo della pagina.
5. Selezionate le tappe di giugno e novembre, riaperto l’Accademico, verificato il passaggio a Risultati e il ritorno alla Panoramica. Nessun errore nella console della prova. Superati 36 test mirati, ESLint, TypeScript e compilazione Vite.

**Differenze minori**

[P3] Le curve usano il motivo trasparente già presente in `public/assets/annual-waves.webp`. Le icone seguono la libreria del gioco. Le frecce aggiunte distinguono i due riepiloghi espandibili. La verifica ha usato dati di prova e ha lasciato intatta la partita del giocatore.

**Revisione tipografica su richiesta del giocatore**

Il titolo della stagione arrivava a 58 px nelle finestre grandi e superava quello della pagina. Il confronto con Eventi e Risultati ha portato a ripristinare l’intestazione comune e a usare 21 px per la stagione, 15 px per le tappe, 13 px per i testi e 12 px per le date. Le due barre sono più compatte e l’icona del calendario rimane vicina al nome della gara.

Verificati il percorso verticale a 390 × 844, i temi chiaro e scuro a 1280 × 720 e la leggibilità a 1920 × 1080. Nella versione aggiornata le dimensioni dei caratteri rimangono stabili all’aumentare della larghezza. Compilazione Vite superata.

**Risultati nella Panoramica**

Nella partita di prova a luglio della stagione 4, un clic sullo Scolastico o sull’Accademico apre i risultati sotto le tappe. Verificati la sostituzione del torneo, la chiusura con il secondo clic e il pulsante «Apri risultati». Il Nazionale saltato mostra il motivo della mancata partecipazione. La scheda Risultati conserva lo storico.

Su desktop a 1280 × 720 i gironi e il tabellone sono affiancati. Sotto il podio, «Vedi qualificati» mostra chi ha ottenuto i posti e distingue gli atleti della scuola. A 390 × 844, la classifica di ogni girone mostra vittorie, punti, stile ed esito senza scorrimento laterale. Il tabellone scorre nel suo riquadro. Superati i 36 test mirati.

**Guarda la finale**

Nella stessa partita, lo Scolastico permette di vedere la finale e l’Accademico non ha finalisti della scuola. Verificati il pulsante oro in modalità Onde, quello blu nel tema chiaro e la disposizione a tutta larghezza sul telefono. Alla chiusura del duello restano aperti i risultati dello Scolastico.

final result: passed

## Scuola mobile — Fondi e livelli dei collaboratori

Riferimento approvato in `generated_images/01a2b473-d5d9-7ee3-9d04-723d9e3d27f8/exec-b4e22ce2-4c64-4f53-aa20-ff80d5b8db4e.png` (916 × 1717 px). Cattura del browser di prova su `/side-by-side` a 792 × 731 px e densità 1×. A sinistra il riferimento ridimensionato a 390 × 731, a destra il gioco a 390 × 731. La partita di prova a luglio ha 9,5 Mln €, una stima di 820K €/mese e 66 collaboratori distribuiti come nel concept.

La schermata intera e i ritagli della barra e dei settori mostrano il saldo oro accanto al portafoglio, la stima turchese sotto il saldo e le cinque celle in una fascia continua. La barra resta alta 48 px. Il saldo usa Titillium Web e la stima usa IBM Plex Sans Condensed a 11 px. La fascia è alta 58 px a 390 px di larghezza. Restano le icone, le scene animate e le schede su due colonne del gioco.

- Al primo controllo gli importi lunghi superavano la colonna a 320 px. La stima ora usa la larghezza della cella sui telefoni stretti e abbrevia le cifre in milioni. Con un saldo di 999,9 Mln € e il lettore musicale attivo, contenuto e pulsante misurano entrambi 82 px. Lo storico si apre toccando Fondi.
- La prima versione lasciava «Livelli» nel tema chiaro. Dopo la correzione, a 320, 360, 371, 390 e 430 px entrambi i temi mostrano Auto accanto al conteggio e i settori senza una riga di comandi aggiuntiva. Nessuno scorrimento orizzontale. A 320 px due tocchi nello stesso posto disattivano e riattivano Auto.
- Verificati l'apertura dei cinque settori con il livello scelto in primo piano e il passaggio di Eventi da 1 a 2 con aggiornamento della distribuzione. Nessun errore nella console del confronto finale.
- Su desktop restano il pulsante Livelli e lo stesso totale mensile. A 1920 px la barra è leggibile. A 1440 px, con il lettore e tutte le risorse attive, saldo e stima possono sovrapporsi già nella versione precedente. La modifica riguarda solo il telefono.

final result: passed
