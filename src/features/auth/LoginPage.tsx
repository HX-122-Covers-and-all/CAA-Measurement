import { observer } from 'mobx-react-lite';
import { useState, type FormEvent } from 'react';
import { Navigate, useLocation } from 'react-router';
import { PROJECTS_PATH } from '@/app/routes';
import signInPhoto from '@/assets/sign-in.webp';
import { Logo } from '@/components/Logo';
import { Spinner } from '@/components/ui/Spinner';
import { useStores } from '@/hooks/useStores';

const FIELD =
  'h-11 w-full rounded-[10px] border border-slate-rule bg-white px-3.5 text-sm text-slate-ink outline-none ' +
  'transition-[border-color,box-shadow] placeholder:text-[#7b8498] focus:border-accent focus:ring-3 focus:ring-accent/15 ' +
  // Browsers tint fields they fill in. The tint cannot be turned off, only covered.
  'autofill:shadow-[inset_0_0_0_100px_#fff] autofill:[-webkit-text-fill-color:var(--color-slate-ink)]';

export const LoginPage = observer(function LoginPage() {
  const { auth } = useStores();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isShown, setIsShown] = useState(false);

  if (auth.user) {
    const from = (location.state as { from?: string } | null)?.from;
    return <Navigate to={from ?? PROJECTS_PATH} replace />;
  }

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void auth.signIn(email, password);
  };

  return (
    <div className="flex min-h-full bg-white text-slate-ink">
      {/* Positioned low so the cover stays in view when a wide screen crops the photo. */}
      <div className="relative hidden flex-1 bg-[#e9ebef] lg:block">
        <img src={signInPhoto} alt="" className="absolute inset-0 size-full object-cover object-[50%_85%]" />
      </div>

      <main className="flex w-full flex-col items-center px-6 py-10 leading-[normal] sm:px-20 lg:w-[560px] lg:shrink-0">
        <div className="flex h-[34px] w-full max-w-[400px] items-center">
          <Logo className="h-[22px]" />
        </div>
        <div className="mt-[68px] flex w-full max-w-[400px] flex-col gap-7">
          <div className="flex flex-col gap-1.5">
            <h1 className="text-[22px] font-bold sm:text-[24px]">Sign in to Measurement Engine</h1>
            <p className="text-[14px] text-slate-muted">Use your work account to open your projects.</p>
          </div>

          <form noValidate onSubmit={submit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="login-email" className="text-[13px] font-semibold">
                Email
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="username"
                placeholder="name@example.com"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  auth.clearError();
                }}
                className={FIELD}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="login-password" className="text-[13px] font-semibold">
                Password
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={isShown ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    auth.clearError();
                  }}
                  className={`${FIELD} pr-16`}
                />
                <button
                  type="button"
                  onClick={() => setIsShown((value) => !value)}
                  aria-label={isShown ? 'Hide password' : 'Show password'}
                  className="absolute top-1.5 right-1.5 h-8 cursor-pointer rounded-[7px] px-2.5 text-xs font-semibold text-accent"
                >
                  {isShown ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            {auth.error && (
              <p role="alert" className="text-[13px] text-[#b42318]">
                {auth.error}
              </p>
            )}

            <button
              type="submit"
              disabled={auth.isSigningIn}
              className="flex h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-[10px] bg-accent text-sm font-semibold text-white shadow-[0_1px_2px_rgb(47_91_211/0.35),0_4px_10px_rgb(47_91_211/0.18)] transition-colors hover:bg-accent-dark disabled:opacity-60"
            >
              {auth.isSigningIn && <Spinner className="size-4" />}
              Sign in
            </button>
          </form>
        </div>
      </main>
    </div>
  );
});
