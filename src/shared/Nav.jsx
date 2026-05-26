import { useState, useEffect, useRef } from 'react';
import { useI18n } from './i18n.jsx';
import { CONTACT } from './data.js';

export default function Nav({ page }) {
  const { lang, setLang, t } = useI18n();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const navRef = useRef(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const links = [
    { key: 'nav_home', href: '/index.html', id: 'home' },
    { key: 'nav_gallery', href: '/gallery.html', id: 'gallery' },
    { key: 'nav_blog', href: '/blog.html', id: 'blog' },
    { key: 'nav_booking', href: '/booking.html', id: 'booking' },
  ];

  return (
    <nav ref={navRef} className={`rn-nav${scrolled ? ' rn-nav--scrolled' : ''}${open ? ' rn-nav--open' : ''}`} role="navigation" aria-label="Main navigation">
      <div className="rn-nav__inner">
        <a href="/index.html" className="rn-nav__logo" aria-label="Rodriguez Nails home">
          Rodriguez Nails
        </a>

        <ul className="rn-nav__links" role="list">
          {links.map(l => (
            <li key={l.key}>
              <a href={l.href} className={`rn-nav__link${page === l.id ? ' rn-nav__link--active' : ''}`}>
                {t(l.key)}
              </a>
            </li>
          ))}
        </ul>

        <div className="rn-nav__actions">
          <button
            className="rn-nav__lang"
            onClick={() => setLang(lang === 'en' ? 'es' : 'en')}
            aria-label="Toggle language"
            id="lang-toggle"
          >
            {lang === 'en' ? 'ES' : 'EN'}
          </button>
          <a href="/booking.html" className="btn btn--rose btn--sm rn-nav__cta">
            {t('nav_cta')}
          </a>
          <button
            className="rn-nav__burger"
            aria-label="Toggle menu"
            aria-expanded={open}
            id="nav-burger"
            onClick={() => setOpen(o => !o)}
          >
            <span />
            <span />
            <span />
          </button>
        </div>
      </div>

      <div className={`rn-nav__mobile${open ? ' rn-nav__mobile--open' : ''}`} aria-hidden={!open}>
        <ul role="list">
          {links.map(l => (
            <li key={l.key}>
              <a href={l.href} className={`rn-nav__mobile-link${page === l.id ? ' rn-nav__mobile-link--active' : ''}`} onClick={() => setOpen(false)}>
                {t(l.key)}
              </a>
            </li>
          ))}
          <li>
            <a href="/booking.html" className="btn btn--rose" style={{ width: '100%', marginTop: '0.5rem', display: 'block', textAlign: 'center' }} onClick={() => setOpen(false)}>
              {t('nav_cta')}
            </a>
          </li>
        </ul>
        <div className="rn-nav__mobile-lang">
          <button onClick={() => { setLang('en'); setOpen(false); }} className={lang === 'en' ? 'active' : ''}>EN</button>
          <span>|</span>
          <button onClick={() => { setLang('es'); setOpen(false); }} className={lang === 'es' ? 'active' : ''}>ES</button>
        </div>
      </div>
    </nav>
  );
}
