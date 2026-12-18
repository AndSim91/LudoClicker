import { useId } from "react";

// Pittura sulla faccia illuminata della torre. L'ovale è centrato tra le feritoie,
// la corona lo sovrasta e i giunti della muratura continuano sotto il colore.
export function LanternaMark() {
  const gold = useId();
  return (
    <g transform="translate(1232.5 378.5) skewY(2.5) scale(.245 .26) translate(-50 -91)" opacity=".92">
      <defs>
        <linearGradient id={gold} x1="0" x2=".28" y1="0" y2="1">
          <stop stopColor="#ebaa45" /><stop offset=".36" stopColor="#ffdc80" />
          <stop offset=".68" stopColor="#df9c38" /><stop offset="1" stopColor="#f4bf57" />
        </linearGradient>
      </defs>
      <g fill={`url(#${gold})`} stroke="#96592b" strokeWidth="1.7" strokeLinejoin="round">
        <path d="M50 17C35 17 20 24 22 36L29 37Q18 40 22 53C5 43 -2 65 7 76L6 102L1 117L17 117
          C21 134 34 145 50 146C66 145 79 134 83 117L99 117L94 102L93 76C102 65 95 43 78 53
          Q82 40 71 37L78 36C80 24 65 17 50 17Z" />
        <path fill="#862f26" d="M26 26C14 14 22 -2 39 7Q50 0 61 7C78 -2 86 14 74 26Q50 17 26 26Z" />
        <path d="M25 21Q50 13 75 21L72 28Q50 21 28 28Z" />
      </g>
      <path d="M28 20C19 7 28 3 39 8L43 17Q39 4 50 4T57 17L61 8C72 3 81 7 72 20M50 4V17"
        stroke="#f0b050" strokeWidth="2.5" fill="none" />
      <path d="M50 0V6M47 2H53M29 24Q50 17 71 24" stroke="#ffe294" strokeWidth="2" fill="none" />
      <path d="M12 102V78Q1 56 16 58Q23 60 17 67M88 102V78Q99 56 84 58Q77 60 83 67M34 38Q50 30 66 38"
        stroke="#ffe494" fill="none" strokeWidth="4" />
      <ellipse cx="50" cy="91" rx="31" ry="42" fill="#ffd370" stroke="#b37c34" strokeWidth="1.5" />
      <ellipse cx="50" cy="91" rx="26" ry="37" fill="#fff3da" />
      <path fill="#a01f23" d="M44 55Q50 53 56 55V85H75Q77 91 75 97H56V127Q50 129 44 127V97H25Q23 91 25 85H44Z" />
      <path transform="skewY(-2.35)" stroke="#623c29" opacity=".23" strokeWidth="2.8"
        d="M27 19H73M28 42H72M9 65H91M7 88H93M6 111H94M26 134H74" />
      <path fill="#7c591f" opacity=".23" d="M29 36H42V39H29ZM11 69H27V73H11ZM60 78H85V81H60ZM21 105H44V108H21ZM61 116H76V121H61Z" />
    </g>
  );
}
