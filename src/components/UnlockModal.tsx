import { Check, Copy, ExternalLink, Lock, Smartphone, X } from 'lucide-react';
import { useState } from 'react';
import { submitEnrollmentRequest } from '../services/portalService';
import { PortalConfig, TestEnrollment } from '../types';

export interface UnlockableItem {
  id: string;
  title: string;
  priceInr: number;
  kindLabel: string;
}

interface UnlockModalProps {
  item: UnlockableItem;
  config: PortalConfig;
  user: { uid: string; email: string; displayName: string } | null;
  existingEnrollment?: TestEnrollment;
  onLogin: () => Promise<void>;
  onSubmitted: () => Promise<void>;
  onClose: () => void;
}

export function UnlockModal({
  item,
  config,
  user,
  existingEnrollment,
  onLogin,
  onSubmitted,
  onClose,
}: UnlockModalProps) {
  const [utrReference, setUtrReference] = useState('');
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const cleanUpi = config.upiId.trim();
  const cleanRazorpay = config.razorpayLink.trim();
  const hasAnyPaymentChannel = Boolean(cleanUpi || cleanRazorpay);

  const upiDeepLink = cleanUpi
    ? `upi://pay?pa=${encodeURIComponent(cleanUpi)}&pn=${encodeURIComponent(
        config.upiPayeeName || 'Agri Lakshya'
      )}&am=${encodeURIComponent(String(item.priceInr))}&cu=INR&tn=${encodeURIComponent(
        item.title.slice(0, 40)
      )}`
    : '';

  const handleCopyUpi = () => {
    if (!cleanUpi) return;
    void navigator.clipboard.writeText(cleanUpi);
    setCopiedUpi(true);
    setTimeout(() => setCopiedUpi(false), 2000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (utrReference.trim().length < 4) {
      setErrorMsg(
        'Please enter a valid UPI UTR or Razorpay Payment ID (at least 4 characters).'
      );
      return;
    }
    setSubmitting(true);
    setErrorMsg('');
    try {
      await submitEnrollmentRequest({
        uid: user.uid,
        userName: user.displayName || 'Student',
        userEmail: user.email,
        itemId: item.id,
        itemTitle: item.title,
        priceInr: item.priceInr,
        utrReference: utrReference.trim(),
      });
      setSuccessMsg(
        'Payment reference submitted! Admin verification will unlock this item shortly.'
      );
      await onSubmitted();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to submit payment reference.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6 shadow-xl relative">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-4 right-4 p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-lg bg-amber-50 text-amber-700 border border-amber-200 shrink-0">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">Premium {item.kindLabel} Access</p>
            <h3 className="text-lg font-bold text-[#1A2327] mt-0.5">{item.title}</h3>
            <p className="text-sm font-mono tabular-nums font-semibold text-[#2E7D20] mt-1">
              Fee: ₹{item.priceInr}
            </p>
          </div>
        </div>

        {!config.paymentsEnabled ? (
          <div className="mt-5 p-4 rounded-lg bg-slate-50 border border-slate-200 text-sm text-slate-700 space-y-2">
            <p className="font-semibold text-[#1A2327]">
              Online Payment Collection Paused
            </p>
            <p>
              Online payment checkout is currently paused by the administrator. Please contact{' '}
              <span className="font-mono text-xs">{config.contactEmail || 'Agri Lakshya'}</span>{' '}
              for manual batch activation or practice all Free mock tests immediately.
            </p>
          </div>
        ) : existingEnrollment?.status === 'pending' ? (
          <div className="mt-5 p-4 rounded-lg bg-amber-50 border border-amber-200 text-sm text-amber-900">
            <p className="font-semibold">Verification Pending</p>
            <p className="mt-1">
              Your Payment Reference (<span className="font-mono">{existingEnrollment.utrReference}</span>) has been received and is awaiting admin approval.
            </p>
          </div>
        ) : !user ? (
          <div className="mt-5 p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-3">
            <p className="text-sm text-slate-700">
              Please sign in with Google first so we can link your purchase and unlock request to your student account.
            </p>
            <button
              type="button"
              onClick={() => void onLogin()}
              className="w-full py-2.5 px-4 rounded-lg bg-[#1A2327] hover:bg-slate-800 text-white text-sm font-semibold transition-colors"
            >
              Sign In with Google to Continue
            </button>
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-3 text-sm">
              <p className="text-slate-700">{config.paymentInstructions}</p>

              {!hasAnyPaymentChannel && (
                <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
                  Admin has not added a Razorpay Link or UPI ID in Portal Settings yet. If you have already paid via Agri Lakshya helpline ({config.contactEmail || 'coaching office'}), submit your UTR / receipt ID below.
                </div>
              )}

              {cleanUpi && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 bg-white border border-slate-200 rounded-lg px-3 py-2">
                    <div>
                      <p className="text-xs text-slate-500">
                        UPI ID ({config.upiPayeeName || 'Agri Lakshya'})
                      </p>
                      <p className="font-mono font-semibold text-[#1A2327]">{cleanUpi}</p>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyUpi}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 rounded-md text-[#1A2327]"
                    >
                      {copiedUpi ? (
                        <Check className="w-3.5 h-3.5 text-[#2E7D20]" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>{copiedUpi ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2">
                {cleanRazorpay && (
                  <a
                    href={cleanRazorpay}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#2E7D20] hover:bg-[#256619] rounded-lg"
                  >
                    <span>Pay ₹{item.priceInr} via Razorpay</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}

                {upiDeepLink && (
                  <a
                    href={upiDeepLink}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#1A2327] bg-white border border-slate-300 hover:bg-slate-100 rounded-lg"
                  >
                    <Smartphone className="w-3.5 h-3.5 text-[#2E7D20]" />
                    <span>Open UPI App (₹{item.priceInr})</span>
                  </a>
                )}
              </div>
            </div>

            {successMsg ? (
              <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-900">
                {successMsg}
              </div>
            ) : (
              <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    UPI UTR / Razorpay Payment ID
                  </label>
                  <input
                    type="text"
                    required
                    value={utrReference}
                    onChange={(e) => setUtrReference(e.target.value)}
                    placeholder="e.g. 412895012345 or pay_Qx92k8..."
                    className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2E7D20]/30 focus:border-[#2E7D20]"
                  />
                </div>
                {errorMsg && <p className="text-xs text-red-600">{errorMsg}</p>}
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 px-4 rounded-lg bg-[#2E7D20] hover:bg-[#256619] disabled:opacity-60 text-white text-sm font-semibold transition-colors"
                >
                  {submitting ? 'Submitting...' : 'Submit Payment Reference'}
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
