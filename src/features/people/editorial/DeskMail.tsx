export function DeskMail() {
  return (
    <>
      <g transform="matrix(1 -.012 -.026 1 472 71)">
        <rect x="7" y="8" width="196" height="115" rx="3" fill="url(#rd-screen)" />
        <path d="M7 11Q7 8 10 8H200Q203 8 203 11V31H7Z" fill="#12617b" />
        <g transform="translate(15 14)" fill="none" stroke="#c2fbf6" strokeWidth="1.7" strokeLinejoin="round">
          <rect width="18" height="12" rx="1" />
          <path d="M0 0L9 7L18 0" />
        </g>
        <g fill="#e5f4e3" fontFamily="Segoe UI, sans-serif" fontWeight="600" fontSize="12">
          <text x="40" y="24">
            Nuova email
          </text>
        </g>
        <circle cx="177" cy="20" r="2.5" fill="#63c7c9" />
        <circle cx="186" cy="20" r="2.5" fill="#ffd78d" />
        <circle cx="195" cy="20" r="2.5" fill="#ed9674" />
        <text x="17" y="51" fill="#0f324a" fontFamily="Segoe UI, sans-serif" fontWeight="700" fontSize="17">
          Lezione di prova
        </text>
        <path d="M17 58H192" stroke="#7eaebb" strokeWidth="1" />
        <g id="rd-letter">
          <g stroke="#38617a" strokeWidth="4" strokeLinecap="round">
            {[
              "M19 69H61M69 69H103M111 69H147M156 69H179",
              "M19 80H42M50 80H85M93 80H113M121 80H161",
              "M19 91H54M62 91H92M100 91H122",
            ].map((d, i) => (
              <g key={d}>
                <clipPath id={`rd-reveal-${i}`}>
                  <rect className="rd-reveal" x="16" y={63 + i * 11} height="10" width="0" />
                </clipPath>
                <path d={d} clipPath={`url(#rd-reveal-${i})`} />
              </g>
            ))}
          </g>
          <path id="rd-cursor" d="M0 -4V4" stroke="#19536b" strokeWidth="2.2" />
          <rect x="149" y="97" width="46" height="20" rx="5" fill="#007679" />
          <g id="rd-send">
            <path d="M158 105L183 100L177 114L171 109L168 113V108Z" fill="#f3fffb" />
            <path d="M168 108L181 101" stroke="#1b7086" strokeWidth="1.4" />
          </g>
        </g>
        <g id="rd-sent" opacity="0">
          <circle cx="62" cy="89" r="17" fill="#008981" />
          <path d="M53 88L60 95L72 81" fill="none" stroke="#fff8d2" strokeLinecap="round" strokeLinejoin="round" strokeWidth="4" />
          <text x="87" y="96" fontSize="19" fontFamily="Segoe UI, sans-serif" fontWeight="700" fill="#035568">
            Inviata
          </text>
        </g>
        <path d="M7 8H91L43 123H7Z" fill="#ffffff" opacity=".08" />
      </g>
      <ellipse id="rd-ack" cx="641" cy="172" rx="72" ry="66" fill="url(#rd-sun)" opacity="0" />
    </>
  );
}

export function PaperPlane() {
  return (
    <g id="rd-airmail">
      <g id="rd-wake" fill="#ffdd89" opacity="0">
        {Array.from({ length: 23 }, (_, i) => (
          <circle key={i} />
        ))}
        {Array.from({ length: 4 }, (_, i) => (
          <use key={i} href="#rd-four" />
        ))}
      </g>
      <g id="rd-flyer" opacity="0">
        <ellipse rx="65" ry="41" fill="url(#rd-sun)" opacity=".5" />
        <g id="rd-dart" strokeLinejoin="round" strokeWidth="1">
          <path id="rd-wing-a" fill="#c6e4ed" stroke="#f8ffff" />
          <path id="rd-keel" fill="#628da7" stroke="#345679" />
          <path id="rd-fold" fill="#e69f46" stroke="#fff1bc" />
          <path id="rd-wing-b" fill="#fff3d3" stroke="#fff4dd" />
          <path id="rd-crease" fill="none" stroke="#fff" strokeWidth="1.6" />
        </g>
      </g>
      <g id="rd-flash" opacity="0">
        <circle r="39" fill="url(#rd-sun)" />
        <use href="#rd-four" transform="scale(2.1)" />
      </g>
    </g>
  );
}
