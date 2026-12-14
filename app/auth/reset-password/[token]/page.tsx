'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Lock, Eye, EyeOff, Loader2, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '@/lib/api';

export default function ResetPasswordPage() {
  const params = useParams();
  const router = useRouter();
  const token = params.token as string;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    setEmail(new URLSearchParams(window.location.search).get('email') || '');
    setIsReady(true);
  }, []);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!email.trim()) {
      toast.error('The reset link is missing the account email. Request a new link.');
      return;
    }
    if (password.length < 8 || !/[a-z]/.test(password) || !/[A-Z]/.test(password)
      || !/\d/.test(password) || !/[@$!%*?&#]/.test(password)) {
      toast.error('Use at least 8 characters with uppercase, lowercase, a number and a special character.');
      return;
    }
    if (password !== passwordConfirmation) {
      toast.error('Passwords do not match');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await api.auth.resetPassword({
        token,
        email: email.trim().toLowerCase(),
        password,
        password_confirmation: passwordConfirmation,
      });
      setIsSubmitted(true);
      toast.success(response.data?.message || 'Your password has been reset.');
      window.setTimeout(() => router.replace('/auth/login'), 2500);
    } catch (error: any) {
      const message = error.response?.data?.message
        || error.response?.data?.errors?.token?.[0]
        || error.response?.data?.errors?.email?.[0]
        || error.response?.data?.errors?.password?.[0]
        || 'This reset link is invalid or expired. Request a new one.';
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isReady) {
    return <div className="mt-8 text-center text-sm text-gray-600">Preparing password reset...</div>;
  }

  return (
    <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
      <div className="bg-white px-4 py-8 shadow sm:rounded-lg sm:px-10">
        {isSubmitted ? (
          <div className="text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-green-100">
              <CheckCircle className="h-6 w-6 text-green-600" />
            </div>
            <h2 className="mt-6 text-2xl font-bold text-gray-900">Password reset successful</h2>
            <p className="mt-2 text-sm text-gray-600">Your password has been updated. You can now sign in with your new password.</p>
            <Link href="/auth/login" className="mt-6 inline-flex w-full justify-center rounded-lg bg-primary-600 px-4 py-3 text-sm font-medium text-white">Go to Login</Link>
          </div>
        ) : (
          <>
            <div className="mb-8 text-center">
              <h2 className="text-3xl font-bold text-gray-900">Reset Password</h2>
              <p className="mt-2 text-sm text-gray-600">Create a new password for {email || 'your account'}.</p>
            </div>
            <form className="space-y-6" onSubmit={handleSubmit}>
              <div>
                <label htmlFor="password" className="mb-2 block text-sm font-medium text-gray-700">New Password</label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
                  <input id="password" type={showPassword ? 'text' : 'password'} autoComplete="new-password" required value={password} onChange={event => setPassword(event.target.value)} className="block w-full rounded-lg border border-gray-300 py-3 pl-10 pr-12 focus:outline-none focus:ring-2 focus:ring-primary-500" placeholder="New password" />
                  <button type="button" onClick={() => setShowPassword(value => !value)} className="absolute inset-y-0 right-3 text-gray-500">{showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}</button>
                </div>
                <p className="mt-1 text-xs text-gray-500">At least 8 characters, including uppercase, lowercase, a number and a special character.</p>
              </div>
              <div>
                <label htmlFor="password_confirmation" className="mb-2 block text-sm font-medium text-gray-700">Confirm New Password</label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
                  <input id="password_confirmation" type={showConfirmation ? 'text' : 'password'} autoComplete="new-password" required value={passwordConfirmation} onChange={event => setPasswordConfirmation(event.target.value)} className="block w-full rounded-lg border border-gray-300 py-3 pl-10 pr-12 focus:outline-none focus:ring-2 focus:ring-primary-500" placeholder="Confirm new password" />
                  <button type="button" onClick={() => setShowConfirmation(value => !value)} className="absolute inset-y-0 right-3 text-gray-500">{showConfirmation ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}</button>
                </div>
              </div>
              <button type="submit" disabled={isSubmitting || !email} className="flex w-full items-center justify-center rounded-lg bg-primary-600 px-4 py-3 text-sm font-medium text-white hover:bg-primary-700 disabled:opacity-50">
                {isSubmitting ? <><Loader2 className="mr-2 h-5 w-5 animate-spin" />Resetting...</> : 'Reset Password'}
              </button>
            </form>
            <div className="mt-6 text-center"><Link href="/auth/login" className="text-sm font-medium text-primary-600 hover:text-primary-500">← Back to Sign In</Link></div>
          </>
        )}
      </div>
    </div>
  );
}