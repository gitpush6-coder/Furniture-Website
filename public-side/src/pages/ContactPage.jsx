import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  MapPin,
  Phone,
  Mail,
  Clock,
  CheckCircle2,
  Send,
  Sparkles,
  AlertCircle,
  Loader2,
  MessageSquare,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { usePwa } from '../context/PwaContext';
import { OfflineConnectionCard } from '../components/pwa/OfflineConnectionCard';
import {
  generateMessageId,
  submitContactMessage,
  validateContactMessageInput,
} from '../services/messageService';

const INITIAL_FORM = {
  name: '',
  email: '',
  phone: '',
  subject: '',
  studio: 'Bengaluru Flagship - Indiranagar',
  message: '',
};

export const ContactPage = () => {
  const { isAuthenticated } = useAuth();
  const { addToast } = useToast();
  const { isOnline, setActiveOperation } = usePwa();
  const [formSubmitted, setFormSubmitted] = useState(false);
  const [submittedRecord, setSubmittedRecord] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formData, setFormData] = useState(INITIAL_FORM);

  const submittingRef = useRef(false);
  const draftMessageIdRef = useRef(generateMessageId());

  useEffect(() => {
    document.title = 'Contact & Experience Studios | AP Furniture';
  }, []);

  useEffect(() => {
    setActiveOperation('contact_submit', submitting);
    return () => setActiveOperation('contact_submit', false);
  }, [submitting, setActiveOperation]);

  const updateField = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    if (submitError) setSubmitError(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submittingRef.current || submitting) return;

    if (!isOnline || navigator.onLine === false) {
      addToast({
        title: 'Internet Connection Required',
        message: 'Connect to the internet to submit your inquiry to our concierge team.',
        type: 'error',
      });
      return;
    }

    const validation = validateContactMessageInput(formData);
    if (!validation.valid) {
      setFieldErrors(validation.errors);
      setSubmitError(Object.values(validation.errors)[0]);
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    setSubmitError(null);
    setFieldErrors({});

    try {
      const saved = await submitContactMessage(formData, draftMessageIdRef.current);
      setSubmittedRecord(saved);
      setFormSubmitted(true);
      draftMessageIdRef.current = generateMessageId();
      addToast({
        title: 'Message Sent',
        message: 'Thank you for contacting AP Furniture. We have saved your inquiry.',
        type: 'success',
      });
    } catch (err) {
      if (err?.fieldErrors) {
        setFieldErrors(err.fieldErrors);
      }
      const msg = err?.message || 'Unable to send your message right now. Please try again.';
      setSubmitError(msg);
      addToast({
        title: 'Submission Failed',
        message: msg,
        type: 'error',
      });
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  const handleSendAnother = () => {
    setFormData(INITIAL_FORM);
    setSubmittedRecord(null);
    setFieldErrors({});
    setSubmitError(null);
    draftMessageIdRef.current = generateMessageId();
    setFormSubmitted(false);
  };

  const studios = [
    {
      city: 'Bengaluru',
      name: 'Indiranagar Flagship Studio',
      address: 'Plot 742, 100 Feet Road, HAL 2nd Stage, Indiranagar, Bengaluru 560038',
      phone: '+91 (080) 4123-8890',
      email: 'bengaluru@apfurniture.com',
      hours: '10:00 AM – 8:30 PM (Open 7 Days)',
    },
    {
      city: 'Hyderabad',
      name: 'Jubilee Hills Experience Centre',
      address: 'Road No. 36, Near Peddamma Temple, Jubilee Hills, Hyderabad 500033',
      phone: '+91 (040) 2988-4421',
      email: 'hyderabad@apfurniture.com',
      hours: '10:30 AM – 8:30 PM (Open 7 Days)',
    },
    {
      city: 'Mumbai',
      name: 'BKC Design Salon',
      address: 'Ground Floor, The Capital, G Block, Bandra Kurla Complex, Mumbai 400051',
      phone: '+91 (022) 6755-1200',
      email: 'mumbai@apfurniture.com',
      hours: '11:00 AM – 9:00 PM (Open 7 Days)',
    },
  ];

  return (
    <main className="min-h-screen bg-[#FAF9F6] py-12 sm:py-16">
      <div className="container-custom">
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-14">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-secondary border border-accent/30 text-xs font-semibold text-primary mb-3">
            <Sparkles className="w-3.5 h-3.5 text-accent" />
            <span>BESPOKE DESIGN CONCIERGE</span>
          </div>
          <h1 className="font-serif text-4xl sm:text-5xl font-bold text-primary">
            Visit Our Studios or Connect With Us
          </h1>
          <p className="text-brandText-muted text-base mt-3 leading-relaxed">
            Touch our sustainably harvested hardwoods, experience our linen upholstery, or schedule a personalized space-planning consultation with our interior architects.
          </p>
        </div>

        {/* Experience Studios Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
          {studios.map((studio, idx) => (
            <div
              key={idx}
              className="bg-white rounded-3xl p-6 sm:p-7 border border-gray-100 shadow-soft hover:shadow-card transition-all duration-300 flex flex-col justify-between"
            >
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-accent">
                  {studio.city} Studio
                </span>
                <h3 className="font-serif text-xl font-bold text-primary mt-1">
                  {studio.name}
                </h3>

                <div className="mt-5 space-y-3 text-xs text-brandText">
                  <div className="flex items-start gap-2.5">
                    <MapPin className="w-4 h-4 text-accent flex-shrink-0 mt-0.5" />
                    <span className="leading-relaxed text-brandText-muted">{studio.address}</span>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <Phone className="w-4 h-4 text-accent flex-shrink-0" />
                    <span className="font-medium text-brandText">{studio.phone}</span>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <Mail className="w-4 h-4 text-accent flex-shrink-0" />
                    <span className="text-brandText-muted">{studio.email}</span>
                  </div>

                  <div className="flex items-center gap-2.5 pt-2 border-t border-gray-100">
                    <Clock className="w-4 h-4 text-accent flex-shrink-0" />
                    <span className="text-brandText-muted">{studio.hours}</span>
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-gray-100">
                <a
                  href={`tel:${studio.phone}`}
                  className="w-full btn-outline py-2.5 text-xs text-center block"
                >
                  Call Studio
                </a>
              </div>
            </div>
          ))}
        </div>

        {/* Consultation Booking Form */}
        <div className="max-w-3xl mx-auto bg-white rounded-3xl p-8 sm:p-12 border border-gray-200/80 shadow-elevated">
          <div className="text-center mb-8">
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-primary">
              Book a Complimentary Interior Consultation
            </h2>
            <p className="text-xs sm:text-sm text-brandText-muted mt-2">
              Share your room dimensions or aspirations. Our team will prepare custom 3D layouts and timber samples for your visit.
            </p>
          </div>

          {!isOnline && !formSubmitted ? (
            <OfflineConnectionCard
              title="Internet Required to Send Message"
              message="Concierge inquiries are saved directly to Cloud Firestore online. Any details you typed are kept intact until your connection returns."
            />
          ) : formSubmitted ? (
            <div className="p-8 bg-emerald-50 border border-emerald-200 rounded-2xl text-center text-emerald-800 space-y-4">
              <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
              <div className="space-y-1">
                <h4 className="font-serif text-xl font-bold">Message Received!</h4>
                <p className="text-xs sm:text-sm max-w-md mx-auto">
                  Thank you, <strong>{submittedRecord?.name || formData.name}</strong>. Our design concierge has received your inquiry{' '}
                  {submittedRecord?.messageId && (
                    <span className="font-mono font-semibold">({submittedRecord.messageId})</span>
                  )}{' '}
                  and will get back to you soon.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3">
                {isAuthenticated && submittedRecord?.customerUid && submittedRecord?.messageId && (
                  <Link
                    to={`/my-messages/${encodeURIComponent(submittedRecord.messageId)}`}
                    className="btn-primary px-5 py-2.5 text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>Track Inquiry Status</span>
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleSendAnother}
                  className="btn-secondary px-5 py-2.5 text-xs font-semibold border border-emerald-300 bg-white hover:bg-emerald-50"
                >
                  Send Another Message
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              {submitError && (
                <div
                  role="alert"
                  className="p-4 rounded-2xl bg-red-50 border border-red-200 text-xs sm:text-sm text-red-800 flex items-start gap-2.5"
                >
                  <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
                  <span>{submitError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="contact-name"
                    className="block text-xs font-semibold text-brandText uppercase tracking-wider mb-1"
                  >
                    Your Name *
                  </label>
                  <input
                    id="contact-name"
                    name="name"
                    type="text"
                    required
                    maxLength={120}
                    value={formData.name}
                    onChange={(e) => updateField('name', e.target.value)}
                    placeholder="e.g. Arjun Patel"
                    className={`w-full px-4 py-3 bg-[#FAF9F6] border rounded-xl text-sm text-brandText focus:outline-none focus:border-primary ${
                      fieldErrors.name ? 'border-red-400' : 'border-gray-200'
                    }`}
                  />
                  {fieldErrors.name && (
                    <p className="text-xs text-red-600 mt-1">{fieldErrors.name}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="contact-phone"
                    className="block text-xs font-semibold text-brandText uppercase tracking-wider mb-1"
                  >
                    Phone Number (Optional)
                  </label>
                  <input
                    id="contact-phone"
                    name="phone"
                    type="tel"
                    maxLength={20}
                    value={formData.phone}
                    onChange={(e) => updateField('phone', e.target.value)}
                    placeholder="+91 98765 43210"
                    className={`w-full px-4 py-3 bg-[#FAF9F6] border rounded-xl text-sm text-brandText focus:outline-none focus:border-primary ${
                      fieldErrors.phone ? 'border-red-400' : 'border-gray-200'
                    }`}
                  />
                  {fieldErrors.phone && (
                    <p className="text-xs text-red-600 mt-1">{fieldErrors.phone}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="contact-email"
                    className="block text-xs font-semibold text-brandText uppercase tracking-wider mb-1"
                  >
                    Email Address *
                  </label>
                  <input
                    id="contact-email"
                    name="email"
                    type="email"
                    required
                    maxLength={160}
                    value={formData.email}
                    onChange={(e) => updateField('email', e.target.value)}
                    placeholder="arjun@example.com"
                    className={`w-full px-4 py-3 bg-[#FAF9F6] border rounded-xl text-sm text-brandText focus:outline-none focus:border-primary ${
                      fieldErrors.email ? 'border-red-400' : 'border-gray-200'
                    }`}
                  />
                  {fieldErrors.email && (
                    <p className="text-xs text-red-600 mt-1">{fieldErrors.email}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="contact-studio"
                    className="block text-xs font-semibold text-brandText uppercase tracking-wider mb-1"
                  >
                    Preferred Experience Studio
                  </label>
                  <select
                    id="contact-studio"
                    name="studio"
                    value={formData.studio}
                    onChange={(e) => updateField('studio', e.target.value)}
                    className="w-full px-4 py-3 bg-[#FAF9F6] border border-gray-200 rounded-xl text-sm text-brandText focus:outline-none focus:border-primary"
                  >
                    <option>Bengaluru Flagship - Indiranagar</option>
                    <option>Hyderabad Experience Centre - Jubilee Hills</option>
                    <option>Mumbai Design Salon - BKC</option>
                    <option>Virtual Consultation (Video Call)</option>
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="contact-subject"
                  className="block text-xs font-semibold text-brandText uppercase tracking-wider mb-1"
                >
                  Subject *
                </label>
                <input
                  id="contact-subject"
                  name="subject"
                  type="text"
                  required
                  maxLength={160}
                  value={formData.subject}
                  onChange={(e) => updateField('subject', e.target.value)}
                  placeholder="e.g. Custom Sofa Sizing or Living Room Consultation"
                  className={`w-full px-4 py-3 bg-[#FAF9F6] border rounded-xl text-sm text-brandText focus:outline-none focus:border-primary ${
                    fieldErrors.subject ? 'border-red-400' : 'border-gray-200'
                  }`}
                />
                {fieldErrors.subject && (
                  <p className="text-xs text-red-600 mt-1">{fieldErrors.subject}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="contact-message"
                  className="block text-xs font-semibold text-brandText uppercase tracking-wider mb-1"
                >
                  Message *
                </label>
                <textarea
                  id="contact-message"
                  name="message"
                  rows="4"
                  required
                  maxLength={3000}
                  value={formData.message}
                  onChange={(e) => updateField('message', e.target.value)}
                  placeholder="Share your furniture inquiry, room dimensions, or preferred consultation timeline..."
                  className={`w-full px-4 py-3 bg-[#FAF9F6] border rounded-xl text-sm text-brandText focus:outline-none focus:border-primary ${
                    fieldErrors.message ? 'border-red-400' : 'border-gray-200'
                  }`}
                />
                {fieldErrors.message && (
                  <p className="text-xs text-red-600 mt-1">{fieldErrors.message}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full btn-primary py-4 text-sm font-semibold flex items-center justify-center gap-2 mt-4 disabled:opacity-60"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                <span>{submitting ? 'Sending Message...' : 'Send Message'}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </main>
  );
};
