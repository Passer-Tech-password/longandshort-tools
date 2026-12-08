'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Field, Input } from '@/components/ui/field';
import { useAuth, describeAuthError } from '@/components/providers/auth-provider';

const schema = z
  .object({
    fullName: z.string().trim().min(2, 'Enter your full name.'),
    email: z.string().trim().email('Enter a valid email address.'),
    password: z
      .string()
      .min(8, 'Use at least 8 characters.')
      .regex(/[A-Za-z]/, 'Include at least one letter.')
      .regex(/[0-9]/, 'Include at least one number.'),
    confirmPassword: z.string().min(1, 'Confirm your password.'),
    accepted: z.literal(true, { errorMap: () => ({ message: 'You must accept the terms to continue.' }) }),
  })
  .refine((v) => v.password === v.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match.',
  });

type FormValues = z.infer<typeof schema>;

export default function RegisterPage() {
  const { register: registerUser, user, loading } = useAuth();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  useEffect(() => {
    if (!loading && user) router.replace('/dashboard');
  }, [loading, user, router]);

  const onSubmit = async (values: FormValues) => {
    setError(null);
    try {
      await registerUser({ fullName: values.fullName, email: values.email, password: values.password });
      router.replace('/dashboard');
    } catch (err) {
      setError(describeAuthError(err));
    }
  };

  return (
    <Card className="p-5">
      <h1 className="text-lg font-semibold">Create your account</h1>
      <p className="mt-1 text-xs text-content-secondary">Start planning trades with confidence.</p>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4" noValidate>
        {error ? <Alert tone="danger">{error}</Alert> : null}

        <Field label="Full name" required error={errors.fullName?.message}>
          <Input autoComplete="name" placeholder="Jane Trader" invalid={Boolean(errors.fullName)} {...register('fullName')} />
        </Field>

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

        <Field label="Password" required error={errors.password?.message} hint="At least 8 characters, with a letter and a number.">
          <Input
            type="password"
            autoComplete="new-password"
            placeholder="••••••••"
            invalid={Boolean(errors.password)}
            {...register('password')}
          />
        </Field>

        <Field label="Confirm password" required error={errors.confirmPassword?.message}>
          <Input
            type="password"
            autoComplete="new-password"
            placeholder="••••••••"
            invalid={Boolean(errors.confirmPassword)}
            {...register('confirmPassword')}
          />
        </Field>

        <div>
          <label className="flex items-start gap-2 text-xs text-content-secondary">
            <input
              type="checkbox"
              className="focus-ring mt-0.5 h-4 w-4 shrink-0 rounded border-line bg-base-soft accent-[color:var(--color-long)]"
              {...register('accepted')}
            />
            <span>
              I agree to the{' '}
              <Link href="/legal/terms" className="text-long hover:underline">
                Terms
              </Link>{' '}
              and{' '}
              <Link href="/legal/privacy" className="text-long hover:underline">
                Privacy Policy
              </Link>
              , and I understand the{' '}
              <Link href="/legal/risk-disclosure" className="text-long hover:underline">
                risk disclosure
              </Link>
              .
            </span>
          </label>
          {errors.accepted ? <p className="mt-1 text-2xs text-short">{errors.accepted.message}</p> : null}
        </div>

        <Button type="submit" loading={isSubmitting} fullWidth size="lg">
          Create account
        </Button>
      </form>

      <p className="mt-5 text-center text-xs text-content-secondary">
        Already have an account?{' '}
        <Link href="/login" className="focus-ring rounded font-medium text-long hover:underline">
          Log in
        </Link>
      </p>
    </Card>
  );
}
