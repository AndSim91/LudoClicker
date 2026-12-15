import "./rentedRoom.css";
import "./writingDesk.css";

function Pendant() {
  return (
    <div className="pov-pendant">
      <div className="pov-cord" />
      <div className="pov-light">
        <div className="pov-dust" />
      </div>
      <div className="pov-bulb" />
      <div className="pov-shade" />
    </div>
  );
}

function WritingDesk() {
  return (
    <>
      <div className="pov-table">
        <div className="pov-keyboard" />
      </div>
      <div className="pov-apron" />
      <div className="pov-mug">
        <img src="/assets/ordine-emblem.webp" alt="" />
      </div>
      <div className="pov-coffee" />
      <div className="pov-bezel"><i /></div>
    </>
  );
}

export function RentedRoom() {
  return (
    <>
      <div className="pov-wall" />
      <div className="pov-side is-left" />
      <div className="pov-side is-right" />
      <div className="pov-ceiling" />
      <div className="pov-floor" />
      <div className="pov-fixture"><Pendant /></div>
      <WritingDesk />
    </>
  );
}
