import { HILTS, HILT_IDS, type HiltId } from "../../content/hilts";
import { unlockedItem } from "../../game/appearanceShop";
import { Hilt } from "./AthleteLights";
import { HILT_FRONT, HILT_REAR } from "./athleteEquipment";

const center = (HILT_REAR.long - HILT_FRONT.long) / 2;

export function HiltSample({ hilt, color }: { hilt?: HiltId; color: string }) {
  return (
    <svg className="hilt-sample" viewBox={`-6 ${center - 9} 12 18`} aria-hidden="true">
      <g transform={`rotate(-20 0 ${center})`}>
        <Hilt kind="long" hilt={hilt} color={color} />
      </g>
    </svg>
  );
}

export function HiltPicker({ current, color, owned, unlocked, onChoose }: {
  current?: HiltId;
  color: string;
  owned?: readonly string[];
  unlocked: boolean;
  onChoose: (id?: HiltId) => void;
}) {
  const available = unlocked ? HILT_IDS.filter(id => unlockedItem(owned, "hilt", id)) : [];
  return (
    <div className="look-field">
      <span>Elsa <b>{current ? HILTS[current].name : "Di serie"}</b></span>
      <div className="look-hilts" role="group" aria-label="Elsa">
        {[undefined, ...available].map(id => {
          const name = id ? HILTS[id].name : "Di serie";
          return (
            <button type="button" key={name} title={id ? name + " · " + HILTS[id].finish : name}
              aria-label={`Elsa ${name}`} aria-pressed={id === current}
              disabled={!unlocked} onClick={() => onChoose(id)}>
              <HiltSample hilt={id} color={color} />
            </button>
          );
        })}
      </div>
    </div>
  );
}
