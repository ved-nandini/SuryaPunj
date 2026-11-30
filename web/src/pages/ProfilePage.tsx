import {
  CheckCircle2,
  Clock,
  Lock,
  LogOut,
  ShieldCheck,
  Sparkles,
  Unlock,
  XCircle,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { listUserSubmissions } from '../lib/storeService';
import type { KarmaSubmission } from '../types/models';

export function ProfilePage() {
  const { t } = useLanguage();
  const { user, isKarmaAdmin, isMasterAdmin, signOut } = useAuth();
  const navigate = useNavigate();
  const [submissions, setSubmissions] = useState<KarmaSubmission[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    listUserSubmissions(user.uid)
      .then(setSubmissions)
      .finally(() => setLoading(false));
  }, [user?.uid]);

  if (!user) return null;

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  return (
    <div className="space-y-4">
      {/* Global Profile Header */}
      <section className="rounded-3xl border border-amber-200 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-4">
          {user.photoURL ? (
            <img
              src={user.photoURL}
              alt={user.displayName}
              className="h-16 w-16 rounded-full border-2 border-amber-300 object-cover"
            />
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-amber-500 to-red-800 text-2xl font-extrabold text-white">
              {user.displayName.charAt(0).toUpperCase()}
            </div>
          )}

          <div className="min-w-0 flex-1">
            <h2 className="truncate text-base font-extrabold text-slate-900 sm:text-lg">{user.displayName}</h2>
            <p className="truncate text-xs text-slate-500">{user.email}</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold text-amber-900">
                {t.profile.roleLabel}: {t.profile.roles[user.role]}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                  user.karmaDirectoryPaid || isKarmaAdmin
                    ? 'bg-emerald-100 text-emerald-900'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {user.karmaDirectoryPaid || isKarmaAdmin ? (
                  <Unlock className="h-2.5 w-2.5" />
                ) : (
                  <Lock className="h-2.5 w-2.5" />
                )}
                {user.karmaDirectoryPaid || isKarmaAdmin ? t.profile.accessUnlocked : t.profile.accessLocked}
              </span>
            </div>
          </div>
        </div>

        <p className="mt-3 rounded-xl bg-amber-50/70 px-3 py-2 text-[11px] font-medium text-amber-900">
          {t.profile.globalNote}
        </p>

        {/* Actions (Admin panel only if authorized, plus Sign Out — no role switching) */}
        <div className="mt-4 flex flex-wrap gap-2">
          {(isKarmaAdmin || isMasterAdmin) && (
            <button
              type="button"
              onClick={() => navigate('/admin')}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-2xl bg-red-800 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-red-900"
            >
              {isMasterAdmin ? <Sparkles className="h-4 w-4" /> : <ShieldCheck className="h-4 w-4" />}
              <span>{isMasterAdmin ? t.profile.openMasterPanel : t.profile.openAdminPanel}</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-1.5 rounded-2xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-bold text-red-800 hover:bg-red-100"
          >
            <LogOut className="h-4 w-4" />
            <span>{t.profile.signOut}</span>
          </button>
        </div>
      </section>

      {/* My Submissions */}
      <section className="rounded-3xl border border-amber-200 bg-white p-5 shadow-sm">
        <h3 className="text-sm font-extrabold text-slate-900 sm:text-base">{t.profile.mySubmissions}</h3>

        {loading ? (
          <div className="mt-3 h-24 animate-pulse rounded-2xl bg-amber-50" />
        ) : submissions.length === 0 ? (
          <p className="mt-3 text-xs text-slate-500">{t.profile.noSubmissions}</p>
        ) : (
          <div className="mt-3 space-y-2.5">
            {submissions.map((sub) => {
              const title =
                sub.matrimonial?.candidateName ||
                sub.studentAward?.studentName ||
                sub.samajGaurav?.nomineeName ||
                sub.enquiry?.fullName ||
                sub.refCode;
              return (
                <div
                  key={sub.id}
                  className="flex items-center justify-between gap-2 rounded-2xl border border-amber-100 bg-amber-50/30 p-3"
                >
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold text-amber-700">
                      {sub.refCode} • {t.forms.categories[sub.formType]}
                    </span>
                    <h4 className="truncate text-xs font-extrabold text-slate-800 sm:text-sm">{title}</h4>
                  </div>

                  <span
                    className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold ${
                      sub.status === 'approved'
                        ? 'bg-emerald-100 text-emerald-900'
                        : sub.status === 'rejected'
                          ? 'bg-red-100 text-red-800'
                          : 'bg-yellow-100 text-yellow-900'
                    }`}
                  >
                    {sub.status === 'approved' && <CheckCircle2 className="h-3 w-3" />}
                    {sub.status === 'pending' && <Clock className="h-3 w-3" />}
                    {sub.status === 'rejected' && <XCircle className="h-3 w-3" />}
                    {t.profile.status[sub.status]}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
