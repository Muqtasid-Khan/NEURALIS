import React from 'react'

export default function SiteFooter() {
  return (
    <footer className="site-footer" aria-label="Website credits">
      <div className="site-footer-inner">
        <img className="site-footer-logo" src="/noesitara-logo.svg?v=3" alt="NOESITARA" />
        <div className="site-footer-credit">
          <span>Designed &amp; developed by <strong>Muqtasid Khan</strong></span>
          <span className="site-footer-note">Powered by mathematics and curiosity</span>
        </div>
      </div>
    </footer>
  )
}
