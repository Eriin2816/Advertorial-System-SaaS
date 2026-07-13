/** Compact 16px stroke icon set — single source for dashboard chrome. */

const paths: Record<string, React.ReactNode> = {
  overview: (
    <>
      <rect x="3" y="3" width="7" height="9" rx="1.5" />
      <rect x="14" y="3" width="7" height="5" rx="1.5" />
      <rect x="14" y="12" width="7" height="9" rx="1.5" />
      <rect x="3" y="16" width="7" height="5" rx="1.5" />
    </>
  ),
  brand: (
    <>
      <path d="M12 3l2.5 5.5L20 9l-4 4 1 6-5-3-5 3 1-6-4-4 5.5-.5L12 3z" />
    </>
  ),
  node: (
    <>
      <rect x="3" y="3" width="8" height="8" rx="1.5" />
      <circle cx="17" cy="7" r="3.5" />
      <rect x="13" y="13" width="8" height="8" rx="1.5" />
      <path d="M7 11v4a2 2 0 002 2h4" />
    </>
  ),
  sparkle: (
    <>
      <path d="M12 3v4M12 17v4M3 12h4M17 12h4" />
      <path d="M12 8l1.2 2.8L16 12l-2.8 1.2L12 16l-1.2-2.8L8 12l2.8-1.2L12 8z" />
    </>
  ),
  draft: (
    <>
      <path d="M6 3h9l4 4v14H6V3z" />
      <path d="M15 3v4h4M9 12h7M9 16h7" />
    </>
  ),
  approval: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M8 12.5l2.5 2.5L16 9.5" />
    </>
  ),
  design: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="9" cy="9" r="1.4" fill="currentColor" stroke="none" />
      <circle cx="15" cy="9" r="1.4" fill="currentColor" stroke="none" />
      <path d="M12 21c0-4 2-5 5-5 2 0 4-1 4-4" />
    </>
  ),
  shopify: (
    <>
      <path d="M5 8h14l-1.2 12H6.2L5 8z" />
      <path d="M9 8a3 3 0 116 0" />
    </>
  ),
  analytics: (
    <>
      <path d="M4 20V10M10 20V4M16 20v-7M21 20H3" />
    </>
  ),
  experiment: (
    <>
      <path d="M10 3v6l-5.5 9A2 2 0 006.2 21h11.6a2 2 0 001.7-3L14 9V3" />
      <path d="M8 3h8M9.5 14h5" />
    </>
  ),
  research: (
    <>
      <path d="M4 5a2 2 0 012-2h5v18H6a2 2 0 01-2-2V5zM20 5a2 2 0 00-2-2h-5v18h5a2 2 0 002-2V5z" />
    </>
  ),
  competitor: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <circle cx="12" cy="12" r="1.3" fill="currentColor" stroke="none" />
    </>
  ),
  claims: (
    <>
      <path d="M12 3l8 3v6c0 4.5-3.2 7.8-8 9-4.8-1.2-8-4.5-8-9V6l8-3z" />
      <path d="M9 12l2 2 4-4" />
    </>
  ),
  compliance: (
    <>
      <path d="M12 3l8 3v6c0 4.5-3.2 7.8-8 9-4.8-1.2-8-4.5-8-9V6l8-3z" />
      <path d="M12 8v4M12 15.5v.5" />
    </>
  ),
  integrations: (
    <>
      <path d="M9 7V4a1 1 0 011-1h4a1 1 0 011 1v3" />
      <path d="M5 7h14v5a7 7 0 01-14 0V7z" />
      <path d="M12 19v2" />
    </>
  ),
  audit: (
    <>
      <path d="M5 4h14v16H5z" />
      <path d="M9 8h6M9 12h6M9 16h4" />
    </>
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2.5l1.8 3 3.4.5 1 3.3 2.3 2.7-2.3 2.7-1 3.3-3.4.5-1.8 3-1.8-3-3.4-.5-1-3.3L3.5 12l2.3-2.7 1-3.3 3.4-.5 1.8-3z" />
    </>
  ),
  logout: (
    <>
      <path d="M15 4H6v16h9M10 12h11M18 8.5L21.5 12 18 15.5" />
    </>
  ),
  slack: (
    <>
      <path d="M9 3a2 2 0 100 4h2V5a2 2 0 00-2-2zM3 11a2 2 0 104 0V9H5a2 2 0 00-2 2zM15 21a2 2 0 100-4h-2v2a2 2 0 002 2zM21 13a2 2 0 10-4 0v2h2a2 2 0 002-2z" />
      <path d="M9 9h6v6H9z" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  arrowRight: <path d="M4 12h16M13 5l7 7-7 7" />,
  warning: (
    <>
      <path d="M12 3L2.5 20h19L12 3z" />
      <path d="M12 10v4.5M12 17.5v.5" />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </>
  ),
  moon: (
    <>
      <path d="M20 14.5A8 8 0 019.5 4 7 7 0 1020 14.5z" />
    </>
  ),
};

export type IconName = keyof typeof paths;

export function Icon({
  name,
  className = "h-4 w-4",
}: {
  name: IconName;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      {paths[name]}
    </svg>
  );
}
