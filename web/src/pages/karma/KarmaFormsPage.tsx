import { Check, Share2 } from 'lucide-react';
import { useState } from 'react';
import { RegistrationFormPanel } from '../../components/RegistrationFormPanel';
import { useLanguage } from '../../context/LanguageContext';

export function KarmaFormsPage() {
  const { lang } = useLanguage();
  const [copiedLink, setCopiedLink] = useState(false);

  const handleCopyPublicLink = () => {
    const shareUrl =
      typeof window !== 'undefined' && window.location.origin
        ? `${window.location.origin}${import.meta.env.BASE_URL.replace(/\/+$/, '')}/register`
        : 'https://suryapunj.org/register';
    navigator.clipboard.writeText(shareUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-300/70 bg-amber-50/80 px-4 py-2.5 text-xs">
        <span className="font-bold text-amber-950">
          {lang === 'hi'
            ? 'बिना लॉगिन त्वरित पंजीयन शेयर करने हेतु पब्लिक लिंक:'
            : 'Shareable direct no-login registration link:'}
        </span>
        <button
          type="button"
          onClick={handleCopyPublicLink}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-amber-400 bg-white px-3 py-1.5 text-xs font-extrabold text-[#0b2c5d] shadow-xs hover:bg-amber-100"
        >
          {copiedLink ? <Check className="h-3.5 w-3.5 text-emerald-700" /> : <Share2 className="h-3.5 w-3.5 text-amber-700" />}
          <span>
            {copiedLink
              ? lang === 'hi'
                ? 'लिंक कॉपी हुआ!'
                : 'Link Copied!'
              : lang === 'hi'
                ? 'शेयर लिंक कॉपी करें (/register)'
                : 'Copy Public Link (/register)'}
          </span>
        </button>
      </div>

      <RegistrationFormPanel allowGuest={false} initialType="matrimonial" requirePhotoForMatrimonial />
    </div>
  );
}
