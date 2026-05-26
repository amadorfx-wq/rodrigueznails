import { useState, useEffect } from 'react';
import Nav from '../shared/Nav.jsx';
import Footer from '../shared/Footer.jsx';
import { useI18n } from '../shared/i18n.jsx';
import { GALLERY_ITEMS, CONTACT } from '../shared/data.js';
import './gallery.css';

export default function Gallery() {
  const { t, lang } = useI18n();
  const [activeFilter, setActiveFilter] = useState('All');
  const categories = ['All', ...Array.from(new Set(GALLERY_ITEMS.map(i => i.cat)))];
  const filtered = activeFilter === 'All' ? GALLERY_ITEMS : GALLERY_ITEMS.filter(i => i.cat === activeFilter);
  const waMsg = encodeURIComponent(lang === 'es' ? CONTACT.whatsappMsg_es : CONTACT.whatsappMsg_en);
  const waUrl = `https://wa.me/${CONTACT.phoneRaw}?text=${waMsg}`;

  useEffect(() => {
    const els = document.querySelectorAll('.reveal');
    const obs = new IntersectionObserver(entries => entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('visible'); }), { threshold: 0.1 });
    els.forEach(el => obs.observe(el));
    return () => obs.disconnect();
  }, []);

  function galleryBg(cat) {
    const map = { Gel: 'linear-gradient(135deg,hsl(345,40%,88%),hsl(345,30%,94%))', Acrylic: 'linear-gradient(135deg,hsl(38,40%,88%),hsl(38,30%,94%))', Art: 'linear-gradient(135deg,hsl(270,30%,88%),hsl(270,20%,94%))', Pedicures: 'linear-gradient(135deg,hsl(190,30%,86%),hsl(190,20%,93%))' };
    return map[cat] || 'linear-gradient(135deg,hsl(25,20%,88%),hsl(25,10%,94%))';
  }

  return (
    <>
      <Nav page="gallery" />

      <section className="rn-gallery-hero">
        <div className="container rn-gallery-hero__inner">
          <div className="reveal">
            <span className="eyebrow">{lang === 'es' ? 'El trabajo' : 'The work'}</span>
            <h1>{t('gallery_hero_h1')}</h1>
            <p>{t('gallery_hero_sub')}</p>
          </div>
        </div>
      </section>

      <section className="rn-gallery-main section">
        <div className="container">
          <div className="rn-gallery-filters reveal">
            {categories.map(cat => (
              <button
                key={cat}
                id={`filter-${cat.toLowerCase()}`}
                className={`rn-gallery-filter${activeFilter === cat ? ' rn-gallery-filter--active' : ''}`}
                onClick={() => setActiveFilter(cat)}
              >
                {cat === 'All' ? t('gallery_filter_all') : cat}
              </button>
            ))}
          </div>

          <div className="rn-gallery-grid reveal">
            {filtered.map((item, i) => (
              <div key={item.id} className="rn-gallery-item" style={{ '--delay': `${i * 0.04}s` }}>
                <div className="rn-gallery-item__img" style={{ background: galleryBg(item.cat) }}>
                  <img src={item.src} alt={lang === 'es' ? item.caption_es : item.caption_en} loading="lazy" onError={e => { e.target.style.display = 'none'; }} />
                  <div className="rn-gallery-item__overlay">
                    <span className="rn-gallery-item__cat">{item.cat}</span>
                    <p>{lang === 'es' ? item.caption_es : item.caption_en}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="rn-gallery-cta reveal">
            <h2>{t('gallery_cta_h2')}</h2>
            <a href="/booking.html" className="btn btn--rose" id="gallery-book-btn">{t('gallery_cta_btn')}</a>
            <a href={waUrl} target="_blank" rel="noopener" className="rn-gallery-wa" id="gallery-wa-btn">
              <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
              WhatsApp
            </a>
          </div>
        </div>
      </section>

      <Footer />

      <a href={waUrl} target="_blank" rel="noopener" className="rn-wa" aria-label="WhatsApp" id="float-wa-gallery">
        <svg viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
      </a>
    </>
  );
}
