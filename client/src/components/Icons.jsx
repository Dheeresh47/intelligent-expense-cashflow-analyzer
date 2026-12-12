const base = {
  width: 18,
  height: 18,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
  focusable: "false",
};

export const IconOverview = (p) => (
  <svg {...base} {...p}>
    <rect x="3" y="3" width="7" height="9" rx="1.5" />
    <rect x="14" y="3" width="7" height="5" rx="1.5" />
    <rect x="14" y="12" width="7" height="9" rx="1.5" />
    <rect x="3" y="16" width="7" height="5" rx="1.5" />
  </svg>
);
export const IconFlow = (p) => (
  <svg {...base} {...p}>
    <path d="M3 6h5c4 0 4 6 8 6h5" />
    <path d="M3 18h5c4 0 4-6 8-6" />
  </svg>
);
export const IconForecast = (p) => (
  <svg {...base} {...p}>
    <polyline points="3 17 9 11 13 15 21 7" />
    <polyline points="15 7 21 7 21 13" />
  </svg>
);
export const IconList = (p) => (
  <svg {...base} {...p}>
    <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />
  </svg>
);
export const IconDown = (p) => (
  <svg {...base} {...p}>
    <path d="M12 5v14M5 12l7 7 7-7" />
  </svg>
);
export const IconUp = (p) => (
  <svg {...base} {...p}>
    <path d="M12 19V5M5 12l7-7 7 7" />
  </svg>
);
export const IconScale = (p) => (
  <svg {...base} {...p}>
    <path d="M5 9h14M5 15h14" />
  </svg>
);
export const IconPercent = (p) => (
  <svg {...base} {...p}>
    <path d="M19 5L5 19" />
    <circle cx="7" cy="7" r="2" />
    <circle cx="17" cy="17" r="2" />
  </svg>
);
export const IconLogo = (p) => (
  <svg {...base} strokeWidth={2.2} {...p}>
    <path d="M5 20V12M12 20V5M19 20v-5" />
  </svg>
);
