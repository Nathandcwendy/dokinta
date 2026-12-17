/**
 * Doctor profile onboarding & editing form (`/doctor/profile`) with M:N specialty selection.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState, type FormEvent } from 'react';
import { getErrorMessage } from '../../api/client';
import { doctorsApi, specialtiesApi } from '../../api/endpoints';
import {
  Alert,
  Button,
  Card,
  FieldWrapper,
  Input,
  LoadingSkeleton,
  StatusBadge,
  Textarea,
} from '../../components/ui/Primitives';
import { useAuth } from '../../context/useAuth';

export function DoctorProfilePage() {
  const queryClient = useQueryClient();
  const { refreshUser } = useAuth();

  const [licenseNumber, setLicenseNumber] = useState('');
  const [qualifications, setQualifications] = useState('');
  const [yearsOfExperience, setYearsOfExperience] = useState('0');
  const [bio, setBio] = useState('');
  const [clinicName, setClinicName] = useState('');
  const [clinicAddress, setClinicAddress] = useState('');
  const [city, setCity] = useState('');
  const [specialtyIds, setSpecialtyIds] = useState<number[]>([]);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const profileQuery = useQuery({
    queryKey: ['doctor-own-profile'],
    queryFn: doctorsApi.getOwnProfile,
  });

  const specialtiesQuery = useQuery({
    queryKey: ['specialties'],
    queryFn: specialtiesApi.list,
  });

  useEffect(() => {
    const p = profileQuery.data;
    if (!p) return;
    setLicenseNumber(p.licenseNumber);
    setQualifications(p.qualifications);
    setYearsOfExperience(String(p.yearsOfExperience));
    setBio(p.bio ?? '');
    setClinicName(p.clinicName ?? '');
    setClinicAddress(p.clinicAddress ?? '');
    setCity(p.city ?? '');
    setSpecialtyIds(p.specialties.map((s) => s.id));
  }, [profileQuery.data]);

  const saveMutation = useMutation({
    mutationFn: doctorsApi.upsertOwnProfile,
    onSuccess: async () => {
      setFeedback({ type: 'success', text: 'Doctor profile saved successfully.' });
      await queryClient.invalidateQueries({ queryKey: ['doctor-own-profile'] });
      await queryClient.invalidateQueries({ queryKey: ['doctor-dashboard'] });
      await refreshUser();
    },
    onError: (err) => setFeedback({ type: 'error', text: getErrorMessage(err) }),
  });

  function toggleSpecialty(id: number) {
    setSpecialtyIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setFeedback(null);
    if (specialtyIds.length === 0) {
      setFeedback({ type: 'error', text: 'Please select at least one medical specialty.' });
      return;
    }

    saveMutation.mutate({
      licenseNumber: licenseNumber.trim(),
      qualifications: qualifications.trim(),
      yearsOfExperience: Number(yearsOfExperience) || 0,
      bio: bio.trim() || null,
      clinicName: clinicName.trim() || null,
      clinicAddress: clinicAddress.trim() || null,
      city: city.trim() || null,
      specialtyIds,
    });
  }

  if (profileQuery.isLoading || specialtiesQuery.isLoading) {
    return <LoadingSkeleton rows={4} />;
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Doctor Profile</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Provide your medical credentials and clinic information for Admin verification and
            patient discovery.
          </p>
        </div>
        {profileQuery.data && <StatusBadge status={profileQuery.data.verificationStatus} />}
      </div>

      {feedback && (
        <Alert
          variant={feedback.type === 'success' ? 'success' : 'error'}
          message={feedback.text}
        />
      )}

      <Card className="p-6">
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <FieldWrapper id="doc-license" label="Medical license number" required>
              <Input
                id="doc-license"
                placeholder="e.g. MDCN-NG-48219"
                value={licenseNumber}
                onChange={(e) => setLicenseNumber(e.target.value)}
                required
              />
            </FieldWrapper>

            <FieldWrapper id="doc-exp" label="Years of experience" required>
              <Input
                id="doc-exp"
                type="number"
                min={0}
                max={80}
                value={yearsOfExperience}
                onChange={(e) => setYearsOfExperience(e.target.value)}
                required
              />
            </FieldWrapper>
          </div>

          <FieldWrapper id="doc-qual" label="Qualifications" required>
            <Input
              id="doc-qual"
              placeholder="e.g. MBBS, FWACP (Internal Medicine)"
              value={qualifications}
              onChange={(e) => setQualifications(e.target.value)}
              required
            />
          </FieldWrapper>

          <div className="space-y-2">
            <span className="block text-sm font-medium">
              Medical Specialties <span className="text-destructive">*</span>
            </span>
            <div className="flex flex-wrap gap-2">
              {specialtiesQuery.data?.map((spec) => {
                const selected = specialtyIds.includes(spec.id);
                return (
                  <button
                    key={spec.id}
                    type="button"
                    onClick={() => toggleSpecialty(spec.id)}
                    className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      selected
                        ? 'border-ring bg-primary text-primary-foreground font-semibold'
                        : 'border-border bg-background text-muted-foreground hover:bg-accent hover:text-foreground'
                    }`}
                  >
                    {spec.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FieldWrapper id="doc-clinic" label="Clinic / Hospital name">
              <Input
                id="doc-clinic"
                placeholder="e.g. Victoria Island Wellness Clinic"
                value={clinicName}
                onChange={(e) => setClinicName(e.target.value)}
              />
            </FieldWrapper>

            <FieldWrapper id="doc-city" label="City">
              <Input
                id="doc-city"
                placeholder="e.g. Lagos"
                value={city}
                onChange={(e) => setCity(e.target.value)}
              />
            </FieldWrapper>
          </div>

          <FieldWrapper id="doc-address" label="Clinic street address">
            <Input
              id="doc-address"
              placeholder="14 Adeola Odeku Street, Victoria Island"
              value={clinicAddress}
              onChange={(e) => setClinicAddress(e.target.value)}
            />
          </FieldWrapper>

          <FieldWrapper id="doc-bio" label="Professional bio">
            <Textarea
              id="doc-bio"
              placeholder="Briefly describe your clinical focus and patient care philosophy..."
              value={bio}
              onChange={(e) => setBio(e.target.value)}
            />
          </FieldWrapper>

          <Button type="submit" isLoading={saveMutation.isPending}>
            Save Doctor Profile
          </Button>
        </form>
      </Card>
    </div>
  );
}
