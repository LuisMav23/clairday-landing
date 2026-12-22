/** MaybeOS's own app icons: one rounded square each, drawn here so nothing is borrowed. */
const art: Record<string, { from: string; to: string; body: React.ReactNode }> = {
  Wander: {
    from: "#8fd0f5",
    to: "#3f86d8",
    body: (
      <>
        <circle cx="32" cy="32" r="20" fill="#fff" />
        <path d="M43 21 35.500 35.500 21 43l7.500-14.500Z" fill="#e4663a" />
        <path d="M21 43l7.500-14.500 7 7Z" fill="#d9dee6" />
      </>
    ),
  },
  "Snail Mail": {
    from: "#ffe2c9",
    to: "#f2a37c",
    body: (
      <>
        <path d="M10 45h36c5 0 8-3 8-8v-9" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M54 28l-3-7M54 28l4-6" stroke="#fff" strokeWidth="2.500" strokeLinecap="round" />
        <circle cx="28" cy="30" r="15" fill="#a63a05" />
        <path d="M28 30a3.500 3.500 0 1 1 3.500 3.500A7.500 7.500 0 1 1 36 26" fill="none" stroke="#ffe2c9" strokeWidth="3" strokeLinecap="round" />
      </>
    ),
  },
  Findish: {
    from: "#b9e6e0",
    to: "#4aa5a5",
    body: (
      <>
        <path d="M10 32c8-15 26-15 34-3l10-8v22l-10-8c-8 12-26 12-34-3Z" fill="#fff" />
        <circle cx="21" cy="29" r="2.600" fill="#23615f" />
        <path d="M17 36c2.500 2 5.500 2 8 0" fill="none" stroke="#23615f" strokeWidth="2" strokeLinecap="round" />
      </>
    ),
  },
  Noted: {
    from: "#fffdf6",
    to: "#f3ecdc",
    body: (
      <>
        <path d="M0 0h64v17H0Z" fill="#f0c14b" />
        <path d="M13 29h38M13 38h38M13 47h23" stroke="#b9ae98" strokeWidth="3" strokeLinecap="round" />
      </>
    ),
  },
  Eventually: {
    from: "#ffffff",
    to: "#f0eef3",
    body: (
      <>
        <path d="M0 0h64v18H0Z" fill="#7d6bb0" />
        <text x="32" y="50" textAnchor="middle" fontSize="30" fontWeight="500" fill="#2b2735" fontFamily="system-ui">
          ?
        </text>
      </>
    ),
  },
  "Remind Me Maybe": {
    from: "#ffffff",
    to: "#f1f0f2",
    body: (
      <>
        {["#5b8db8", "#e4663a", "#5e9e80"].map((c, i) => (
          <g key={c}>
            <circle cx="17" cy={18 + i * 14} r="4" fill="none" stroke={c} strokeWidth="2.500" />
            <path d={`M28 ${18 + i * 14}h${[24, 18, 21][i]}`} stroke="#c9c6cc" strokeWidth="3" strokeLinecap="round" />
          </g>
        ))}
      </>
    ),
  },
  Terminally: {
    from: "#3d3848",
    to: "#1d1a24",
    body: <path d="M15 22l11 10-11 10M33 43h16" fill="none" stroke="#f2eee9" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />,
  },
  Settings: {
    from: "#e6e4e8",
    to: "#a9a5b0",
    body: (
      <>
        <path d="M14 22h36M14 42h36" stroke="#fff" strokeWidth="6" strokeLinecap="round" />
        <circle cx="25" cy="22" r="7.500" fill="#5c5766" />
        <circle cx="41" cy="42" r="7.500" fill="#5c5766" />
      </>
    ),
  },
};
export function AppIcon({ name }: { name: string }) {
  if (name === "Clairday") return <span className="appicon clairicon" aria-hidden />;
  const a = art[name],
    id = "g" + name.replace(/\W/g, "");
  return (
    <svg className="appicon" viewBox="0 0 64 64" aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor={a.from} />
          <stop offset="1" stopColor={a.to} />
        </linearGradient>
      </defs>
      <rect width="64" height="64" fill={`url(#${id})`} />
      {a.body}
    </svg>
  );
}
