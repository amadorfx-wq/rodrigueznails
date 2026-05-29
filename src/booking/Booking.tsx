import { useState, useEffect, useCallback } from 'react';
import Nav from '../shared/Nav.jsx';
import Footer from '../shared/Footer.jsx';
import { useI18n } from '../shared/i18n.jsx';
import { SERVICES, CONTACT } from '../shared/data.js';
import './booking.css';

// ─── Domain Types ────────────────────────────────────────────────────────────

interface Service {
  id: string;
  price: number;
  duration_min: number;
  cat: 'Hands' | 'Feet' | 'Detail';
  name_en: string;
  name_es: string;
  blurb_en: string;
  blurb_es: string;
}

interface ContactInfo {
  phoneRaw: string;
  whatsappMsg_en: string;
  whatsappMsg_es: string;
}

interface BookingForm {
  name: string;
  phone: string;
  email: string;
  notes: string;
}

type SlotMap = Record<string, number>;

interface LeadPayload {
  service: string;
  date: string;
  time: string;
  name: string;
  phone: string;
  email: string;
  notes: string;
  lang: string;
}

interface EmailResult {
  ok: boolean;
  error?: string;
}

interface SlotInfo {
  label: string;
  range: string;
}

interface I18nHook {
  t: (key: string) => string;
  lang: string;
}

// ─── Constants ───────────────────────────────────────────────────────────────

const SLOT_HOURS = [9, 11, 13, 15, 17] as const;
const MAX_PER_SLOT = 1;
const STORAGE_KEY = 'rn_bookings';
const AUTO_ADVANCE_MS = 350;

const TYPED_SERVICES = SERVICES as Service[];
const TYPED_CONTACT = CONTACT as ContactInfo;

const STEP_DEFS = [
  { n: 1, key: 'step1_label' },
  { n: 2, key: 'step2_label' },
  { n: 3, key: 'step3_label' },
  { n: 4, key: 'step4_label' },
] as const;

// ─── Pure Utilities ──────────────────────────────────────────────────────────

function formatSlot(h: number): SlotInfo {
  const suffix = h >= 12 ? 'PM' : 'AM';
  const display = h > 12 ? h - 12 : h;
  const end = h + 2;
  const endSuffix = end >= 12 ? 'PM' : 'AM';
  const endDisplay = end > 12 ? end - 12 : end;
  return {
    label: `${display}:00 ${suffix}`,
    range: `${display}:00 - ${endDisplay}:00 ${endSuffix}`,
  };
}

function getBookings(): SlotMap {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as SlotMap;
  } catch {
    return {};
  }
}

function getSlotKey(dateStr: string, hour: number): string {
  return `${dateStr}__${hour}`;
}

function bookSlot(dateStr: string, hour: number): void {
  const b = getBookings();
  const k = getSlotKey(dateStr, hour);
  b[k] = (b[k] ?? 0) + 1;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(b));
}

function getCalendarDays(): Date[] {
  const now = new Date();
  const days: Date[] = [];
  for (let i = 1; i <= 35; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    if (d.getDay() !== 0) days.push(d);
    if (days.length >= 18) break;
  }
  return days;
}

function toDateStr(d: Date): string {
  return d.toISOString().slice(0, 10);
}

async function sendLeadEmail(payload: LeadPayload): Promise<EmailResult> {
  try {
    const leads = JSON.parse(localStorage.getItem('rn_leads') ?? '[]') as unknown[];
    leads.push({ ...payload, ts: new Date().toISOString() });
    localStorage.setItem('rn_leads', JSON.stringify(leads));
  } catch { /* local backup is best-effort */ }

  try {
    const res = await fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        access_key: '592d49f1-c02b-405f-9dcd-17136d4e31a6',
        subject: `Nueva cita - ${payload.name}`,
        from_name: 'Rodriguez Nails Booking',
        name: payload.name,
        phone: payload.phone,
        email: payload.email || 'no-email@provided.com',
        service: payload.service,
        date: payload.date,
        time: payload.time,
        notes: payload.notes || '-',
        language: payload.lang === 'es' ? 'Espanol' : 'English',
      }),
    });
    const data = (await res.json()) as { success: boolean; message?: string };
    return data.success
      ? { ok: true }
      : { ok: false, error: data.message ?? 'Web3Forms error' };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Unknown error' };
  }
}

// ─── Component ───────────────────────────────────────────────────────────────

