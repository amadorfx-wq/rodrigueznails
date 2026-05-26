import { useState, useEffect } from 'react';
import Nav from '../shared/Nav.jsx';
import Footer from '../shared/Footer.jsx';
import { useI18n } from '../shared/i18n.jsx';
import { POSTS, CONTACT } from '../shared/data.js';
import './blog.css';

export default function Blog() {
  const { t, lang } = useI18n();
  const [search, setSearch] = useState('');
  const [activePost, setActivePost] = useState(null);
  const [activeCat, setActiveCat] = useState('All');
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const categories = ['All', ...Array.from(new Set(POSTS.map(p => p.cat)))];
  const filtered = POSTS.filter(p => {
    const matchCat = activeCat === 'All' || p.cat === activeCat;
    const title = lang === 'es' ? p.title_es : p.title_en;
    const excerpt = lang === 'es' ? p.excerpt_es : p.excerpt_en;
    const matchSearch = !search || title.toLowerCase().includes(search.toLowerCase()) || excerpt.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  const featured = POSTS.find(p => p.featured);
  const waMsg = encodeURIComponent(lang === 'es' ? CONTACT.whatsappMsg_es : CONTACT.whatsappMsg_en);
  const waUrl = `https://wa.me/${CONTACT.phoneRaw}?text=${waMsg}`;

  useEffect(() => {
    const els = document.querySelectorAll('.reveal');
    const obs = new IntersectionObserver(entries => entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('visible'); }), { threshold: 0.08 });
    els.forEach(el => obs.observe(el));
    return () => obs.disconnect();
  }, []);

  function blogBg(cat) {
    const map = { Care: 'linear-gradient(135deg,hsl(345,35%,88%),hsl(345,25%,94%))', Guides: 'linear-gradient(135deg,hsl(38,40%,88%),hsl(38,20%,94%))', Trends: 'linear-gradient(135deg,hsl(270,25%,88%),hsl(270,15%,94%))', Studio: 'linear-gradient(135deg,hsl(190,25%,86%),hsl(190,15%,93%))' };
    return map[cat] || 'linear-gradient(135deg,hsl(25,20%,88%),hsl(25,10%,94%))';
  }

  return (
    <>
      <Nav page="blog" />

      <section className="rn-blog-hero">
        <div className="container rn-blog-hero__inner">
          <div className="reveal">
            <span className="eyebrow">{lang === 'es' ? 'El diario' : 'The journal'}</span>
            <h1>{t('blog_hero_h1')}</h1>
            <p>{t('blog_hero_sub')}</p>
          </div>
        </div>
      </section>

      {featured && !activePost && (
        <section className="rn-blog-featured section">
          <div className="container">
            <button className="rn-blog-featured__card reveal" onClick={() => setActivePost(featured)} id={`post-featured-${featured.id}`}>
              <div className="rn-blog-featured__img" style={{ background: blogBg(featured.cat) }}>
                <img src={featured.img} alt="" loading="lazy" onError={e => { e.target.style.display='none'; }} />
                <span className="rn-blog-featured__badge">{lang === 'es' ? 'Destacado' : 'Featured'}</span>
              </div>
              <div className="rn-blog-featured__body">
                <span className="eyebrow">{featured.cat}</span>
                <h2>{lang === 'es' ? featured.title_es : featured.title_en}</h2>
                <p>{lang === 'es' ? featured.excerpt_es : featured.excerpt_en}</p>
                <span className="rn-blog-post-meta">{lang === 'es' ? featured.date_es : featured.date_en} · {featured.read_min} {t('min_label')}</span>
              </div>
            </button>
          </div>
        </section>
      )}

      <section className="section rn-blog-main">
        <div className="container">
          <div className="rn-blog-controls reveal">
            <div className="rn-blog-search">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
              <input
                id="blog-search"
                type="search"
                placeholder={t('blog_search_placeholder')}
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
            <div className="rn-blog-cats">
              {categories.map(cat => (
                <button
                  key={cat}
                  id={`blog-cat-${cat.toLowerCase()}`}
                  className={`rn-blog-cat${activeCat === cat ? ' rn-blog-cat--active' : ''}`}
                  onClick={() => setActiveCat(cat)}
                >
                  {cat === 'All' ? (lang === 'es' ? 'Todos' : 'All') : cat}
                </button>
              ))}
            </div>
          </div>

          {activePost ? (
            <div className="rn-blog-article reveal">
              <button className="rn-blog-back" id="blog-close-btn" onClick={() => setActivePost(null)}>
                ← {t('blog_close')}
              </button>
              <div className="rn-blog-article__img" style={{ background: blogBg(activePost.cat) }}>
                <img src={activePost.img} alt="" loading="lazy" onError={e => { e.target.style.display='none'; }} />
              </div>
              <div className="rn-blog-article__body">
                <span className="eyebrow">{activePost.cat}</span>
                <h1 style={{ fontSize: 'clamp(1.8rem,4vw,2.8rem)', marginTop: '.5rem', marginBottom: '1rem' }}>{lang === 'es' ? activePost.title_es : activePost.title_en}</h1>
                <span className="rn-blog-post-meta">{lang === 'es' ? activePost.date_es : activePost.date_en} · {activePost.read_min} {t('min_label')}</span>
                <div className="rn-blog-article__content" dangerouslySetInnerHTML={{ __html: lang === 'es' ? activePost.body_es : activePost.body_en }} />
                <a href="/booking.html" className="btn btn--rose" style={{ marginTop: 'var(--space-2xl)' }} id="article-book-btn">{t('booking_cta_btn')}</a>
              </div>
            </div>
          ) : (
            <div className="rn-blog-grid reveal">
              {filtered.map(post => (
                <button key={post.id} className="rn-blog-card" id={`post-${post.id}`} onClick={() => setActivePost(post)}>
                  <div className="rn-blog-card__img" style={{ background: blogBg(post.cat) }}>
                    <img src={post.img} alt="" loading="lazy" onError={e => { e.target.style.display='none'; }} />
                    <span className="rn-blog-card__cat">{post.cat}</span>
                  </div>
                  <div className="rn-blog-card__body">
                    <h3>{lang === 'es' ? post.title_es : post.title_en}</h3>
                    <p>{lang === 'es' ? post.excerpt_es : post.excerpt_en}</p>
                    <span className="rn-blog-post-meta">{lang === 'es' ? post.date_es : post.date_en} · {post.read_min} {t('min_label')}</span>
                    <span className="rn-blog-card__read">{t('blog_read_more')} →</span>
                  </div>
                </button>
              ))}
              {filtered.length === 0 && (
                <p style={{ gridColumn: '1/-1', textAlign: 'center', color: 'var(--taupe)', padding: 'var(--space-3xl) 0' }}>
                  {lang === 'es' ? 'No se encontraron artículos.' : 'No articles found.'}
                </p>
              )}
            </div>
          )}
        </div>
      </section>

      <section className="rn-newsletter section section--alt">
        <div className="container">
          <div className="rn-newsletter__inner reveal">
            <div>
              <h2>{t('newsletter_h2')}</h2>
              <p>{t('newsletter_sub')}</p>
            </div>
            {subscribed ? (
              <div className="rn-newsletter__success">
                ✓ {lang === 'es' ? '¡Suscrito!' : 'Subscribed!'}
              </div>
            ) : (
              <form className="rn-newsletter__form" id="newsletter-form" onSubmit={e => { e.preventDefault(); if (email) setSubscribed(true); }}>
                <input id="newsletter-email" type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder={t('newsletter_placeholder')} />
                <button type="submit" className="btn btn--rose" id="newsletter-submit">{t('newsletter_btn')}</button>
              </form>
            )}
          </div>
        </div>
      </section>

      <Footer />
      <a href={waUrl} target="_blank" rel="noopener" className="rn-wa" aria-label="WhatsApp" id="float-wa-blog">
        <svg viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
      </a>
    </>
  );
}
