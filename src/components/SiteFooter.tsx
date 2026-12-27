export default function SiteFooter() {
  return (
    <footer className="site-footer ns-footer" aria-label="Website credits">
      <svg className="ns-footer-horizon" viewBox="0 0 1200 90" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 80 Q600 -20 1200 80" /><path d="M0 90 Q600 20 1200 90" /><path d="M250 62 L410 22 L600 40 L790 18 L950 58" strokeDasharray="2 6" />
      </svg>
      <img className="ns-footer-logo" src="/noesitara-logo.svg?v=3" alt="NOESITARA" />
      <p>Designed &amp; developed by <strong>Muqtasid Khan</strong></p>
      <p className="ns-footer-note">Powered by mathematics and curiosity</p>
    </footer>
  )
}
