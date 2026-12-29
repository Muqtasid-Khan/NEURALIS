import { useContent } from '../cms/useContent'
export default function SiteFooter() {
  const c = useContent()
  return (
    <footer className="site-footer ns-footer" aria-label="Website credits">
      <svg className="ns-footer-horizon" viewBox="0 0 1200 90" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 80 Q600 -20 1200 80" /><path d="M0 90 Q600 20 1200 90" /><path d="M250 62 L410 22 L600 40 L790 18 L950 58" strokeDasharray="2 6" />
      </svg>
      <div className="ns-footer-lockup brand-lockup"><img className="ns-footer-logo brand-mark" src="/noesitara-logo.png" alt="" /><span className="ns-footer-wordmark brand-wordmark">NOOR SITARA</span></div>
      <p>{c['footer.credit']}</p>
      <p className="ns-footer-note">{c['footer.tagline']}</p>
    </footer>
  )
}
