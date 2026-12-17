import { Check, Copy, ExternalLink, Lock, X } from 'lucide-react';
import { useState } from 'react';
import { submitEnrollmentRequest } from '../services/portalService';
import { MockTest, PortalConfig, TestEnrollment } from '../types';

interface UnlockModalProps {
  test: MockTest;
  config: PortalConfig;
  user: { uid: string; email: string; displayName: string } | null;
  existingEnrollment?: TestEnrollment;
  onLogin: () => Promise<void>;
  onSubmitted: () => Promise<void>;
  onClose: () => void;
}

export function UnlockModal({
  test,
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

  const handleCopyUpi = () => {
    if (!config.upiId) return;
    void navigator.clipboard.writeText(config.upiId);
    setCopiedUpi(true);
    setTimeout(() => setCopiedUpi(false), 2000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (utrReference.trim().length < 4) {
      setErrorMsg('Please enter a valid Transaction / UTR Reference ID (at least 4 characters).');
      return;
    }
    setSubmitting(true);
    setErrorMsg('');
    try {
      await submitEnrollmentRequest({
        uid: user.uid,
        userName: user.displayName || 'Student',
        userEmail: user.email,
        test,
        utrReference: utrReference.trim(),
      });
      setSuccessMsg('Payment reference submitted! Admin verification will unlock this test shortly.');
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
            <p className="text-xs font-medium text-slate-500">Premium Mock Test Access</p>
            <h3 className="text-lg font-bold text-[#1A2327] mt-0.5">{test.title}</h3>
            <p className="text-sm font-mono tabular-nums font-semibold text-[#2E7D20] mt-1">
              Fee: ₹{test.priceInr}
            </p>
          </div>
        </div>

        {!config.paymentsEnabled ? (
          <div className="mt-5 p-4 rounded-lg bg-slate-50 border border-slate-200 text-sm text-slate-700 space-y-2">
            <p className="font-semibold text-[#1A2327]">
              Online Payment Collection Not Yet Activated
            </p>
            <p>
              This test is marked as Paid by the coaching administrator, and online payment instructions are currently being configured. You can attempt all Free Mock Tests immediately or contact Agri Lakshya for batch access.
            </p>
          </div>
        ) : existingEnrollment?.status === 'pending' ? (
          <div className="mt-5 p-4 rounded-lg bg-amber-50 border border-amber-200 text-sm text-amber-900">
            <p className="font-semibold">Verification Pending</p>
            <p className="mt-1">
              Your UTR Reference (<span className="font-mono">{existingEnrollment.utrReference}</span>) has been received and is awaiting admin approval.
            </p>
          </div>
        ) : !user ? (
          <div className="mt-5 p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-3">
            <p className="text-sm text-slate-700">
              Please sign in with Google first so we can link your paid test unlock to your student account.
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
              {config.upiId && (
                <div className="flex items-center justify-between gap-2 bg-white border border-slate-200 rounded-lg px-3 py-2">
                  <div>
                    <p className="text-xs text-slate-500">
                      UPI ID ({config.upiPayeeName || 'Agri Lakshya'})
                    </p>
                    <p className="font-mono font-semibold text-[#1A2327]">{config.upiId}</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyUpi}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 rounded-md text-[#1A2327]"
                  >
                    {copiedUpi ? <Check className="w-3.5 h-3.5 text-[#2E7D20]" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedUpi ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
              )}
              {config.razorpayLink && (
                <a
                  href={config.razorpayLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#2E7D20] hover:bg-[#256619] rounded-lg"
                >
                  <span>Pay ₹{test.priceInr} Online</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>

            {successMsg ? (
              <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-900">
                {successMsg}
              </div>
            ) : (
              <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    UPI UTR / Transaction Reference Number
                  </label>
                  <input
                    type="text"
                    required
                    value={utrReference}
                    onChange={(e) => setUtrReference(e.target.value)}
                    placeholder="e.g. 412895012345"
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
