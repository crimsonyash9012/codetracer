/** The logo's chevrons, blown up past the edges of a `bg-brand` section. */
export function Chevrons() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1000 900"
      preserveAspectRatio="xMinYMid slice"
      className="absolute inset-y-0 right-0 h-full w-[45%] fill-brand-deep lg:w-[62%]"
    >
      <path d="M130 -60h270l330 510-330 510H130l330-510z" />
      <path d="M560 -60h270l330 510-330 510H560l330-510z" />
    </svg>
  );
}
