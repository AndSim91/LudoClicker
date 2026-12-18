# Scene animate e miniature della LudoWiki

## Dove intervenire

La scena decide tempi, inquadratura e oggetti in primo piano. Il porto, le sale, i personaggi e gli scontri sono condivisi.

| Scene | Fondale ed effetti | Figure e azioni |
| --- | --- | --- |
| Primo giorno | `GenoaSunrise` nella stanza in affitto. La camera muove il panorama dietro gli infissi. | Visuale in prima persona. |
| Palestra, lezioni e saluto dell’Ordine | `GymPanorama`, `RoomBackdrop`, `GymAcademy` e `GymNight`. Le lezioni riutilizzano le quinte della palestra. | `GymActor`, `LessonAthlete`, `AthleteFigure`, `JudgeFigure` e `BoutPair`. |
| Redazione, primo post e officina | `HarborWindow` o `GenoaHarbor` dietro i vetri. Barche, tenda e traghetto conservano i tempi della scena. | `AthleteAtDesk` e `DemoBout` per i duelli sul monitor. |
| Eventi al Porto Antico | `GenoaPromenade` e `bindPromenade` seguono l’orologio del settore. | `DemoBout` usa la stessa coppia dei video social. L’ombra segue il duello. Passanti e pubblico restano distinti dagli atleti. |
| Negozio e primo gadget | Caruggio, negozio e banco di lavoro dedicati. | `AthleteAtDesk` in negozio. Il filmato del prodotto mostra solo oggetti. |
| Prima tappa, finali di scuola e Accademia | `SchoolBackdrop` per palestra e foto, `GenoaHarbor` nelle arcate dell’Accademia. | `TournamentBout` usa `BoutPair`. Giudici, pubblico e podio usano le figure della palestra. |
| Leggendari, Nazionale e Champions | `StadiumBackdrop` condiviso con le finali. Le scene aggiungono riflettori, vessilli, premi e podio. | Profili e pose comuni per ingresso, scorta e foto. Champions mostra i premi. |
| Consiglio, fondazione, Superba e titoli di coda | `GenoaHarbor`. La scena conserva il proprio fascio, la costellazione, la medaglia o la regia del finale. | Consiglieri e squadre sui moli usano i componenti di `people`. Fondazione e Superba non hanno atleti da animare. |
| Inflazione di Luce | `HarborWindow` dietro la scrivania. Il timbro e gli oggetti reagiscono all’impatto. | Nessun atleta. |
| Reptile e premiazione della Superba | L’arena della premiazione è condivisa. La panoramica del torneo segue i progressi. | Per i vincitori si usano le pose di ingresso e di saluto comuni. |
| Chronicles, convocazione, duello celeste e inchino | Cielo di Genova, sale e scenografie celesti. `venueArt` collega porta, quadrante, pavimento e precaricamento. | `AthleteFigure`, `AthleteLights` e `BoutPair` per i duelli. |
| Cthulhu, rituale e battaglia | Città sommersa e mare della battaglia. | `Fighter`, `ActionAthlete` e `AthleteSilhouette`. Il colpo sul tentacolo usa la geometria dell’arena. |

Per una nuova vista del porto notturno usare `frameHarbor` in `src/features/harbor/harborGeometry.ts`. Il campo `frame` posiziona il panorama, `lamp` dà la posizione del faro nella stessa inquadratura. Con `lights="stars"` la scena può sincronizzare il proprio fascio. Le viste diurne hanno illustrazioni e prospettive proprie in `GenoaDaylight.tsx`.

Per gli atleti usare il profilo di `athleteMotion.ts`, le pose di `athletePoses.ts` e le luci di `AthleteLights.tsx`. Le divise di scena e i colori cerimoniali restano personalizzabili. Un gesto nuovo va aggiunto a `POSES`.

## Aggiornamento automatico

- `npm run dev` controlla le miniature all’avvio e dopo i salvataggi. `npm run build` completa lo stesso controllo prima di copiare gli asset.
- Dopo una modifica, Chromium apre le scene con dati di esempio, ferma l’animazione al tempo previsto e genera le immagini WebP. La partita e la musica rimangono ferme. Per la prima generazione serve Chromium di Playwright, installabile con `npx playwright install chromium`.
- `scripts/scene-preview-cache.mjs` controlla gli import, gli stili, le immagini sorgente e i file generati. Se corrispondono, il controllo termina senza avviare il browser. Un cambiamento delle sorgenti durante le riprese invalida il risultato.
- `src/features/ludowiki/scenePreviews.json` contiene le impronte delle immagini. Solo i file diversi cambiano versione. Le miniature sono in `public/assets/scenes`, la stampa della teca in `public/assets/ander-games/primo-podio.webp`.
- Per aggiungere una replica usare `GALLERY_SCENES` e `scenePreviewName`. Per una nuova famiglia indicare fotogramma e ritaglio in `shots` in `scripts/scene-previews.mjs`. Se due varianti appaiono diverse, assegnare nomi distinti e includere i dati di esempio in `scripts/scene-previews.jsx`.

Per verificare manualmente una famiglia si può eseguire `node scripts/scene-previews.mjs legendary`. Un aggiornamento parziale lascia in sospeso la verifica delle altre scene se le sorgenti sono cambiate.
