/**
 * Doctor incoming appointments management (`/doctor/appointments`).
 * Supports confirming (with optional online meeting link), completing, and cancelling bookings.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarCheck2, Check, CheckCheck, XCircle } from 'lucide-react';
import { useState } from 'react';
import { getErrorMessage } from '../../api/client';
import { appointmentsApi } from '../../api/endpoints';
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  FieldWrapper,
  Input,
  LoadingSkeleton,
  Modal,
  Pagination,
  Select,
  StatusBadge,
  Textarea,
} from '../../components/ui/Primitives';
import { type AppointmentDetail, type AppointmentStatus } from '../../types/api';
import {
  formatConsultationMode,
  formatDateTime,
  formatFee,
  formatTimeRange,
} from '../../utils/format';

export function DoctorAppointmentsPage() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<AppointmentStatus | ''>('');
  const [page, setPage] = useState(1);

  const [confirmTarget, setConfirmTarget] = useState<AppointmentDetail | null>(null);
  const [meetingLink, setMeetingLink] = useState('');
  const [cancelTarget, setCancelTarget] = useState<AppointmentDetail | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const query = useQuery({
    queryKey: ['appointments', 'doctor', { statusFilter, page }],
    queryFn: () =>
      appointmentsApi.list({
        status: statusFilter || undefined,
        page,
        limit: 10,
      }),
  });

  const statusMutation = useMutation({
    mutationFn: ({
      id,
      status,
      link,
    }: {
      id: number;
      status: 'confirmed' | 'completed';
      link?: string;
    }) =>
      appointmentsApi.updateStatus(id, {
        status,
        ...(link ? { meetingLink: link } : {}),
      }),
    onSuccess: () => {
      setConfirmTarget(null);
      setMeetingLink('');
      setFeedback({ type: 'success', text: 'Appointment status updated.' });
      void queryClient.invalidateQueries({ queryKey: ['appointments'] });
      void queryClient.invalidateQueries({ queryKey: ['doctor-dashboard'] });
    },
    onError: (err) => setFeedback({ type: 'error', text: getErrorMessage(err) }),
  });

  const cancelMutation = useMutation({
    mutationFn: ({ id, reason }: { id: number; reason?: string }) =>
      appointmentsApi.cancel(id, { cancellationReason: reason || undefined }),
    onSuccess: () => {
      setCancelTarget(null);
      setCancelReason('');
      setFeedback({ type: 'success', text: 'Appointment cancelled and future slot released.' });
      void queryClient.invalidateQueries({ queryKey: ['appointments'] });
      void queryClient.invalidateQueries({ queryKey: ['doctor-own-slots'] });
      void queryClient.invalidateQueries({ queryKey: ['doctor-dashboard'] });
    },
    onError: (err) => setFeedback({ type: 'error', text: getErrorMessage(err) }),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Patient Appointments</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Confirm incoming consultation requests, share online meeting links, and mark visits
            completed.
          </p>
        </div>

        <div className="w-44">
          <Select
            aria-label="Filter appointments by status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as AppointmentStatus | '');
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
        <LoadingSkeleton rows={3} />
      ) : query.isError ? (
        <Alert variant="error" message={getErrorMessage(query.error)} />
      ) : query.data && query.data.items.length > 0 ? (
        <>
          <div className="space-y-4">
            {query.data.items.map((appt) => (
              <Card key={appt.id} className="p-5">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-semibold">{appt.patient.fullName}</h2>
                      <StatusBadge status={appt.status} />
                      <Badge tone="neutral">{formatConsultationMode(appt.consultationMode)}</Badge>
                    </div>
                    <p className="text-sm text-foreground">
                      {appt.service.title} · {formatFee(appt.feeAmount, appt.currency)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatDateTime(appt.startTime)} ({formatTimeRange(appt.startTime, appt.endTime)})
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Contact: {appt.patient.email}
                      {appt.patient.phone ? ` · ${appt.patient.phone}` : ''}
                    </p>
                    {appt.patientNotes && (
                      <p className="rounded-lg bg-muted/60 px-3 py-2 text-xs text-foreground">
                        Patient note: {appt.patientNotes}
                      </p>
                    )}
                    {appt.meetingLink && (
                      <p className="text-xs text-muted-foreground">
                        Meeting link:{' '}
                        <a
                          href={appt.meetingLink}
                          target="_blank"
                          rel="noreferrer"
                          className="underline"
                        >
                          {appt.meetingLink}
                        </a>
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {appt.status === 'pending' && (
                      <Button
                        size="sm"
                        onClick={() => {
                          setConfirmTarget(appt);
                          setMeetingLink(appt.meetingLink ?? '');
                        }}
                      >
                        <Check className="h-3.5 w-3.5" />
                        Confirm
                      </Button>
                    )}
                    {appt.status === 'confirmed' && (
                      <Button
                        size="sm"
                        variant="secondary"
                        isLoading={statusMutation.isPending}
                        onClick={() =>
                          statusMutation.mutate({ id: appt.id, status: 'completed' })
                        }
                      >
                        <CheckCheck className="h-3.5 w-3.5" />
                        Mark Completed
                      </Button>
                    )}
                    {(appt.status === 'pending' || appt.status === 'confirmed') && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setCancelTarget(appt)}
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Cancel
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
          icon={<CalendarCheck2 className="h-6 w-6" />}
          title="No appointments found"
          description="Incoming patient booking requests will appear here."
        />
      )}

      {/* Confirm Modal */}
      <Modal
        open={Boolean(confirmTarget)}
        title="Confirm Appointment"
        description={
          confirmTarget
            ? `Confirm ${confirmTarget.patient.fullName}’s ${confirmTarget.service.title} on ${formatDateTime(confirmTarget.startTime)}.`
            : undefined
        }
        onClose={() => setConfirmTarget(null)}
      >
        <div className="space-y-4">
          {confirmTarget?.consultationMode === 'online' && (
            <FieldWrapper
              id="confirm-meeting-link"
              label="Online consultation meeting URL (optional)"
              hint="Paste a Google Meet, Zoom, or telehealth room link."
            >
              <Input
                id="confirm-meeting-link"
                type="url"
                placeholder="https://meet.google.com/abc-defg-hij"
                value={meetingLink}
                onChange={(e) => setMeetingLink(e.target.value)}
              />
            </FieldWrapper>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setConfirmTarget(null)}>
              Back
            </Button>
            <Button
              isLoading={statusMutation.isPending}
              onClick={() => {
                if (confirmTarget) {
                  statusMutation.mutate({
                    id: confirmTarget.id,
                    status: 'confirmed',
                    link: meetingLink.trim() || undefined,
                  });
                }
              }}
            >
              Confirm Booking
            </Button>
          </div>
        </div>
      </Modal>

      {/* Cancel Modal */}
      <Modal
        open={Boolean(cancelTarget)}
        title="Cancel Appointment"
        description="Cancelling will notify the booking status and release the slot if still in the future."
        onClose={() => setCancelTarget(null)}
      >
        <div className="space-y-4">
          <FieldWrapper id="doc-cancel-reason" label="Cancellation reason (optional)">
            <Textarea
              id="doc-cancel-reason"
              placeholder="e.g., Emergency clinic schedule change"
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
            />
          </FieldWrapper>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setCancelTarget(null)}>
              Keep
            </Button>
            <Button
              variant="destructive"
              isLoading={cancelMutation.isPending}
              onClick={() => {
                if (cancelTarget) {
                  cancelMutation.mutate({ id: cancelTarget.id, reason: cancelReason.trim() });
                }
              }}
            >
              Cancel Appointment
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
