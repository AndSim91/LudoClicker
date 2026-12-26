import { getFundsGainMultiplier, getNetworkSponsorIncome } from "../../content/upgrades";
import { useId } from "react";
import { getGadgetIncomeSummary } from "../../game/gadgetIncomeEstimate";
import { getMonthlyDepositInterest, getMonthlyMembershipIncome, getMonthlySponsorIncome } from "../../game/membershipEconomy";
import { getBusinessMultiplier, getMonthlyNetworkRent } from "../../game/reputation";
import { getMonthlySocialIncome } from "../../game/social";
import { useGameSelector } from "../../game/GameStateContext";
import type { GameState } from "../../game/types";
import { formatCurrency, formatWholeCurrency } from "../../shared/formatters";
import { formatCompactCurrency, formatCompactNumber } from "./resourceFormatting";

interface MonthlyIncomePresentation {
  memberFees: number;
  socialIncome: number;
  gadgetIncome: number;
  gadgetMonths: number;
  gadgetUnlocked: boolean;
  networkRent: number;
  depositInterest: number;
  networkSponsor: number;
  sponsors: number;
}

function selectMonthlyIncomePresentation(state: GameState): MonthlyIncomePresentation {
  const gadget = getGadgetIncomeSummary(state);
  const funds = getFundsGainMultiplier(state.upgrades);
  return {
    memberFees: getMonthlyMembershipIncome(state) * funds,
    socialIncome: getMonthlySocialIncome(state) * funds,
    gadgetIncome: gadget.value,
    gadgetMonths: gadget.months,
    gadgetUnlocked: state.unlocks.gadget,
    networkRent: getMonthlyNetworkRent(state) * getBusinessMultiplier(state) * funds,
    depositInterest: getMonthlyDepositInterest(state) * funds,
    networkSponsor: getNetworkSponsorIncome(state.upgrades, state.network.schoolCount) *
      getBusinessMultiplier(state) * funds,
    sponsors: getMonthlySponsorIncome(state) * funds,
  };
}

function isSameMonthlyIncomePresentation(
  left: MonthlyIncomePresentation,
  right: MonthlyIncomePresentation,
): boolean {
  return left.memberFees === right.memberFees &&
    left.socialIncome === right.socialIncome &&
    left.gadgetIncome === right.gadgetIncome &&
    left.gadgetMonths === right.gadgetMonths &&
    left.gadgetUnlocked === right.gadgetUnlocked &&
    left.networkRent === right.networkRent &&
    left.depositInterest === right.depositInterest &&
    left.networkSponsor === right.networkSponsor &&
    left.sponsors === right.sponsors;
}

export function MonthlyIncomeSummary({ state: stateOverride, balanceDescriptionId }: {
  state?: GameState;
  balanceDescriptionId?: string;
}) {
  const tooltipId = useId();
  const {
    memberFees,
    socialIncome,
    gadgetIncome,
    gadgetMonths,
    gadgetUnlocked,
    networkRent,
    depositInterest,
    networkSponsor,
    sponsors,
  } = useGameSelector(
    selectMonthlyIncomePresentation,
    stateOverride,
    isSameMonthlyIncomePresentation,
  );
  const monthlyIncome = memberFees + socialIncome + gadgetIncome + networkRent + depositInterest + networkSponsor + sponsors;

  // Nel pulsante Fondi resta un solo bersaglio. Il dettaglio è nel riepilogo del mese.
  if (balanceDescriptionId) {
    // Con 82 px disponibili anche la stima in milioni deve lasciare spazio a «€/mese».
    const estimate = monthlyIncome >= 1_000_000
      ? formatCompactNumber(Number(monthlyIncome.toPrecision(3))).replace(" ", "")
      : formatCompactNumber(monthlyIncome);
    return (
      <span className="phone-monthly-income">
        <span id={balanceDescriptionId} className="sr-only">Entrate mensili stimate: {formatCurrency(monthlyIncome)}</span>
        +{estimate} €/mese
      </span>
    );
  }

  return (
    <div className="title-monthly-income">
      <span
        tabIndex={0}
        className="title-resource title-monthly-income-trigger"
        aria-label={`Entrate mensili: ${formatCurrency(monthlyIncome)}`}
        aria-describedby={tooltipId}
      >
        <strong>+{formatCompactCurrency(monthlyIncome)}</strong>
        <small>al mese</small>
      </span>
      <div className="title-monthly-income-tooltip" id={tooltipId} role="tooltip">
        <p>Dettaglio mensile</p>
        <dl>
          <div>
            <dt>Quote iscritti</dt>
            <dd>{formatWholeCurrency(memberFees)}</dd>
          </div>
          <div>
            <dt>Bonus Social</dt>
            <dd>{formatWholeCurrency(socialIncome)}</dd>
          </div>
          {gadgetUnlocked ? (
            <div>
              <dt>Vendite Gadget ({gadgetMonths ? gadgetMonths === 1 ? "ultimo mese" : `media ${gadgetMonths} mesi` : "stima"})</dt>
              <dd>{formatWholeCurrency(gadgetIncome)}</dd>
            </div>
          ) : null}
          {networkRent > 0 ? (
            <div>
              <dt>Network delle Onde</dt>
              <dd>{formatWholeCurrency(networkRent)}</dd>
            </div>
          ) : null}
          {sponsors > 0 ? (
            <div>
              <dt>Sponsor della palestra</dt>
              <dd>{formatWholeCurrency(sponsors)}</dd>
            </div>
          ) : null}
          {networkSponsor > 0 ? (
            <div>
              <dt>Sponsor nazionale</dt>
              <dd>{formatWholeCurrency(networkSponsor)}</dd>
            </div>
          ) : null}
          {depositInterest > 0 ? (
            <div>
              <dt>Conto deposito</dt>
              <dd>{formatWholeCurrency(depositInterest)}</dd>
            </div>
          ) : null}
        </dl>
      </div>
    </div>
  );
}
