'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Field, Input } from '@/components/ui/field';
import { useAuth, describeAuthError } from '@/components/providers/auth-provider';

const schema = z.object({
  email: z.string().trim().email('Enter a valid email address.'),
});

type FormValues = z.infer<typeof schema>;

export default function ForgotPasswordPage() {
  const { sendPasswordReset, mode } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  const onSubmit = async (values: FormValues) => {
    setError(null);
    try {
      await sendPasswordReset(values.email);
      setSent(true);
    } catch (err) {
      setError(describeAuthError(err));
    }
  };

  return (
    <Card className="p-5">
      <h1 className="text-lg font-semibold">Reset your password</h1>
      <p className="mt-1 text-xs text-content-secondary">
        Enter the email address on your account and we will send a reset link.
      </p>

      {sent ? (
        <div className="mt-5 space-y-4">
          <Alert tone="success" title="Check your email">
            If an account exists for that address, a password reset link is on its way. Follow the link to choose a new
            password.
          </Alert>
          {mode === 'demo' ? (
            <Alert tone="warning">
              Demo mode is active, so no email was actually sent. Configure Firebase to enable real password resets.
            </Alert>
          ) : null}
          <Link href="/login" className="block">
            <Button variant="outline" fullWidth>
              Back to log in
            </Button>
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4" noValidate>
          {error ? <Alert tone="danger">{error}</Alert> : null}

          <Field label="Email" required error={errors.email?.message}>
            <Input
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder="you@example.com"
              invalid={Boolean(errors.email)}
              {...register('email')}
            />
          </Field>

          <Button type="submit" loading={isSubmitting} fullWidth size="lg">
            Send reset link
          </Button>

          <p className="text-center text-xs text-content-secondary">
            Remembered it?{' '}
            <Link href="/login" className="focus-ring rounded font-medium text-long hover:underline">
              Log in
            </Link>
          </p>
        </form>
      )}
    </Card>
  );
}
