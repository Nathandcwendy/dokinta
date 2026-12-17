/**
 * Admin platform-wide appointments monitoring view (`/admin/appointments`).
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { XCircle } from 'lucide-react';
import { useState } from 'react';
import { getErrorMessage } from '../../api/client';
import { appointmentsApi } from '../../api/endpoints';
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  LoadingSkeleton,
  Pagination,
  Select,
  StatusBadge,
} from '../../components/ui/Primitives';
import { type AppointmentStatus } from '../../types/api';
import { formatConsultationMode, formatDateTime, formatFee } from '../../utils/format';

export function AdminAppointmentsPage() {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<AppointmentStatus | ''>('');
  const [page, setPage] = useState(1);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const query = useQuery({
    queryKey: ['appointments', 'admin', { status, page }],
    queryFn: () =>
      appointmentsApi.list({
        status: status || undefined,
        page,
        limit: 12,
      }),
  });

  const cancelMutation = useMutation({
    mutationFn: (id: number) =>
      appointmentsApi.cancel(id, { cancellationReason: 'Cancelled by platform administrator' }),
    onSuccess: () => {
      setFeedback({ type: 'success', text: 'Appointment cancelled and future slot released.' });
      void queryClient.invalidateQueries({ queryKey: ['appointments'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-overview'] });
    },
    onError: (err) => setFeedback({ type: 'error', text: getErrorMessage(err) }),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Platform Appointments</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Monitor consultations across all patients and verified doctors.
          </p>
        </div>

        <div className="w-44">
          <Select
            aria-label="Filter appointments by status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as AppointmentStatus | '');
              setPage(1);
            }}
          >
            <option value="">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </Select>
        </div>
      </div>

      {feedback && (
        <Alert
          variant={feedback.type === 'success' ? 'success' : 'error'}
          message={feedback.text}
        />
      )}

      {query.isLoading ? (
        <LoadingSkeleton rows={4} />
      ) : query.isError ? (
        <Alert variant="error" message={getErrorMessage(query.error)} />
      ) : query.data && query.data.items.length > 0 ? (
        <>
          <div className="space-y-3">
            {query.data.items.map((appt) => (
              <Card key={appt.id} className="p-4">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold">{appt.service.title}</span>
                      <StatusBadge status={appt.status} />
                      <Badge tone="neutral">{formatConsultationMode(appt.consultationMode)}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Patient: <strong className="text-foreground">{appt.patient.fullName}</strong> ·
                      Doctor: <strong className="text-foreground">{appt.doctor.fullName}</strong>
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatDateTime(appt.startTime)} · {formatFee(appt.feeAmount, appt.currency)}
                    </p>
                  </div>

                  {(appt.status === 'pending' || appt.status === 'confirmed') && (
                    <Button
                      size="sm"
                      variant="outline"
                      isLoading={cancelMutation.isPending}
                      onClick={() => cancelMutation.mutate(appt.id)}
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Cancel
                    </Button>
                  )}
                </div>
              </Card>
            ))}
          </div>
          <Pagination meta={query.data.meta} onPageChange={setPage} />
        </>
      ) : (
        <EmptyState
          title="No appointments recorded yet"
          description="Bookings created by patients will appear here automatically."
        />
      )}
    </div>
  );
}
