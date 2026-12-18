import { useState } from "react";
import { Icon } from "../../components/common/Icon";
import { getGameMonthName } from "../../game/calendar";
import { formatCurrency } from "../../shared/formatters";
import { AdminTrailer } from "./AdminTrailer";

const ADMIN_GAME_SPEED_MAX = 20;
const ADMIN_GAME_SPEED_SHORTCUTS = [1, 5, 10, 20] as const;

interface AdminEmailViewProps {
  totalContacts: number;
  availableContacts: number;
  activeMembers: number;
  euros: number;
  totalSwords: number;
  availableSwords: number;
  damagedSwords: number;
  currentMonth: number;
  availableLegendaryProfiles: number;
  gadgetUnitsSold: number;
  gameSpeed: number;
  onGameSpeedChange: (speed: number) => void;
  onAddContacts: (amount: number) => void;
  onAddMembers: (amount: number) => void;
  onAddEuros: (amount: number) => void;
  onAddSwords: (amount: number) => void;
  onAdvanceMonth: () => void;
  onScheduleLegendaryTrial: () => void;
  onResetGadgetSales: () => void;
}

export function AdminEmailView({
  totalContacts,
  availableContacts,
  activeMembers,
  euros,
  totalSwords,
  availableSwords,
  damagedSwords,
  currentMonth,
  availableLegendaryProfiles,
  gadgetUnitsSold,
  gameSpeed,
  onGameSpeedChange,
  onAddContacts,
  onAddMembers,
  onAddEuros,
  onAddSwords,
  onAdvanceMonth,
  onScheduleLegendaryTrial,
  onResetGadgetSales,
}: AdminEmailViewProps) {
  const [contactAmount, setContactAmount] = useState("1");
  const [memberAmount, setMemberAmount] = useState("1");
  const [euroAmount, setEuroAmount] = useState("1000");
  const [swordAmount, setSwordAmount] = useState("1");

  const parsedContactAmount = Number(contactAmount);
  const parsedMemberAmount = Number(memberAmount);
  const parsedEuroAmount = Number(euroAmount);
  const parsedSwordAmount = Number(swordAmount);
  const canAddContacts = Number.isSafeInteger(parsedContactAmount) && parsedContactAmount !== 0;
  const canAddMembers = Number.isSafeInteger(parsedMemberAmount) && parsedMemberAmount !== 0;
  const canAddEuros = Number.isFinite(parsedEuroAmount) && parsedEuroAmount !== 0;
  const canAddSwords = Number.isSafeInteger(parsedSwordAmount) && parsedSwordAmount !== 0;
  const currentMonthName = getGameMonthName(currentMonth);
  const nextMonthName = getGameMonthName(currentMonth + 1);

  return (
    <main className="overview-view admin-view">
      <header>
        <Icon name="admin" />
        <div>
          <h1>Admin</h1>
          <p>Strumenti di sviluppo e gestione della partita</p>
        </div>
        <span className="dev-only-badge">DEV ONLY</span>
      </header>

      <AdminTrailer />

      <section className="admin-resource-tools" aria-labelledby="admin-resource-title">
        <div className="admin-resource-heading">
          <span>Risorse partita</span>
          <h2 id="admin-resource-title">Modifiche manuali</h2>
          <p>{"Le quantit\u00e0 positive aggiungono risorse; quelle negative le rimuovono."}</p>
        </div>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (canAddContacts) onAddContacts(parsedContactAmount);
          }}
        >
          <label htmlFor="admin-contact-amount">
            Contatti email
            <input
              id="admin-contact-amount"
              type="number"
              step="1"
              value={contactAmount}
              onChange={(event) => setContactAmount(event.target.value)}
            />
          </label>
          <button type="submit" disabled={!canAddContacts}>Modifica contatti</button>
          <small>
            Totali: {totalContacts} &middot; disponibili: {availableContacts}. {"Un contatto pu\u00f2 essere usato subito per avviare una nuova email."}
          </small>
        </form>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (canAddMembers) onAddMembers(parsedMemberAmount);
          }}
        >
          <label htmlFor="admin-member-amount">
            Iscritti
            <input
              id="admin-member-amount"
              type="number"
              step="1"
              value={memberAmount}
              onChange={(event) => setMemberAmount(event.target.value)}
            />
          </label>
          <button type="submit" disabled={!canAddMembers}>Modifica iscritti</button>
          <small>Iscritti attivi e presenti nella lista: {activeMembers}</small>
        </form>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (canAddEuros) onAddEuros(parsedEuroAmount);
          }}
        >
          <label htmlFor="admin-euro-amount">
            Euro
            <input
              id="admin-euro-amount"
              type="number"
              step="0.01"
              value={euroAmount}
              onChange={(event) => setEuroAmount(event.target.value)}
            />
          </label>
          <button type="submit" disabled={!canAddEuros}>Modifica Euro</button>
          <small>Attuali: {formatCurrency(euros)}</small>
        </form>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (canAddSwords) onAddSwords(parsedSwordAmount);
          }}
        >
          <label htmlFor="admin-sword-amount">
            Spade
            <input
              id="admin-sword-amount"
              type="number"
              step="1"
              value={swordAmount}
              onChange={(event) => setSwordAmount(event.target.value)}
            />
          </label>
          <button type="submit" disabled={!canAddSwords}>Modifica spade</button>
          <small>
            Totali: {totalSwords} &middot; disponibili: {availableSwords} &middot; rotte: {damagedSwords}
          </small>
        </form>
      </section>

      <section className="admin-gameplay-tools" aria-labelledby="admin-time-title">
        <div className="admin-resource-heading">
          <span>Tempo di gioco</span>
          <h2 id="admin-time-title">Velocità e calendario</h2>
          <p>Accelera la simulazione o forza una scadenza mensile.</p>
        </div>
        <div className="admin-gameplay-actions">
          <div className="admin-gameplay-action admin-speed-action">
            <div>
              <strong>Velocità globale della simulazione</strong>
              <p>
                Accelera in modo uniforme mesi, insegnamento, corsi, riparazioni,
                eventi e tutte le altre scadenze di gioco.
              </p>
            </div>
            <div className="admin-speed-controls">
              <div className="admin-speed-picker">
                <label htmlFor="admin-game-speed">
                  <span>
                    Moltiplicatore
                    <output htmlFor="admin-game-speed">{gameSpeed}×</output>
                  </span>
                  <input
                    id="admin-game-speed"
                    type="range"
                    min="1"
                    max={ADMIN_GAME_SPEED_MAX}
                    step="1"
                    value={gameSpeed}
                    aria-label="Moltiplicatore"
                    aria-valuetext={`${gameSpeed}×`}
                    onChange={(event) => onGameSpeedChange(Number(event.target.value))}
                  />
                </label>
                <div className="admin-speed-steps" role="group" aria-label="Velocità selezionabili">
                  {ADMIN_GAME_SPEED_SHORTCUTS.map((speed) => (
                    <button
                      key={speed}
                      type="button"
                      className="admin-speed-step"
                      aria-label={`Imposta velocità ${speed}×`}
                      aria-pressed={gameSpeed === speed}
                      onClick={() => onGameSpeedChange(speed)}
                    >
                      {speed}×
                    </button>
                  ))}
                </div>
              </div>
              <button
                type="button"
                disabled={gameSpeed === 1}
                onClick={() => onGameSpeedChange(1)}
              >
                Ripristina 1×
              </button>
            </div>
            <small>
              Velocità attiva: {gameSpeed}×. Il valore torna a 1× ricaricando l'app.
            </small>
          </div>
          <div className="admin-gameplay-action">
            <div>
              <strong>Passa da {currentMonthName} a {nextMonthName}</strong>
              <p>
                Elabora entrate, tornei, rinnovi annuali e automazioni legate
                al cambio di mese. Le attività con una scadenza futura restano in corso.
              </p>
            </div>
            <button type="button" onClick={onAdvanceMonth}>
              Passa a {nextMonthName}
            </button>
            <small>Il prossimo mese inizierà immediatamente.</small>
          </div>
        </div>
      </section>

      <section className="admin-gameplay-tools" aria-labelledby="admin-gameplay-title">
        <div className="admin-resource-heading">
          <span>Flussi di gioco</span>
          <h2 id="admin-gameplay-title">Scenari di test</h2>
          <p>Avvia prove in palestra senza creare iscrizioni dirette o ripristina i dati Gadget.</p>
        </div>
        <div className="admin-gameplay-action">
          <div>
            <strong>Personaggio Leggendario</strong>
            <p>
              Seleziona casualmente un profilo disponibile e avvia subito la sua prova.
              L'eventuale iscrizione viene risolta dal gioco al termine della lezione.
            </p>
          </div>
          <button
            type="button"
            disabled={availableLegendaryProfiles === 0}
            onClick={onScheduleLegendaryTrial}
          >
            Avvia prova Leggendario
          </button>
          <small>
            {availableLegendaryProfiles > 0
              ? `Profili disponibili: ${availableLegendaryProfiles}`
              : "Nessun profilo Leggendario disponibile nella scuola corrente."}
          </small>
        </div>
        <div className="admin-gameplay-action">
          <div>
            <strong>Conteggi vendite Gadget</strong>
            <p>
              {"Azzera le unit\u00e0 vendute di ogni prodotto e rarit\u00e0 per ripetere i test "}
              di vendita e riparte da zero anche la classifica ricavi Gadget del mese. Euro disponibili,
              progetti e guadagni cumulativi restano invariati.
            </p>
          </div>
          <button
            type="button"
            disabled={gadgetUnitsSold === 0}
            onClick={onResetGadgetSales}
          >
            Azzera conteggi prodotti Gadget
          </button>
          <small>Pezzi attualmente registrati: {gadgetUnitsSold.toLocaleString("it-IT")}</small>
        </div>
      </section>
    </main>
  );
}
