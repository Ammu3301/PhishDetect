import { useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, Mail, Send, ShieldCheck } from 'lucide-react';
import type { AuthUser } from '../../shared/types.ts';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { api, ApiError } from '../services/api.ts';

interface ContactPageProps {
  user: AuthUser;
}

export function ContactPage({ user }: ContactPageProps) {
  const { t } = useLanguage();
  const [name, setName] = useState(user.fullName);
  const [email, setEmail] = useState(user.email);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);
    try {
      const res = await api.submitContact({
        name: name.trim(),
        email: email.trim(),
        subject: subject.trim(),
        message: message.trim(),
      });
      setSuccess(res.message);
      setSubject('');
      setMessage('');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to send your message.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <p className="text-sm font-medium text-[#60A5FA]">{t.contact.kicker}</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-white">
            {t.contact.heading}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#CBD5E1]">{t.contact.subtitle}</p>

          <div className="glass-panel mt-6 space-y-4 rounded-2xl p-5 text-sm text-[#CBD5E1]">
            <div className="flex items-start gap-3">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#60A5FA]" />
              <div>
                <p className="font-medium text-white">Project Inquiry Desk</p>
                <p className="mt-0.5 text-xs text-[#94A3B8]">
                  All messages are stored privately in the database for review.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 border-t border-[#3B82F6]/15 pt-4">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#60A5FA]" />
              <div>
                <p className="font-medium text-white">Responsible Reporting</p>
                <p className="mt-0.5 text-xs text-[#94A3B8]">
                  Never share passwords, PINs, or private banking information in a contact message.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-6 shadow-[0_20px_50px_rgba(0,0,0,0.72)] sm:p-8 lg:col-span-3">
          {error && (
            <div
              role="alert"
              className="mb-4 flex items-start gap-2.5 rounded-xl border border-[#EF4444]/50 bg-[#DC2626]/15 px-4 py-3 text-sm text-[#FCA5A5]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div
              role="status"
              className="mb-4 flex items-start gap-2.5 rounded-xl border border-[#16A34A]/50 bg-[#16A34A]/15 px-4 py-3 text-sm text-[#86EFAC]"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{success}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="contact-name" className="mb-1.5 block text-xs font-medium text-[#CBD5E1]">
                  {t.contact.yourName}
                </label>
                <input
                  id="contact-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl border border-[#3B82F6]/25 bg-[#070B12] px-3.5 py-2.5 text-sm text-white placeholder:text-[#475569] focus:border-[#3B82F6] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="contact-email" className="mb-1.5 block text-xs font-medium text-[#CBD5E1]">
                  {t.contact.email}
                </label>
                <input
                  id="contact-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-[#3B82F6]/25 bg-[#070B12] px-3.5 py-2.5 text-sm text-white placeholder:text-[#475569] focus:border-[#3B82F6] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="contact-subject" className="mb-1.5 block text-xs font-medium text-[#CBD5E1]">
                {t.contact.subject}
              </label>
              <input
                id="contact-subject"
                type="text"
                required
                minLength={3}
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Model feedback, false positive report, or inquiry"
                className="w-full rounded-xl border border-[#3B82F6]/25 bg-[#070B12] px-3.5 py-2.5 text-sm text-white placeholder:text-[#475569] focus:border-[#3B82F6] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="contact-message" className="mb-1.5 block text-xs font-medium text-[#CBD5E1]">
                {t.contact.message}
              </label>
              <textarea
                id="contact-message"
                rows={5}
                required
                minLength={10}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Share your feedback or question..."
                className="w-full resize-y rounded-xl border border-[#3B82F6]/25 bg-[#070B12] px-3.5 py-2.5 text-sm text-white placeholder:text-[#475569] focus:border-[#3B82F6] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-black-shadow inline-flex items-center gap-2 rounded-xl border border-[#60A5FA]/55 bg-[#2563EB] px-6 py-3 text-sm font-semibold text-white hover:bg-[#3B82F6] disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              {loading ? 'Sending...' : t.contact.sendBtn}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