export default function Booking() {
  const { t, lang } = (useI18n() as unknown) as I18nHook;

  const [step, setStep] = useState(1);
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [selectedHour, setSelectedHour] = useState<number | null>(null);
  const [form, setForm] = useState<BookingForm>({ name: '', phone: '', email: '', notes: '' });
  const [loading, setLoading] = useState(false);
  const [slots, setSlots] = useState<SlotMap>({});
  const [submitErr, setSubmitErr] = useState('');

  const days = getCalendarDays();
  const waMsg = encodeURIComponent(
    lang === 'es' ? TYPED_CONTACT.whatsappMsg_es : TYPED_CONTACT.whatsappMsg_en,
  );
  const waUrl = `https://wa.me/${TYPED_CONTACT.phoneRaw}?text=${waMsg}`;

  const refreshSlots = useCallback(() => setSlots(getBookings()), []);

  useEffect(() => { refreshSlots(); }, [selectedDay, refreshSlots]);

  // Reveal animation on step change
  useEffect(() => {
    const els = document.querySelectorAll<HTMLElement>('.reveal');
    const obs = new IntersectionObserver(
      entries => entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('visible'); }),
      { threshold: 0.1 },
    );
    els.forEach(el => obs.observe(el));
    return () => obs.disconnect();
  }, [step]);

  // Auto-advance Step 1 → 2 on service selection.
  // Cleanup cancels the timer if the user switches service before 350ms,
  // ensuring only the final selection triggers the transition.
  useEffect(() => {
    if (step !== 1 || !selectedService) return;
    const timer = window.setTimeout(() => setStep(2), AUTO_ADVANCE_MS);
    return () => window.clearTimeout(timer);
  }, [selectedService, step]);

  // Auto-advance Step 2 → 3 once both day and slot are confirmed.
  // Back-navigation resets selectedHour to null, which prevents this
  // effect from firing when the user returns to step 2.
  useEffect(() => {
    if (step !== 2 || !selectedDay || selectedHour === null) return;
    const timer = window.setTimeout(() => setStep(3), AUTO_ADVANCE_MS);
    return () => window.clearTimeout(timer);
  }, [selectedHour, selectedDay, step]);

  function getSlotStatus(hour: number): 'available' | 'full' {
    if (!selectedDay) return 'available';
    return (slots[getSlotKey(selectedDay, hour)] ?? 0) >= MAX_PER_SLOT ? 'full' : 'available';
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    if (!selectedService || !selectedDay || selectedHour === null) return;

    setLoading(true);
    setSubmitErr('');

    const slotInfo = formatSlot(selectedHour);
    const dateObj = new Date(`${selectedDay}T12:00:00`);
    const dateLabel = dateObj.toLocaleDateString(lang === 'es' ? 'es-US' : 'en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
    });
    const svcName = lang === 'es' ? selectedService.name_es : selectedService.name_en;

    bookSlot(selectedDay, selectedHour);
    refreshSlots();

    const result = await sendLeadEmail({
      service: `${svcName} ($${selectedService.price})`,
      date: dateLabel,
      time: slotInfo.range,
      name: form.name,
      phone: form.phone,
      email: form.email,
      notes: form.notes,
      lang,
    });

    setLoading(false);

    if (result.ok) {
      setStep(4);
    } else {
      setSubmitErr(
        lang === 'es'
          ? 'Error al enviar. Por favor contactanos por WhatsApp.'
          : 'Error submitting. Please contact us via WhatsApp.',
      );
    }
  }

  const selectedSlotInfo = selectedHour !== null ? formatSlot(selectedHour) : null;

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
            {STEP_DEFS.map(s => (
              <div
                key={s.n}
                className={[
                  'rn-booking-step',
                  step >= s.n ? 'rn-booking-step--done' : '',
                  step === s.n ? 'rn-booking-step--active' : '',
                ].join(' ')}
              >
                <div className="rn-booking-step__num">{step > s.n ? '✓' : s.n}</div>
                <span>{t(s.key)}</span>
                {s.n < 4 && <div className="rn-booking-step__line" />}
              </div>
            ))}
          </div>

          <div className="rn-booking-content reveal">

            {/* ── Step 1: Choose Service ─────────────────────────────────── */}
            {step === 1 && (
              <div>
                <h2>{t('step1_h2')}</h2>
                <p className="rn-booking-step-hint">
                  {lang === 'es'
                    ? 'Selecciona un servicio para continuar automáticamente.'
                    : 'Select a service to continue automatically.'}
                </p>
                <div className="rn-booking-services">
                  {TYPED_SERVICES.map(s => (
                    <button
                      key={s.id}
                      id={`service-${s.id}`}
                      className={[
                        'rn-booking-service-btn',
                        selectedService?.id === s.id ? 'rn-booking-service-btn--active' : '',
                      ].join(' ')}
                      onClick={() => setSelectedService(s)}
                    >
                      <div className="rn-booking-service-btn__main">
                        <span className="rn-booking-service-btn__name">
                          {lang === 'es' ? s.name_es : s.name_en}
                        </span>
                        <span className="rn-booking-service-btn__price">${s.price}</span>
                      </div>
                      <span className="rn-booking-service-btn__blurb">
                        {lang === 'es' ? s.blurb_es : s.blurb_en}
                      </span>
                      {s.duration_min > 0 && (
                        <span className="rn-booking-service-btn__dur">
                          {s.duration_min} {t('min_label')} &middot;{' '}
                          {lang === 'es' ? 'turno 2h' : '2h slot'}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* ── Step 2: Pick a Time ────────────────────────────────────── */}
            {step === 2 && selectedService && (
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
                    const ds = toDateStr(d);
                    const allFull = SLOT_HOURS.every(
                      h => (slots[getSlotKey(ds, h)] ?? 0) >= MAX_PER_SLOT,
                    );
                    const dayName = d.toLocaleDateString(
                      lang === 'es' ? 'es-US' : 'en-US',
                      { weekday: 'short' },
                    );
                    const month = d.toLocaleDateString(
                      lang === 'es' ? 'es-US' : 'en-US',
                      { month: 'short' },
                    );
                    return (
                      <button
                        key={ds}
                        id={`day-${ds}`}
                        className={[
                          'rn-booking-day',
                          selectedDay === ds ? 'rn-booking-day--active' : '',
                          allFull ? 'rn-booking-day--full' : '',
                          d.getDay() === 6 ? 'rn-booking-day--saturday' : '',
                        ].join(' ')}
                        disabled={allFull}
                        onClick={() => { setSelectedDay(ds); setSelectedHour(null); refreshSlots(); }}
                      >
                        <span className="rn-booking-day__name">{dayName}</span>
                        <span className="rn-booking-day__num">{d.getDate()}</span>
                        <span className="rn-booking-day__month">{month}</span>
                        {allFull && (
                          <span className="rn-booking-day__full-badge">
                            {lang === 'es' ? 'Lleno' : 'Full'}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {selectedDay && (
                  <div className="rn-booking-slots">
                    <div className="rn-booking-slots__label">
                      <span>
                        {lang === 'es'
                          ? 'Turnos disponibles - 2 horas c/u'
                          : 'Available slots - 2 hours each'}
                      </span>
                      <span className="rn-booking-slots__legend">
                        <span className="rn-booking-slots__dot rn-booking-slots__dot--open" />
                        {lang === 'es' ? 'Disponible' : 'Available'}
                        <span
                          className="rn-booking-slots__dot rn-booking-slots__dot--full"
                          style={{ marginLeft: '.75rem' }}
                        />
                        {lang === 'es' ? 'Lleno' : 'Full'}
                      </span>
                    </div>
                    <div className="rn-booking-slots__grid">
                      {SLOT_HOURS.map(h => {
                        const full = getSlotStatus(h) === 'full';
                        const active = selectedHour === h;
                        const slot = formatSlot(h);
                        return (
                          <button
                            key={h}
                            id={`slot-${h}`}
                            className={[
                              'rn-booking-slot',
                              active ? 'rn-booking-slot--active' : '',
                              full ? 'rn-booking-slot--full' : '',
                            ].join(' ')}
                            disabled={full}
                            onClick={() => { if (!full) setSelectedHour(h); }}
                          >
                            <span className="rn-booking-slot__label">{slot.label}</span>
                            <span className="rn-booking-slot__range">{slot.range}</span>
                            {full ? (
                              <span className="rn-booking-slot__status rn-booking-slot__status--full">
                                {lang === 'es' ? '✕ Lleno' : '✕ Full'}
                              </span>
                            ) : (
                              <span className="rn-booking-slot__status rn-booking-slot__status--open">
                                {lang === 'es' ? '✓ Disponible' : '✓ Open'}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="rn-booking-nav">
                  {/* Back resets selectedService so auto-advance doesn't re-fire on step 1 */}
                  <button
                    className="btn btn--outline"
                    id="step2-back"
                    onClick={() => { setStep(1); setSelectedService(null); }}
                  >
                    &larr; {t('back_btn')}
                  </button>
                  {selectedDay && selectedHour === null && (
                    <span className="rn-booking-nav__hint">
                      {lang === 'es' ? 'Elige un turno para continuar' : 'Pick a slot to continue'}
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* ── Step 3: Your Details ───────────────────────────────────── */}
            {step === 3 && selectedService && selectedDay && selectedSlotInfo && (
              <div>
                <h2>{t('step3_h2')}</h2>
                <div className="rn-booking-summary-card">
                  <div className="rn-booking-summary-card__row">
                    <span>{lang === 'es' ? 'Servicio' : 'Service'}</span>
                    <strong>{lang === 'es' ? selectedService.name_es : selectedService.name_en}</strong>
                  </div>
                  <div className="rn-booking-summary-card__row">
                    <span>{lang === 'es' ? 'Fecha' : 'Date'}</span>
                    <strong>
                      {new Date(`${selectedDay}T12:00:00`).toLocaleDateString(
                        lang === 'es' ? 'es-US' : 'en-US',
                        { weekday: 'long', month: 'long', day: 'numeric' },
                      )}
                    </strong>
                  </div>
                  <div className="rn-booking-summary-card__row">
                    <span>{lang === 'es' ? 'Turno' : 'Slot'}</span>
                    <strong>{selectedSlotInfo.range}</strong>
                  </div>
                  <div className="rn-booking-summary-card__row">
                    <span>Total</span>
                    <strong className="rn-booking-summary-card__price">${selectedService.price}</strong>
                  </div>
                </div>

                <form className="rn-booking-form-fields" id="booking-form" onSubmit={handleSubmit}>
                  <div className="rn-booking-field">
                    <label htmlFor="field-name">{t('form_name')} *</label>
                    <input
                      id="field-name"
                      type="text"
                      required
                      autoComplete="name"
                      value={form.name}
                      onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                    />
                  </div>
                  <div className="rn-booking-field">
                    <label htmlFor="field-phone">{t('form_phone')} *</label>
                    <input
                      id="field-phone"
                      type="tel"
                      required
                      autoComplete="tel"
                      value={form.phone}
                      onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
                    />
                  </div>
                  <div className="rn-booking-field rn-booking-field--full">
                    <label htmlFor="field-email">{t('form_email')}</label>
                    <input
                      id="field-email"
                      type="email"
                      autoComplete="email"
                      value={form.email}
                      onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                    />
                  </div>
                  <div className="rn-booking-field rn-booking-field--full">
                    <label htmlFor="field-notes">{t('form_notes')}</label>
                    <textarea
                      id="field-notes"
                      rows={3}
                      value={form.notes}
                      onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                    />
                  </div>
                  {submitErr && (
                    <div className="rn-booking-field rn-booking-field--full">
                      <p className="rn-booking-error">{submitErr}</p>
                    </div>
                  )}
                  <div className="rn-booking-nav">
                    {/* Back resets selectedHour so auto-advance doesn't re-fire on step 2 */}
                    <button
                      type="button"
                      className="btn btn--outline"
                      id="step3-back"
                      onClick={() => { setStep(2); setSelectedHour(null); }}
                    >
                      &larr; {t('back_btn')}
                    </button>
                    <button
                      type="submit"
                      className="btn btn--rose"
                      id="step3-submit"
                      disabled={loading}
                    >
                      {loading ? (
                        <span className="rn-booking-spinner">
                          <span className="rn-booking-spinner__dot" />
                          {lang === 'es' ? 'Enviando...' : 'Sending...'}
                        </span>
                      ) : (
                        t('submit_btn')
                      )}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* ── Step 4: Confirmation ───────────────────────────────────── */}
            {step === 4 && selectedService && selectedSlotInfo && (
              <div className="rn-booking-confirm">
                <div className="rn-booking-confirm__icon">&#10003;</div>
                <h2>{t('confirm_h2')}</h2>
                <p>{t('confirm_sub')}</p>
                <div className="rn-booking-confirm__details">
                  <div>
                    <span>{lang === 'es' ? 'Nombre' : 'Name'}</span>
                    <strong>{form.name}</strong>
                  </div>
                  <div>
                    <span>{lang === 'es' ? 'Telefono' : 'Phone'}</span>
                    <strong>{form.phone}</strong>
                  </div>
                  <div>
                    <span>{lang === 'es' ? 'Servicio' : 'Service'}</span>
                    <strong>{lang === 'es' ? selectedService.name_es : selectedService.name_en}</strong>
                  </div>
                  <div>
                    <span>{lang === 'es' ? 'Fecha' : 'Date'}</span>
                    <strong>{selectedDay}</strong>
                  </div>
                  <div>
                    <span>{lang === 'es' ? 'Turno' : 'Slot'}</span>
                    <strong>{selectedSlotInfo.range}</strong>
                  </div>
                  <div>
                    <span>Total</span>
                    <strong className="rn-booking-confirm__price">${selectedService.price}</strong>
                  </div>
                </div>
                <div className="rn-booking-confirm__actions">
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn--rose"
                    id="confirm-wa-btn"
                  >
                    <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18">
                      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
                    </svg>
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
      <a
        href={waUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="rn-wa"
        aria-label="WhatsApp"
        id="float-wa-booking"
      >
        <svg viewBox="0 0 24 24" fill="currentColor">
          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
        </svg>
      </a>
    </>
  );
}
