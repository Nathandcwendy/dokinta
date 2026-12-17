/**
 * Admin doctor verification queue (`/admin/doctors`) to verify, suspend, or return doctors to pending.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { getErrorMessage } from '../../api/client';
import { adminApi } from '../../api/endpoints';
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  LoadingSkeleton,
  Pagination,
  Select,
  StatusBadge,
} from '../../components/ui/Primitives';
import { type VerificationStatus } from '../../types/api';

export function AdminDoctorsPage() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<VerificationStatus | ''>('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const query = useQuery({
    queryKey: ['admin-doctors', { statusFilter, q, page }],
    queryFn: () =>
      adminApi.listDoctors({
        verificationStatus: statusFilter || undefined,
        q: q.trim() || undefined,
        page,
        limit: 10,
      }),
  });

  const verifyMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: VerificationStatus }) =>
      adminApi.updateDoctorVerification(id, status),
    onSuccess: () => {
      setFeedback({ type: 'success', text: 'Doctor verification status updated.' });
      void queryClient.invalidateQueries({ queryKey: ['admin-doctors'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-overview'] });
    },
    onError: (err) => setFeedback({ type: 'error', text: getErrorMessage(err) }),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Doctor Verification Queue</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Review medical license numbers and credentials before publishing doctors to patient
          search.
        </p>
      </div>

      <Card className="flex flex-wrap gap-3 p-4">
        <div className="min-w-[220px] flex-1">
          <Input
            placeholder="Search by doctor name, email, license, or clinic..."
            aria-label="Search doctors"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <div className="w-44">
          <Select
            aria-label="Filter by verification status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as VerificationStatus | '');
              setPage(1);
            }}
          >
            <option value="">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="verified">Verified</option>
            <option value="suspended">Suspended</option>
          </Select>
        </div>
      </Card>

      {feedback && (
        <Alert
          variant={feedback.type === 'success' ? 'success' : 'error'}
          message={feedback.text}
        />
      )}

      {query.isLoading ? (
        <LoadingSkeleton rows={3} />
      ) : query.isError ? (
        <Alert variant="error" message={getErrorMessage(query.error)} />
      ) : query.data && query.data.items.length > 0 ? (
        <>
          <div className="space-y-3">
            {query.data.items.map((doc) => (
              <Card key={doc.id} className="p-5">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-semibold">{doc.fullName}</h2>
                      <StatusBadge status={doc.verificationStatus} />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      License: <span className="font-mono font-semibold text-foreground">{doc.licenseNumber}</span> ·{' '}
                      {doc.qualifications} · {doc.yearsOfExperience} yrs
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {doc.email}
                      {doc.clinicName ? ` · ${doc.clinicName}` : ''}
                      {doc.city ? `, ${doc.city}` : ''}
                    </p>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {doc.specialties.map((s) => (
                        <Badge key={s.id} tone="primary">
                          {s.name}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {doc.verificationStatus !== 'verified' && (
                      <Button
                        size="sm"
                        isLoading={verifyMutation.isPending}
                        onClick={() => verifyMutation.mutate({ id: doc.id, status: 'verified' })}
                      >
                        <ShieldCheck className="h-3.5 w-3.5" />
                        Verify
                      </Button>
                    )}
                    {doc.verificationStatus !== 'suspended' && (
                      <Button
                        size="sm"
                        variant="destructive"
                        isLoading={verifyMutation.isPending}
                        onClick={() => verifyMutation.mutate({ id: doc.id, status: 'suspended' })}
                      >
                        Suspend
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            ))}
          </div>
          <Pagination meta={query.data.meta} onPageChange={setPage} />
        </>
      ) : (
        <EmptyState
          title="No doctor profiles match this filter"
          description="Doctors who complete their profile onboarding will appear here for review."
        />
      )}
    </div>
  );
}
