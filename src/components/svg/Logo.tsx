import type { SVGProps } from 'react';

// Gray Sand Technology mark: layered ripples (sand/water), echoing the "~"
// used in the report emails. Uses currentColor so it adapts to the theme.
const SvgLogo = (props: SVGProps<SVGSVGElement>) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width={20}
    height={20}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2.4}
    strokeLinecap="round"
    strokeLinejoin="round"
    {...props}
  >
    <path d="M2 8c2-3 4.33-3 6.5 0S13 11 15.5 8 20 5 22 8" />
    <path d="M2 15c2-3 4.33-3 6.5 0S13 18 15.5 15 20 12 22 15" opacity={0.5} />
  </svg>
);

export default SvgLogo;
