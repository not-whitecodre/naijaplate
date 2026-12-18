/*
  Static, decorative scenes for the two auth pages (alt="" via aria-hidden).
  Flat, warm, our palette. Sign in: a table set for a meal with today's plan.
  Sign up: a street stall with an awning, dishes, a price tag and a customer.
*/

export function SigninArt() {
  return (
    <svg viewBox="0 0 480 520" aria-hidden className="h-auto w-full">
      {/* window light */}
      <circle cx="380" cy="96" r="54" fill="#1f4fd8" opacity=".35" />
      <circle cx="380" cy="96" r="30" fill="#c7962e" opacity=".9" />
      {/* table */}
      <path d="M20 330 h440 v24 H20z" fill="#7a4a2a" />
      <path d="M20 330 h440 l-20 -26 H40z" fill="#9a6338" />
      <rect x="60" y="354" width="14" height="150" fill="#5e3820" />
      <rect x="406" y="354" width="14" height="150" fill="#5e3820" />
      {/* mat */}
      <ellipse cx="210" cy="318" rx="150" ry="16" fill="#e9d6b0" />
      {/* plate with food */}
      <ellipse cx="210" cy="306" rx="104" ry="22" fill="#fff" />
      <ellipse cx="210" cy="302" rx="78" ry="15" fill="#f3efe6" />
      <ellipse cx="184" cy="294" rx="34" ry="12" fill="#e0702b" />
      <ellipse cx="236" cy="296" rx="22" ry="9" fill="#2f8253" />
      <ellipse cx="226" cy="288" rx="14" ry="6" fill="#b9553a" />
      {/* spoon */}
      <rect x="330" y="296" width="70" height="6" rx="3" fill="#c9ced8" transform="rotate(-6 330 296)" />
      <ellipse cx="324" cy="300" rx="14" ry="8" fill="#c9ced8" transform="rotate(-6 324 300)" />
      {/* bowl with steam */}
      <path d="M90 236 h96 a48 40 0 0 1 -96 0z" fill="#c7962e" />
      <ellipse cx="138" cy="236" rx="48" ry="9" fill="#8a5a12" />
      <ellipse cx="138" cy="236" rx="40" ry="6" fill="#d7a45a" />
      {[118, 138, 158].map((x) => (
        <path key={x} d={`M${x} 218 q-8 -12 0 -24 q8 -12 0 -24`} fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".55" />
      ))}
      {/* today's plan card */}
      <g transform="rotate(5 340 200)">
        <rect x="270" y="138" width="150" height="132" rx="14" fill="#fff" />
        <rect x="288" y="158" width="70" height="10" rx="5" fill="#0f1b33" />
        {[184, 208, 232].map((y, i) => (
          <g key={y}>
            <circle cx="296" cy={y + 4} r="6" fill={["#c7962e", "#2f8253", "#b9553a"][i]} />
            <rect x="310" y={y} width="62" height="8" rx="4" fill="#d7dce6" />
            <rect x="380" y={y} width="24" height="8" rx="4" fill="#9aa4b8" />
          </g>
        ))}
        <rect x="288" y="250" width="116" height="6" rx="3" fill="#e3ebfd" />
        <rect x="288" y="250" width="84" height="6" rx="3" fill="#1f4fd8" />
      </g>
    </svg>
  );
}

export function SignupArt() {
  return (
    <svg viewBox="0 0 480 520" aria-hidden className="h-auto w-full">
      {/* sun */}
      <circle cx="96" cy="92" r="40" fill="#fff3dc" opacity=".9" />
      {/* ground */}
      <rect x="0" y="440" width="480" height="80" fill="#8a5a12" opacity=".35" />
      {/* awning */}
      <path d="M70 150 L240 104 L410 150 Z" fill="#0f1b33" />
      {Array.from({ length: 6 }, (_, i) => (
        <path key={i} d={`M${70 + i * 56.7} 150 q28.3 30 56.7 0`} fill={i % 2 ? "#fff" : "#1f4fd8"} />
      ))}
      <rect x="84" y="150" width="10" height="290" fill="#0f1b33" />
      <rect x="386" y="150" width="10" height="290" fill="#0f1b33" />
      {/* counter */}
      <rect x="70" y="300" width="340" height="20" rx="6" fill="#5e3820" />
      <rect x="86" y="320" width="308" height="120" fill="#9a6338" />
      <rect x="110" y="344" width="260" height="10" rx="5" fill="#7a4a2a" />
      <rect x="110" y="372" width="260" height="10" rx="5" fill="#7a4a2a" />
      {/* dishes */}
      <path d="M110 268 h80 a40 34 0 0 1 -80 0z" fill="#fff" />
      <ellipse cx="150" cy="268" rx="36" ry="7" fill="#e0702b" />
      <path d="M210 272 h70 a35 30 0 0 1 -70 0z" fill="#fff" />
      <ellipse cx="245" cy="272" rx="31" ry="6" fill="#2f8253" />
      <rect x="300" y="250" width="22" height="50" rx="4" fill="#b9553a" />
      <rect x="328" y="258" width="22" height="42" rx="4" fill="#c7962e" />
      {/* price tag */}
      <g transform="rotate(-8 200 210)">
        <path d="M170 190 h70 l14 16 l-14 16 h-70z" fill="#fff" />
        <circle cx="180" cy="206" r="4" fill="#c7962e" />
        <rect x="192" y="200" width="40" height="12" rx="6" fill="#0f1b33" />
      </g>
      {/* a customer */}
      <circle cx="440" cy="320" r="20" fill="#5e3820" />
      <path d="M412 440 v-70 a28 28 0 0 1 56 0 v70z" fill="#1f4fd8" />
    </svg>
  );
}
