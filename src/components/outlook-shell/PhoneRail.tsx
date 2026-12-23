import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePhoneBack } from "../../shared/usePhoneBack";
import { Icon } from "../common/Icon";
import type { APP_RAIL_ITEMS, AppView } from "./appRailItems";

type Item = (typeof APP_RAIL_ITEMS)[number];
const priority: AppView[] = ["contacts", "mail", "events", "upgrades"];

export function PhoneRail({ items, view, highlight, renderItem }: {
  items: Item[];
  view: AppView;
  highlight?: string;
  renderItem: (item: Item, close?: () => void) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const close = () => {
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  };
  usePhoneBack(open, close);
  useEffect(() => {
    if (!open) return;
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") trigger.current?.click();
    };
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [open]);

  const main = items.filter(item => priority.includes(item.id));
  const other = items.filter(item => !main.includes(item));
  const slots = items.length <= 5 ? items : [...main, ...other].slice(0, 4);
  const target = highlight && items.find(item => item.tutorialRegion === highlight);
  const front = target && !slots.includes(target) ? [...slots.slice(0, -1), target] : slots;
  const more = items.filter(item => !front.includes(item));
  const current = more.find(item => item.id === view);
  return (
    <>
      {front.map(item => renderItem(item, () => setOpen(false)))}
      {more.length > 0 && (
        <>
          <button type="button" ref={trigger} className={open || current ? "rail-item active" : "rail-item"}
            aria-label="Altro" aria-current={current ? "page" : undefined} aria-expanded={open} onClick={() => setOpen(!open)}>
            <Icon name={open ? "menu" : current?.icon ?? "menu"} />
            <span>Altro</span>
          </button>
          {open && <>
            <div className="phone-dimmer" onClick={close} />
            <div className="phone-more" role="group" aria-label="Altre sezioni">
              <h2>Altre sezioni</h2>
              {more.map(item => renderItem(item, () => setOpen(false)))}
            </div>
          </>}
        </>
      )}
    </>
  );
}
