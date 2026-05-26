import { useState, useEffect, useCallback } from 'react';
import Nav from '../shared/Nav.jsx';
import Footer from '../shared/Footer.jsx';
import { useI18n } from '../shared/i18n.jsx';
import { SERVICES, CONTACT } from '../shared/data.js';
import './booking.css';

// Turnos de 2 horas: 9am, 11am, 1pm, 3pm, 5pm
const SLOT_HOURS = [9, 11, 13, 15, 17];
const MAX_PER_SLOT = 1;

function formatSlot(h, lang) {
  const suffix = h >= 12 ? 'PM' : 'AM';
  const display = h > 12 ? h - 12 : h;
  const end = h + 2;
  const endSuffix = end >= 12 ? 'PM' : 'AM';
  const endDisplay = end > 12 ? end - 12 : end;
  return { label: `${display}:00 ${suffix}`, range: `${display}:00 - ${endDisplay}:00 ${endSuffix}` };
}

const STORAGE_KEY = 'rn_bookings';
function getBookings() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'); }
  catch { return {}; }
}
function getSlotKey(dateStr, hour) { return `${dateStr}__${hour}`; }
function isSlotFull(dateStr, hour) {
  const b = getBookings();
  return (b[getSlotKey(dateStr, hour)] || 0) >= MAX_PER_SLOT;
}
function bookSlot(dateStr, hour) {
  const b = getBookings();
  const k = getSlotKey(dateStr, hour);
  b[k] = (b[k] || 0) + 1;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(b));
}

function getCalendarDays() {
  const now = new Date();
  const days = [];
  for (let i = 1; i <= 35; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    if (d.getDay() !== 0) days.push(d);
    if (days.length >= 18) break;
  }
  return days;
}
function dateStr(d) { return d.toISOString().slice(0, 10); }

async function sendLeadEmail({ service, date, time, name, phone, email, notes, lang }) {
  // Guardar localmente siempre como respaldo
  try {
    const leads = JSON.parse(localStorage.getItem('rn_leads') || '[]');
    leads.push({ service, date, time, name, phone, email, notes, lang, ts: new Date().toISOString() });
    localStorage.setItem('rn_leads', JSON.stringify(leads));
  } catch(e) {}

  try {
    const res = await fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({
        access_key:  '592d49f1-c02b-405f-9dcd-17136d4e31a6',
        subject:     `Nueva cita - ${name}`,
        from_name:   'Rodriguez Nails Booking',
        name,
        phone,
        email:       email || 'no-email@provided.com',
        service,
        date,
        time,
        notes:       notes || '-',
        language:    lang === 'es' ? 'Espanol' : 'English',
      }),
    });
    const data = await res.json();
    if (data.success) {
      console.log('[RN] Email enviado OK via Web3Forms');
      return { ok: true };
    } else {
      console.error('[RN] Web3Forms error:', data);
      return { ok: false, error: data.message || 'Web3Forms error' };
    }
  } catch (err) {
    console.error('[RN] Fetch error:', err);
    return { ok: false, error: err.message };
  }
}

