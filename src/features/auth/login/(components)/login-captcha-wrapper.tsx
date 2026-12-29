'use client';

import { GoogleReCaptchaProvider } from 'react-google-recaptcha-v3';
import { SKIP_CAPTCHA_TOKEN } from '../login-captcha';
import { LoginForm } from './login-form';

export function LoginCaptchaWrapper() {
  if (SKIP_CAPTCHA_TOKEN) return <LoginForm />;

  return (
    <GoogleReCaptchaProvider
      reCaptchaKey={process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY ?? ''}
    >
      <LoginForm />
    </GoogleReCaptchaProvider>
  );
}
