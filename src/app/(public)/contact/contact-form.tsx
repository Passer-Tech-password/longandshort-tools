'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Field, Input, Textarea } from '@/components/ui/field';
import { Alert } from '@/components/ui/alert';

const schema = z.object({
  name: z.string().trim().min(1, 'Please enter your name.'),
  email: z.string().trim().email('Enter a valid email address.'),
  subject: z.string().trim().min(1, 'Please add a subject.'),
  message: z.string().trim().min(10, 'Please write at least 10 characters.'),
});

type FormValues = z.infer<typeof schema>;

type Status = { tone: 'success' | 'warning' | 'danger'; text: string } | null;

export function ContactForm() {
  const [status, setStatus] = useState<Status>(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  const onSubmit = async (values: FormValues) => {
    setStatus(null);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });
      const data = (await res.json()) as { ok: boolean; error?: string; configured?: boolean };

      if (res.ok && data.ok) {
        setStatus({ tone: 'success', text: 'Thanks — your message was received. We will reply by email.' });
        reset();
        return;
      }

      setStatus({
        tone: data.configured === false ? 'warning' : 'danger',
        text: data.error ?? 'We could not send your message. Please try again.',
      });
    } catch {
      setStatus({ tone: 'danger', text: 'Network error. Check your connection and try again.' });
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      {status ? <Alert tone={status.tone}>{status.text}</Alert> : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name" required error={errors.name?.message}>
          <Input autoComplete="name" placeholder="Your name" invalid={Boolean(errors.name)} {...register('name')} />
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
      </div>

      <Field label="Subject" required error={errors.subject?.message}>
        <Input placeholder="How can we help?" invalid={Boolean(errors.subject)} {...register('subject')} />
      </Field>

      <Field label="Message" required error={errors.message?.message}>
        <Textarea rows={5} placeholder="Tell us what you need help with…" aria-invalid={Boolean(errors.message)} {...register('message')} />
      </Field>

      <Button type="submit" loading={isSubmitting} leftIcon={<Send className="h-4 w-4" />} fullWidth>
        Send message
      </Button>
    </form>
  );
}
