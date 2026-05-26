import { useEffect, useRef } from 'react';
import Nav from '../shared/Nav.jsx';
import Footer from '../shared/Footer.jsx';
import { useI18n } from '../shared/i18n.jsx';
import { SERVICES, GALLERY_ITEMS, POSTS, CONTACT } from '../shared/data.js';
import './home.css';

function useReveal() {
  useEffect(() => {
    const els = document.querySelectorAll('.reveal');
    const obs = new IntersectionObserver((entries) => {
      entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visible'); } });
    }, { threshold: 0.12 });
    els.forEach(el => obs.observe(el));
    return () => obs.disconnect();
  }, []);
}

export default function Home() {
  const { t, lang } = useI18n();
  useReveal();

  const featuredPost = POSTS.find(p => p.featured);
  const recentPosts = POSTS.filter(p => !p.featured).slice(0, 2);
  const previewGallery = GALLERY_ITEMS.slice(0, 6);
  const handServices = SERVICES.filter(s => s.cat === 'Hands');
  const footServices = SERVICES.filter(s => s.cat === 'Feet');
  const detailServices = SERVICES.filter(s => s.cat === 'Detail');

  const waMsg = encodeURIComponent(lang === 'es' ? CONTACT.whatsappMsg_es : CONTACT.whatsappMsg_en);
  const waUrl = `https://wa.me/${CONTACT.phoneRaw}?text=${waMsg}`;

  const testimonials = [
    { name: 'Daniela M.', text_en: 'I have been coming here for a year. Every single time is perfect. The quiet is the best part.', text_es: 'Llevo un año viniendo. Cada vez es perfecto. El silencio es lo mejor.' },
    { name: 'Sarah K.', text_en: 'Finally found a salon that actually listens. My nails have never been healthier.', text_es: 'Por fin encontré un salón que escucha. Mis uñas nunca han estado más sanas.' },
    { name: 'Camila R.', text_en: 'The HEMA-free products made all the difference for my sensitive skin. Highly recommend.', text_es: 'Los productos sin HEMA marcaron la diferencia para mi piel sensible. Muy recomendado.' },
  ];

  return (
    <>
      <Nav page="home" />

      {/* Hero */}
      <section className="rn-hero">
        <div className="rn-hero__bg" aria-hidden="true">
          <div className="rn-hero__blob rn-hero__blob--1" />
          <div className="rn-hero__blob rn-hero__blob--2" />
        </div>
        <div className="container rn-hero__inner">
          <div className="rn-hero__content">
            <span className="eyebrow">Atlanta · 5th St Studio</span>
            <h1>
              <span className="rn-hero__h1-a">{t('hero_h1_a')}</span>
              <em className="rn-hero__h1-em"> {t('hero_h1_b')} </em>
              <span>{t('hero_h1_c')}</span>
            </h1>
            <p className="rn-hero__sub">{t('hero_sub')}</p>
            <div className="rn-hero__actions">
              <a href="/booking.html" className="btn btn--rose" id="hero-book-btn">{t('hero_cta_book')}</a>
              <a href="#services" className="btn btn--outline" id="hero-services-btn">{t('hero_cta_services')}</a>
            </div>
            <div className="rn-hero__meta">
              <span>📅 {t('hero_meta_hours')}</span>
              <span className="rn-hero__meta-dot" />
              <span>📍 {t('hero_meta_loc')}</span>
              <span className="rn-hero__meta-dot" />
              <span>⭐ {t('hero_meta_rating')}</span>
            </div>
          </div>
          <div className="rn-hero__visual" aria-hidden="true">
            <div className="rn-hero__img-wrap">
              <div className="rn-hero__img-gradient" />
              <div className="rn-hero__badges">
                <div className="rn-hero__badge rn-hero__badge--1">
                  <span className="rn-hero__badge-num">4.9</span>
                  <span className="rn-hero__badge-label">Google Rating</span>
                </div>
                <div className="rn-hero__badge rn-hero__badge--2">
                  <span className="rn-hero__badge-num">3+</span>
                  <span className="rn-hero__badge-label">Years Open</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Marquee */}
      <div className="rn-marquee" aria-hidden="true">
        <div className="rn-marquee__track">
          {[...t('marquee_items'), ...t('marquee_items'), ...t('marquee_items')].map((item, i) => (
            <span key={i} className="rn-marquee__item">
              <span className="rn-marquee__dot" />
              {item}
            </span>
          ))}
        </div>
      </div>

      {/* Approach */}
      <section className="section rn-approach">
        <div className="container">
          <div className="rn-approach__header reveal">
            <span className="eyebrow">{t('approach_eyebrow')}</span>
            <h2>{t('approach_h2')}</h2>
          </div>
          <div className="rn-approach__cards">
            {[1, 2, 3].map(n => (
              <div key={n} className="rn-approach__card reveal" style={{ transitionDelay: `${(n-1) * .12}s` }}>
                <div className="rn-approach__card-icon">
                  {n === 1 && '◇'}
                  {n === 2 && '◈'}
                  {n === 3 && '◉'}
                </div>
                <h3>{t(`approach_${n}_title`)}</h3>
                <p>{t(`approach_${n}_body`)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Services */}
      <section className="section section--alt rn-services" id="services">
        <div className="container">
          <div className="rn-services__header reveal">
            <span className="eyebrow">{t('services_eyebrow')}</span>
            <h2>{t('services_h2')}</h2>
          </div>
          <div className="rn-services__group reveal">
            <h4 className="rn-services__cat">{lang === 'es' ? 'Manos' : 'Hands'}</h4>
            <div className="rn-services__grid">
              {handServices.map(s => (
                <ServiceCard key={s.id} service={s} lang={lang} t={t} />
              ))}
            </div>
          </div>
          <div className="rn-services__group reveal">
            <h4 className="rn-services__cat">{lang === 'es' ? 'Pies' : 'Feet'}</h4>
            <div className="rn-services__grid">
              {footServices.map(s => (
                <ServiceCard key={s.id} service={s} lang={lang} t={t} />
              ))}
            </div>
          </div>
          <div className="rn-services__group reveal">
            <h4 className="rn-services__cat">{lang === 'es' ? 'Detalles' : 'Add-ons'}</h4>
            <div className="rn-services__grid">
              {detailServices.map(s => (
                <ServiceCard key={s.id} service={s} lang={lang} t={t} />
              ))}
            </div>
          </div>
          <div className="rn-services__cta reveal">
            <a href="/booking.html" className="btn btn--rose" id="services-book-btn">{t('booking_cta_btn')}</a>
          </div>
        </div>
      </section>

      {/* Gallery preview */}
      <section className="section rn-gallery-preview">
        <div className="container">
          <div className="rn-gallery-preview__header reveal">
            <span className="eyebrow">{t('gallery_eyebrow')}</span>
            <h2>{t('gallery_h2')}</h2>
          </div>
          <div className="rn-gallery-preview__grid reveal">
            {previewGallery.map((item, i) => (
              <a key={item.id} href="/gallery.html" className="rn-gallery-preview__item" style={{ '--delay': `${i * .06}s` }}>
                <div className="rn-gallery-preview__img" style={{ background: galleryBg(item.cat) }}>
                  <img src={item.src} alt={lang === 'es' ? item.caption_es : item.caption_en} loading="lazy" onError={e => { e.target.style.display='none'; }} />
                  <div className="rn-gallery-preview__overlay">
                    <span>{lang === 'es' ? item.caption_es : item.caption_en}</span>
                  </div>
                </div>
              </a>
            ))}
          </div>
          <div className="rn-gallery-preview__cta reveal">
            <a href="/gallery.html" className="btn btn--outline" id="gallery-see-more-btn">{t('gallery_cta')}</a>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="section section--dark rn-testimonials">
        <div className="container">
          <div className="rn-testimonials__header reveal">
            <span className="eyebrow" style={{ color: 'hsl(345,60%,75%)' }}>{t('testimonials_eyebrow')}</span>
            <h2>{t('testimonials_h2')}</h2>
          </div>
          <div className="rn-testimonials__grid">
            {testimonials.map((tes, i) => (
              <div key={i} className="rn-testimonials__card reveal" style={{ transitionDelay: `${i * .1}s` }}>
                <div className="rn-testimonials__stars">★★★★★</div>
                <p>"{lang === 'es' ? tes.text_es : tes.text_en}"</p>
                <span className="rn-testimonials__name">{tes.name}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Journal preview */}
      <section className="section rn-journal-preview">
        <div className="container">
          <div className="rn-journal-preview__header reveal">
            <span className="eyebrow">{t('journal_eyebrow')}</span>
            <h2>{t('journal_h2')}</h2>
          </div>
          <div className="rn-journal-preview__grid reveal">
            {featuredPost && (
              <a href="/blog.html" className="rn-journal-preview__featured">
                <div className="rn-journal-preview__img" style={{ background: blogBg(featuredPost.cat) }}>
                  <img src={featuredPost.img} alt="" loading="lazy" onError={e => { e.target.style.display='none'; }} />
                  <span className="rn-journal-preview__cat">{featuredPost.cat}</span>
                </div>
                <div className="rn-journal-preview__body">
                  <h3>{lang === 'es' ? featuredPost.title_es : featuredPost.title_en}</h3>
                  <p>{lang === 'es' ? featuredPost.excerpt_es : featuredPost.excerpt_en}</p>
                  <span className="rn-journal-preview__read">{lang === 'es' ? featuredPost.date_es : featuredPost.date_en} · {featuredPost.read_min} {t('min_label')}</span>
                </div>
              </a>
            )}
            <div className="rn-journal-preview__side">
              {recentPosts.map(post => (
                <a key={post.id} href="/blog.html" className="rn-journal-preview__card">
                  <div className="rn-journal-preview__card-img" style={{ background: blogBg(post.cat) }}>
                    <img src={post.img} alt="" loading="lazy" onError={e => { e.target.style.display='none'; }} />
                  </div>
                  <div className="rn-journal-preview__card-body">
                    <span className="rn-journal-preview__cat">{post.cat}</span>
                    <h3>{lang === 'es' ? post.title_es : post.title_en}</h3>
                    <span className="rn-journal-preview__read">{post.read_min} {t('min_label')}</span>
                  </div>
                </a>
              ))}
            </div>
          </div>
          <div className="rn-journal-preview__cta reveal">
            <a href="/blog.html" className="btn btn--outline" id="journal-cta-btn">{t('journal_cta')}</a>
          </div>
        </div>
      </section>

      {/* Booking CTA */}
      <section className="rn-booking-cta section--alt">
        <div className="container rn-booking-cta__inner reveal">
          <div className="rn-booking-cta__text">
            <span className="eyebrow">{t('booking_cta_eyebrow')}</span>
            <h2>{t('booking_cta_h2')}</h2>
            <ul className="rn-booking-cta__checks">
              {[1,2,3].map(n => (
                <li key={n}><span className="rn-booking-cta__check-icon">✓</span>{t(`booking_cta_check${n}`)}</li>
              ))}
            </ul>
          </div>
          <div className="rn-booking-cta__action">
            <a href="/booking.html" className="btn btn--rose" id="booking-cta-btn">{t('booking_cta_btn')}</a>
            <a href={waUrl} target="_blank" rel="noopener" className="rn-booking-cta__wa" id="booking-wa-btn">
              <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
              WhatsApp
            </a>
          </div>
        </div>
      </section>

      <Footer />

      {/* Float WA */}
      <a href={waUrl} target="_blank" rel="noopener" className="rn-wa" aria-label="WhatsApp" id="float-wa-btn">
        <svg viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
      </a>
    </>
  );
}

function ServiceCard({ service, lang, t }) {
  return (
    <div className="rn-service-card">
      <div className="rn-service-card__header">
        <h3>{lang === 'es' ? service.name_es : service.name_en}</h3>
        <span className="rn-service-card__price">${service.price}</span>
      </div>
      <p>{lang === 'es' ? service.blurb_es : service.blurb_en}</p>
      {service.duration_min > 0 && (
        <span className="rn-service-card__duration">{service.duration_min} {t('min_label')}</span>
      )}
    </div>
  );
}

function galleryBg(cat) {
  const map = { Gel: 'linear-gradient(135deg,hsl(345,40%,90%),hsl(345,30%,96%))', Acrylic: 'linear-gradient(135deg,hsl(38,40%,90%),hsl(38,30%,96%))', Art: 'linear-gradient(135deg,hsl(270,30%,90%),hsl(270,20%,96%))', Pedicures: 'linear-gradient(135deg,hsl(190,30%,88%),hsl(190,20%,95%))' };
  return map[cat] || 'linear-gradient(135deg,hsl(25,20%,90%),hsl(25,10%,96%))';
}

function blogBg(cat) {
  const map = { Care: 'linear-gradient(135deg,hsl(345,30%,88%),hsl(345,20%,95%))', Guides: 'linear-gradient(135deg,hsl(38,40%,88%),hsl(38,20%,95%))', Trends: 'linear-gradient(135deg,hsl(270,25%,88%),hsl(270,15%,95%))', Studio: 'linear-gradient(135deg,hsl(190,25%,86%),hsl(190,15%,94%))' };
  return map[cat] || 'linear-gradient(135deg,hsl(25,20%,88%),hsl(25,10%,95%))';
}