export default function Booking() {
  const { t, lang } = useI18n();
  const [step, setStep] = useState(1);
  const [selectedService, setSelectedService] = useState(null);
  const [selectedDay, setSelectedDay]   = useState(null);
  const [selectedHour, setSelectedHour] = useState(null);
  const [form, setForm] = useState({ name: '', phone: '', email: '', notes: '' });
  const [loading, setLoading]   = useState(false);
  const [slots, setSlots]       = useState({});
  const [submitErr, setSubmitErr] = useState('');

  const days = getCalendarDays();
  const waMsg = encodeURIComponent(lang === 'es' ? CONTACT.whatsappMsg_es : CONTACT.whatsappMsg_en);
  const waUrl = `https://wa.me/${CONTACT.phoneRaw}?text=${waMsg}`;

  const refreshSlots = useCallback(() => { setSlots(getBookings()); }, []);
  useEffect(() => { refreshSlots(); }, [selectedDay]);
  useEffect(() => {
    const els = document.querySelectorAll('.reveal');
    const obs = new IntersectionObserver(
      entries => entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('visible'); }),
      { threshold: 0.1 }
    );
    els.forEach(el => obs.observe(el));
    return () => obs.disconnect();
  }, [step]);

  function getSlotStatus(hour) {
    if (!selectedDay) return 'available';
    return (slots[getSlotKey(selectedDay, hour)] || 0) >= MAX_PER_SLOT ? 'full' : 'available';
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setSubmitErr('');

    const slotInfo  = formatSlot(selectedHour, lang);
    const dateObj   = new Date(selectedDay + 'T12:00:00');
    const dateLabel = dateObj.toLocaleDateString(lang === 'es' ? 'es-US' : 'en-US', { weekday: 'long', month: 'long', day: 'numeric' });
    const svcName   = lang === 'es' ? selectedService.name_es : selectedService.name_en;

    bookSlot(selectedDay, selectedHour);
    refreshSlots();

    const result = await sendLeadEmail({
      service: `${svcName} ($${selectedService.price})`,
      date:    dateLabel,
      time:    slotInfo.range,
      name:    form.name,
      phone:   form.phone,
      email:   form.email,
      notes:   form.notes,
      lang,
    });

    setLoading(false);

    if (result.ok) {
      setStep(4);
    } else {
      setSubmitErr(lang === 'es'
        ? 'Error al enviar. Por favor contactanos por WhatsApp.'
        : 'Error submitting. Please contact us via WhatsApp.');
    }
  }

  const stepDefs = [
    { n: 1, key: 'step1_label' },
    { n: 2, key: 'step2_label' },
    { n: 3, key: 'step3_label' },
    { n: 4, key: 'step4_label' },
  ];

  const selectedSlotInfo = selectedHour !== null ? formatSlot(selectedHour, lang) : null;

  return (
    <>
      <Nav page="booking" />

      <section className="rn-booking-hero">
        <div className="container rn-booking-hero__inner reveal">
          <span className="eyebrow">{lang === 'es' ? 'Reserva online' : 'Online booking'}</span>
          <h1>{t('booking_hero_h1')}</h1>
          <p>{t('booking_hero_sub')}</p>
        </div>
      </section>

      <section className="rn-booking-form section">
        <div className="container">

          <div className="rn-booking-steps reveal">
            {stepDefs.map(s => (
              <div key={s.n} className={`rn-booking-step${step >= s.n ? ' rn-booking-step--done' : ''}${step === s.n ? ' rn-booking-step--active' : ''}`}>
                <div className="rn-booking-step__num">{step > s.n ? 'v' : s.n}</div>
                <span>{t(s.key)}</span>
                {s.n < 4 && <div className="rn-booking-step__line" />}
              </div>
            ))}
          </div>

          <div className="rn-booking-content reveal">

            {step === 1 && (
              <div>
                <h2>{t('step1_h2')}</h2>
                <div className="rn-booking-services">
                  {SERVICES.map(s => (
                    <button key={s.id} id={`service-${s.id}`}
                      className={`rn-booking-service-btn${selectedService?.id === s.id ? ' rn-booking-service-btn--active' : ''}`}
                      onClick={() => setSelectedService(s)}>
                      <div className="rn-booking-service-btn__main">
                        <span className="rn-booking-service-btn__name">{lang === 'es' ? s.name_es : s.name_en}</span>
                        <span className="rn-booking-service-btn__price">${s.price}</span>
                      </div>
                      <span className="rn-booking-service-btn__blurb">{lang === 'es' ? s.blurb_es : s.blurb_en}</span>
                      {s.duration_min > 0 && (
                        <span className="rn-booking-service-btn__dur">{s.duration_min} {t('min_label')} &middot; {lang === 'es' ? 'turno 2h' : '2h slot'}</span>
                      )}
                    </button>
                  ))}
                </div>
                <div className="rn-booking-nav">
                  <div />
                  <button className="btn btn--rose" id="step1-next" disabled={!selectedService} onClick={() => setStep(2)}>
                    {t('next_btn')} &rarr;
                  </button>
                </div>
              </div>
            )}

            {step === 2 && (
              <div>
                <h2>{t('step2_h2')}</h2>
                <div className="rn-booking-summary-bar">
                  <span>{lang === 'es' ? selectedService.name_es : selectedService.name_en}</span>
                  <span className="rn-booking-summary-price">${selectedService.price}</span>
                </div>

                <div className="rn-booking-calendar-label">
                  {lang === 'es' ? 'Elige un dia' : 'Choose a day'}
                </div>
                <div className="rn-booking-calendar">
                  {days.map(d => {
                    const ds = dateStr(d);
                    const allFull = SLOT_HOURS.every(h => (slots[getSlotKey(ds, h)] || 0) >= MAX_PER_SLOT);
                    const dayName = d.toLocaleDateString(lang === 'es' ? 'es-US' : 'en-US', { weekday: 'short' });
                    const dayNum  = d.getDate();
                    const month   = d.toLocaleDateString(lang === 'es' ? 'es-US' : 'en-US', { month: 'short' });
                    return (
                      <button key={ds} id={`day-${ds}`}
                        className={['rn-booking-day', selectedDay === ds ? 'rn-booking-day--active' : '', allFull ? 'rn-booking-day--full' : '', d.getDay() === 6 ? 'rn-booking-day--saturday' : ''].join(' ')}
                        disabled={allFull}
                        onClick={() => { setSelectedDay(ds); setSelectedHour(null); refreshSlots(); }}>
                        <span className="rn-booking-day__name">{dayName}</span>
                        <span className="rn-booking-day__num">{dayNum}</span>
                        <span className="rn-booking-day__month">{month}</span>
                        {allFull && <span className="rn-booking-day__full-badge">{lang === 'es' ? 'Lleno' : 'Full'}</span>}
                      </button>
                    );
                  })}
                </div>

                {selectedDay && (
                  <div className="rn-booking-slots">
                    <div className="rn-booking-slots__label">
                      <span>{lang === 'es' ? 'Turnos disponibles - 2 horas c/u' : 'Available slots - 2 hours each'}</span>
                      <span className="rn-booking-slots__legend">
                        <span className="rn-booking-slots__dot rn-booking-slots__dot--open" />
                        {lang === 'es' ? 'Disponible' : 'Available'}
                        <span className="rn-booking-slots__dot rn-booking-slots__dot--full" style={{ marginLeft: '.75rem' }} />
                        {lang === 'es' ? 'Lleno' : 'Full'}
                      </span>
                    </div>
                    <div className="rn-booking-slots__grid">
                      {SLOT_HOURS.map(h => {
                        const full   = getSlotStatus(h) === 'full';
                        const active = selectedHour === h;
                        const slot   = formatSlot(h, lang);
                        return (
                          <button key={h} id={`slot-${h}`}
                            className={['rn-booking-slot', active ? 'rn-booking-slot--active' : '', full ? 'rn-booking-slot--full' : ''].join(' ')}
                            disabled={full}
                            onClick={() => !full && setSelectedHour(h)}>
                            <span className="rn-booking-slot__label">{slot.label}</span>
                            <span className="rn-booking-slot__range">{slot.range}</span>
                            {full
                              ? <span className="rn-booking-slot__status rn-booking-slot__status--full">{lang === 'es' ? 'x Lleno' : 'x Full'}</span>
                              : <span className="rn-booking-slot__status rn-booking-slot__status--open">{lang === 'es' ? 'v Disponible' : 'v Open'}</span>
                            }
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="rn-booking-nav">
                  <button className="btn btn--outline" id="step2-back" onClick={() => setStep(1)}>
                    &larr; {t('back_btn')}
                  </button>
                  <button className="btn btn--rose" id="step2-next"
                    disabled={!selectedDay || selectedHour === null}
                    onClick={() => setStep(3)}>
                    {t('next_btn')} &rarr;
                  </button>
                </div>
              </div>
            )}

            {step === 3 && (
              <div>
                <h2>{t('step3_h2')}</h2>
                <div className="rn-booking-summary-card">
                  <div className="rn-booking-summary-card__row">
                    <span>{lang === 'es' ? 'Servicio' : 'Service'}</span>
                    <strong>{lang === 'es' ? selectedService.name_es : selectedService.name_en}</strong>
                  </div>
                  <div className="rn-booking-summary-card__row">
                    <span>{lang === 'es' ? 'Fecha' : 'Date'}</span>
                    <strong>{new Date(selectedDay + 'T12:00:00').toLocaleDateString(lang === 'es' ? 'es-US' : 'en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</strong>
                  </div>
                  <div className="rn-booking-summary-card__row">
                    <span>{lang === 'es' ? 'Turno' : 'Slot'}</span>
                    <strong>{selectedSlotInfo?.range}</strong>
                  </div>
                  <div className="rn-booking-summary-card__row">
                    <span>Total</span>
                    <strong className="rn-booking-summary-card__price">${selectedService.price}</strong>
                  </div>
                </div>

                <form className="rn-booking-form-fields" id="booking-form" onSubmit={handleSubmit}>
                  <div className="rn-booking-field">
                    <label htmlFor="field-name">{t('form_name')} *</label>
                    <input id="field-name" type="text" required autoComplete="name"
                      value={form.name} onChange={e => setForm(f => ({...f, name: e.target.value}))} />
                  </div>
                  <div className="rn-booking-field">
                    <label htmlFor="field-phone">{t('form_phone')} *</label>
                    <input id="field-phone" type="tel" required autoComplete="tel"
                      value={form.phone} onChange={e => setForm(f => ({...f, phone: e.target.value}))} />
                  </div>
                  <div className="rn-booking-field rn-booking-field--full">
                    <label htmlFor="field-email">{t('form_email')}</label>
                    <input id="field-email" type="email" autoComplete="email"
                      value={form.email} onChange={e => setForm(f => ({...f, email: e.target.value}))} />
                  </div>
                  <div className="rn-booking-field rn-booking-field--full">
                    <label htmlFor="field-notes">{t('form_notes')}</label>
                    <textarea id="field-notes" rows={3}
                      value={form.notes} onChange={e => setForm(f => ({...f, notes: e.target.value}))} />
                  </div>
                  {submitErr && (
                    <div className="rn-booking-field rn-booking-field--full">
                      <p className="rn-booking-error">{submitErr}</p>
                    </div>
                  )}
                  <div className="rn-booking-nav">
                    <button type="button" className="btn btn--outline" id="step3-back" onClick={() => setStep(2)}>
                      &larr; {t('back_btn')}
                    </button>
                    <button type="submit" className="btn btn--rose" id="step3-submit" disabled={loading}>
                      {loading
                        ? <span className="rn-booking-spinner"><span className="rn-booking-spinner__dot" />{lang === 'es' ? 'Enviando...' : 'Sending...'}</span>
                        : t('submit_btn')
                      }
                    </button>
                  </div>
                </form>
              </div>
            )}

            {step === 4 && (
              <div className="rn-booking-confirm">
                <div className="rn-booking-confirm__icon">&#10003;</div>
                <h2>{t('confirm_h2')}</h2>
                <p>{t('confirm_sub')}</p>
                <div className="rn-booking-confirm__details">
                  <div><span>{lang === 'es' ? 'Nombre' : 'Name'}</span><strong>{form.name}</strong></div>
                  <div><span>{lang === 'es' ? 'Telefono' : 'Phone'}</span><strong>{form.phone}</strong></div>
                  <div><span>{lang === 'es' ? 'Servicio' : 'Service'}</span><strong>{lang === 'es' ? selectedService.name_es : selectedService.name_en}</strong></div>
                  <div><span>{lang === 'es' ? 'Fecha' : 'Date'}</span><strong>{selectedDay}</strong></div>
                  <div><span>{lang === 'es' ? 'Turno' : 'Slot'}</span><strong>{selectedSlotInfo?.range}</strong></div>
                  <div><span>Total</span><strong className="rn-booking-confirm__price">${selectedService.price}</strong></div>
                </div>
                <div className="rn-booking-confirm__actions">
                  <a href={waUrl} target="_blank" rel="noopener" className="btn btn--rose" id="confirm-wa-btn">
                    <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
                    {lang === 'es' ? 'Confirmar por WhatsApp' : 'Confirm via WhatsApp'}
                  </a>
                  <a href="/index.html" className="btn btn--outline" id="confirm-home-btn">
                    {lang === 'es' ? 'Volver al inicio' : 'Back to home'}
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      <Footer />
      <a href={waUrl} target="_blank" rel="noopener" className="rn-wa" aria-label="WhatsApp" id="float-wa-booking">
        <svg viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
      </a>
    </>
  );
}


