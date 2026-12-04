import { useState } from 'react';
import {
  LogIn,
  UserPlus,
  ShieldCheck,
  User,
  LogOut,
  AlertCircle,
  Eye,
  EyeOff,
  CheckCircle2,
  KeyRound,
} from 'lucide-react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useStore } from '../context/StoreContext.jsx';

export function LoginPage() {
  const { currentUser, login } = useStore();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const redirect = searchParams.get('redirect');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (currentUser) {
    if (redirect) return <Navigate to={redirect} replace />;
    return <Navigate to={currentUser.role === 'admin' ? '/admin' : '/'} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    const res = await login({ identifier, password });
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    if (redirect) navigate(redirect);
    else navigate(res.user.role === 'admin' ? '/admin' : '/');
  };

  const fillDemo = (role) => {
    setError('');
    if (role === 'admin') {
      setIdentifier('admin@novacart.in');
      setPassword('Admin@123');
    } else {
      setIdentifier('ayush@student.edu');
      setPassword('Customer@123');
    }
  };

  return (
    <div className="max-w-md mx-auto my-8 space-y-6">
      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6">
        <div className="text-center space-y-2">
          <div className="h-12 w-12 rounded-2xl bg-slate-900 text-sky-400 flex items-center justify-center mx-auto">
            <LogIn className="h-6 w-6" />
          </div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900">Sign In to NovaCart</h1>
          <p className="text-sm text-slate-500">
            Customers and Administrators can sign in using email or mobile number.
          </p>
        </div>

        {error && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 p-3.5 flex items-start gap-2.5 text-sm text-rose-700 font-medium">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Email or 10-Digit Mobile *
            </label>
            <input
              type="text"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="ayush@student.edu or 9876543210"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Password *</label>
            <div className="relative">
              <input
                type={showPass ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full pl-3.5 pr-10 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                aria-label="Toggle password visibility"
              >
                {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-slate-900 hover:bg-sky-700 text-white font-bold text-sm transition-colors cursor-pointer"
          >
            {submitting ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        {/* Quick Demo Credential Buttons */}
        <div className="pt-4 border-t border-slate-100 space-y-2.5">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 text-center">
            Quick Demo Accounts
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => fillDemo('customer')}
              className="px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
            >
              Fill Demo Customer
            </button>
            <button
              type="button"
              onClick={() => fillDemo('admin')}
              className="px-3 py-2 rounded-xl border border-sky-200 bg-sky-50/70 hover:bg-sky-100 text-xs font-semibold text-sky-800 cursor-pointer"
            >
              Fill Demo Admin
            </button>
          </div>
          <p className="text-[11px] text-slate-400 text-center">
            Customer: ayush@student.edu / Customer@123 <br />
            Admin: admin@novacart.in / Admin@123
          </p>
        </div>

        <div className="text-center text-sm text-slate-500">
          New customer?{' '}
          <Link to="/register" className="font-semibold text-sky-700 hover:underline">
            Create an account
          </Link>
        </div>
      </div>
    </div>
  );
}

export function RegisterPage() {
  const { currentUser, register } = useStore();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [otpStep, setOtpStep] = useState(false);
  const [otpInput, setOtpInput] = useState('');
  const [demoOtp] = useState('482910');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (currentUser) return <Navigate to="/" replace />;

  const handleInitialSubmit = (e) => {
    e.preventDefault();
    setError('');
    if (name.trim().length < 2) return setError('Full name must be at least 2 characters.');
    if (!email.trim() && !mobile.trim()) {
      return setError('Please provide an email address or 10-digit mobile number.');
    }
    if (password.length < 6) return setError('Password must be at least 6 characters.');
    if (password !== confirmPassword) return setError('Passwords do not match.');
    setOtpStep(true);
  };

  const handleCompleteRegistration = async (e) => {
    e.preventDefault();
    setError('');
    if (otpInput.trim() !== demoOtp) {
      setError(`Invalid OTP. For this demo, enter ${demoOtp}.`);
      return;
    }
    setSubmitting(true);
    const res = await register({ name, email, mobile, password, confirmPassword });
    setSubmitting(false);
    if (!res.ok) {
      setOtpStep(false);
      setError(res.error);
      return;
    }
    navigate('/');
  };

  return (
    <div className="max-w-md mx-auto my-8">
      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6">
        <div className="text-center space-y-2">
          <div className="h-12 w-12 rounded-2xl bg-slate-900 text-sky-400 flex items-center justify-center mx-auto">
            {otpStep ? <KeyRound className="h-6 w-6" /> : <UserPlus className="h-6 w-6" />}
          </div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900">
            {otpStep ? 'Verify Demo OTP' : 'Create Customer Account'}
          </h1>
          <p className="text-sm text-slate-500">
            {otpStep
              ? 'Enter the one-time password to activate your account.'
              : 'Register to place orders, track shipments, and save your delivery address.'}
          </p>
        </div>

        {error && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 p-3.5 flex items-start gap-2.5 text-sm text-rose-700 font-medium">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {!otpStep ? (
          <form onSubmit={handleInitialSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Full Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Priya Sharma"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Email Address *
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="priya@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                10-Digit Mobile Number *
              </label>
              <input
                type="tel"
                required
                maxLength={10}
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                placeholder="9876543211"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Password * (min 6 chars)
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Confirm Password *
              </label>
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-slate-900 hover:bg-sky-700 text-white font-bold text-sm transition-colors cursor-pointer"
            >
              Continue to OTP Verification
            </button>
          </form>
        ) : (
          <form onSubmit={handleCompleteRegistration} className="space-y-4">
            <div className="rounded-xl bg-sky-50 border border-sky-200 p-3 text-xs text-sky-900 flex items-center justify-between">
              <span>Simulated Demo OTP Code:</span>
              <button
                type="button"
                onClick={() => setOtpInput(demoOtp)}
                className="font-mono font-bold text-sm underline cursor-pointer"
              >
                {demoOtp} (Click to fill)
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Enter 6-Digit OTP *</label>
              <input
                type="text"
                required
                maxLength={6}
                value={otpInput}
                onChange={(e) => setOtpInput(e.target.value)}
                placeholder="482910"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-center font-mono text-lg tracking-widest"
              />
            </div>

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setOtpStep(false)}
                className="px-4 py-3 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 cursor-pointer"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 py-3 rounded-xl bg-slate-900 hover:bg-sky-700 text-white font-bold text-sm transition-colors cursor-pointer"
              >
                {submitting ? 'Creating Account...' : 'Verify & Register'}
              </button>
            </div>
          </form>
        )}

        <div className="text-center text-sm text-slate-500">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-sky-700 hover:underline">
            Sign in
          </Link>
        </div>
      </div>
    </div>
  );
}

export function ProfilePage() {
  const { currentUser, updateProfile, logout } = useStore();
  const navigate = useNavigate();

  const [name, setName] = useState(currentUser?.name || '');
  const [address, setAddress] = useState({
    street: currentUser?.address?.street || '',
    city: currentUser?.address?.city || '',
    state: currentUser?.address?.state || '',
    pinCode: currentUser?.address?.pinCode || '',
    landmark: currentUser?.address?.landmark || '',
  });
  const [saved, setSaved] = useState(false);

  if (!currentUser) {
    return <Navigate to="/login?redirect=/profile" replace />;
  }

  const handleSave = (e) => {
    e.preventDefault();
    const res = updateProfile({ name, address });
    if (res.ok) setSaved(true);
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-8">
      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-5">
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 rounded-2xl bg-slate-900 text-sky-400 flex items-center justify-center">
              <User className="h-7 w-7" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-extrabold text-slate-900">
                {currentUser.name}
              </h1>
              <div className="text-sm text-slate-500">
                {currentUser.email} • {currentUser.mobile}
              </div>
              <span className="inline-flex items-center gap-1 mt-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-sky-50 text-sky-700 border border-sky-200">
                <ShieldCheck className="h-3.5 w-3.5" />
                Role: {currentUser.role === 'admin' ? 'Administrator' : 'Customer'}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-sm font-semibold cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <h2 className="font-display font-bold text-slate-900">Account & Saved Delivery Address</h2>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Full Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => {
                setSaved(false);
                setName(e.target.value);
              }}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Street Address</label>
            <input
              type="text"
              value={address.street}
              onChange={(e) => {
                setSaved(false);
                setAddress((a) => ({ ...a, street: e.target.value }));
              }}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">City</label>
              <input
                type="text"
                value={address.city}
                onChange={(e) => {
                  setSaved(false);
                  setAddress((a) => ({ ...a, city: e.target.value }));
                }}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">State</label>
              <input
                type="text"
                value={address.state}
                onChange={(e) => {
                  setSaved(false);
                  setAddress((a) => ({ ...a, state: e.target.value }));
                }}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">PIN Code</label>
              <input
                type="text"
                maxLength={6}
                value={address.pinCode}
                onChange={(e) => {
                  setSaved(false);
                  setAddress((a) => ({ ...a, pinCode: e.target.value }));
                }}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            {saved ? (
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-600">
                <CheckCircle2 className="h-4 w-4" /> Profile saved
              </span>
            ) : (
              <span />
            )}
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-sky-700 text-white text-sm font-bold cursor-pointer"
            >
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
