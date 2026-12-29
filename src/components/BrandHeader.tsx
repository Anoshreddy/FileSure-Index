interface BrandHeaderProps {
  recordCount: number;
  isReady: boolean;
}

export function BrandHeader({ recordCount, isReady }: BrandHeaderProps) {
  return (
    <header className="brand-header">
      <div className="brand-header__top">
        <a className="brand-lockup" href="/" aria-label="FileSure index home">
          <span className="brand-lockup__name">FileSure</span>
          <span className="brand-lockup__slash">/</span>
          <span className="brand-lockup__section">index</span>
        </a>

        <nav className="brand-nav" aria-label="Primary navigation">
          <a className="brand-nav__active" href="#lookup">
            Lookup
          </a>
          <a href="#method">How it works</a>
        </nav>

        <div className="dataset-mark">
          <span className="dataset-mark__label">
            Demo registry · {isReady ? `${recordCount} companies` : "loading"}
          </span>
        </div>
      </div>
    </header>
  );
}
