/**
 * Patient account profile editor (`/patient/profile`).
 */
import { useState, type FormEvent } from 'react';
import { getErrorMessage } from '../../api/client';
import { authApi } from '../../api/endpoints';
import { Alert, Button, Card, FieldWrapper, Input } from '../../components/ui/Primitives';
import { useAuth } from '../../context/useAuth';

export function PatientProfilePage() {
  const { user, refreshUser } = useAuth();
  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null,
  );

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setStatusMessage(null);
    setSaving(true);
    try {
      await authApi.updateMe({
        fullName: fullName.trim(),
        phone: phone.trim() || null,
      });
      await refreshUser();
      setStatusMessage({ type: 'success', text: 'Your profile has been updated.' });
    } catch (error) {
      setStatusMessage({ type: 'error', text: getErrorMessage(error) });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">My Profile</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Keep your contact information up to date for clinic notifications.
        </p>
      </div>

      {statusMessage && (
        <Alert
          variant={statusMessage.type === 'success' ? 'success' : 'error'}
          message={statusMessage.text}
        />
      )}

      <Card className="p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <FieldWrapper id="patient-email" label="Email address">
            <Input id="patient-email" value={user?.email ?? ''} disabled />
          </FieldWrapper>

          <FieldWrapper id="patient-name" label="Full name" required>
            <Input
              id="patient-name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />
          </FieldWrapper>

          <FieldWrapper id="patient-phone" label="Phone number">
            <Input
              id="patient-phone"
              type="tel"
              placeholder="+234 801 234 5678"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </FieldWrapper>

          <Button type="submit" isLoading={saving}>
            Save Changes
          </Button>
        </form>
      </Card>
    </div>
  );
}
