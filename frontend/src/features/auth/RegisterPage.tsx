/**
 * Public registration page for Patients and Doctors (ADR-008: Admin cannot self-register).
 */
import { Stethoscope, UserRound } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { getErrorMessage } from '../../api/client';
import { DokintaMark } from '../../components/brand/DokintaLogo';
import { Alert, Button, Card, FieldWrapper, Input } from '../../components/ui/Primitives';
import { useAuth } from '../../context/useAuth';
import { getRoleHomePath } from '../../utils/format';

const registerFormSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(120),
  email: z.string().trim().email('Enter a valid email address'),
  phone: z.string().trim().optional(),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  role: z.enum(['patient', 'doctor']),
});

export function RegisterPage() {
  const { user, register } = useAuth();
  const navigate = useNavigate();

  const [role, setRole] = useState<'patient' | 'doctor'>('patient');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (user) {
    return <Navigate to={getRoleHomePath(user.role)} replace />;
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setApiError(null);
    setFieldErrors({});

    const parsed = registerFormSchema.safeParse({
      fullName,
      email,
      phone: phone || undefined,
      password,
      role,
    });

    if (!parsed.success) {
      const errors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? '');
        if (key && !errors[key]) errors[key] = issue.message;
      }
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    try {
      const created = await register(parsed.data);
      // Route new doctors straight to profile completion so Admin can verify their credentials.
      navigate(created.role === 'doctor' ? '/doctor/profile' : getRoleHomePath(created.role), {
        replace: true,
      });
    } catch (error) {
      setApiError(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto flex max-w-lg flex-col justify-center px-4 py-12 sm:py-16">
      <Card className="p-6 sm:p-8">
        <div className="mb-6 text-center">
          <div className="mb-3 flex justify-center">
            <DokintaMark size="lg" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Create your Dokinta account</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Book verified consultations as a patient, or manage your medical practice as a doctor.
          </p>
        </div>

        <div className="mb-6 grid grid-cols-2 gap-3" role="radiogroup" aria-label="Account role">
          <button
            type="button"
            onClick={() => setRole('patient')}
            className={`flex flex-col items-center gap-1.5 rounded-xl border p-4 text-center transition-all cursor-pointer ${
              role === 'patient'
                ? 'border-ring bg-primary/15 text-foreground ring-2 ring-ring/40'
                : 'border-border bg-background text-muted-foreground hover:bg-accent'
            }`}
          >
            <UserRound className="h-5 w-5" />
            <span className="text-sm font-semibold">I am a Patient</span>
            <span className="text-xs text-muted-foreground">Find & book doctors</span>
          </button>

          <button
            type="button"
            onClick={() => setRole('doctor')}
            className={`flex flex-col items-center gap-1.5 rounded-xl border p-4 text-center transition-all cursor-pointer ${
              role === 'doctor'
                ? 'border-ring bg-primary/15 text-foreground ring-2 ring-ring/40'
                : 'border-border bg-background text-muted-foreground hover:bg-accent'
            }`}
          >
            <Stethoscope className="h-5 w-5" />
            <span className="text-sm font-semibold">I am a Doctor</span>
            <span className="text-xs text-muted-foreground">Offer consultations</span>
          </button>
        </div>

        {apiError && (
          <div className="mb-5">
            <Alert variant="error" message={apiError} />
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <FieldWrapper id="reg-name" label="Full name" required error={fieldErrors.fullName}>
            <Input
              id="reg-name"
              placeholder={role === 'doctor' ? 'Dr. Amara Okafor' : 'Chidi Nwosu'}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
          </FieldWrapper>

          <FieldWrapper id="reg-email" label="Email address" required error={fieldErrors.email}>
            <Input
              id="reg-email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </FieldWrapper>

          <FieldWrapper
            id="reg-phone"
            label="Phone number"
            hint="Optional — helps clinics contact you about consultations."
            error={fieldErrors.phone}
          >
            <Input
              id="reg-phone"
              type="tel"
              placeholder="+234 801 234 5678"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </FieldWrapper>

          <FieldWrapper
            id="reg-password"
            label="Password"
            required
            hint="At least 8 characters."
            error={fieldErrors.password}
          >
            <Input
              id="reg-password"
              type="password"
              placeholder="Create a strong password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </FieldWrapper>

          <Button type="submit" className="w-full" size="lg" isLoading={submitting}>
            Create {role === 'doctor' ? 'Doctor' : 'Patient'} Account
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-foreground underline underline-offset-4">
            Sign in
          </Link>
        </p>
      </Card>
    </div>
  );
}
