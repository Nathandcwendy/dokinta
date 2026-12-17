/**
 * User sign-in page with Zod validation and role-aware redirect after authentication.
 */
import { Stethoscope } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import { getErrorMessage } from '../../api/client';
import { Alert, Button, Card, FieldWrapper, Input } from '../../components/ui/Primitives';
import { useAuth } from '../../context/useAuth';
import { getRoleHomePath } from '../../utils/format';

const loginFormSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const redirect = searchParams.get('redirect');
  const safeRedirect = redirect && redirect.startsWith('/') ? redirect : null;

  if (user) {
    return <Navigate to={safeRedirect ?? getRoleHomePath(user.role)} replace />;
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setApiError(null);
    setFieldErrors({});

    const parsed = loginFormSchema.safeParse({ email, password });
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
      const signedInUser = await login(parsed.data.email, parsed.data.password);
      const redirect = searchParams.get('redirect');
      navigate(redirect && redirect.startsWith('/') ? redirect : getRoleHomePath(signedInUser.role), {
        replace: true,
      });
    } catch (error) {
      setApiError(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-14 sm:py-20">
      <Card className="p-6 sm:p-8">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
            <Stethoscope className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Welcome back to Dokinta</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Sign in to manage your consultations or clinic schedule.
          </p>
        </div>

        {apiError && (
          <div className="mb-5">
            <Alert variant="error" message={apiError} />
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <FieldWrapper id="login-email" label="Email address" required error={fieldErrors.email}>
            <Input
              id="login-email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </FieldWrapper>

          <FieldWrapper id="login-password" label="Password" required error={fieldErrors.password}>
            <Input
              id="login-password"
              type="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </FieldWrapper>

          <Button type="submit" className="w-full" size="lg" isLoading={submitting}>
            Sign in
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          New to Dokinta?{' '}
          <Link to="/register" className="font-semibold text-foreground underline underline-offset-4">
            Create an account
          </Link>
        </p>
      </Card>
    </div>
  );
}
