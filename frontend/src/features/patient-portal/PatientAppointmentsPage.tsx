/**
 * Patient appointments management view (`/patient/appointments`).
 * Displays upcoming and past bookings, meeting links, and 2-hour cutoff cancellation modal (ADR-011).
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarX2, ExternalLink, MapPin, Search, Video } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { getErrorMessage } from '../../api/client';
import { appointmentsApi } from '../../api/endpoints';
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  FieldWrapper,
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
  isWithinPatientCancellationWindow,
} from '../../utils/format';

export function PatientAppointmentsPage() {
  const queryClient = useQueryClient();
  const [timeframe, setTimeframe] = useState<'upcoming' | 'past' | ''>('upcoming');
  const [status, setStatus] = useState<AppointmentStatus | ''>('');
  const [page, setPage] = useState(1);

  const [cancellingAppt, setCancellingAppt] = useState<AppointmentDetail | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ['appointments', 'patient', { timeframe, status, page }],
    queryFn: () =>
      appointmentsApi.list({
        timeframe: timeframe || undefined,
        status: status || undefined,
        page,
        limit: 10,
      }),
  });

  const cancelMutation = useMutation({
    mutationFn: ({ id, reason }: { id: number; reason?: string }) =>
      appointmentsApi.cancel(id, { cancellationReason: reason || undefined }),
    onSuccess: () => {
      setCancellingAppt(null);
      setCancelReason('');
      setActionError(null);
      void queryClient.invalidateQueries({ queryKey: ['appointments'] });
      void queryClient.invalidateQueries({ queryKey: ['doctors'] });
    },
    onError: (err) => setActionError(getErrorMessage(err)),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">My Appointments</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Track your upcoming and past consultations. Cancellations are allowed up to 2 hours
            before start time.
          </p>
        </div>
        <Link to="/doctors">
          <Button size="sm">
            <Search className="h-4 w-4" />
            Book New Consultation
          </Button>
        </Link>
      </div>

      {/* Filters */}
      <Card className="flex flex-wrap items-center gap-3 p-4">
        <div className="flex rounded-lg border border-border bg-background p-1">
          {(
            [
              { value: 'upcoming', label: 'Upcoming' },
              { value: 'past', label: 'Past' },
              { value: '', label: 'All' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.label}
              type="button"
              onClick={() => {
                setTimeframe(tab.value);
                setPage(1);
              }}
              className={`rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                timeframe === tab.value
                  ? 'bg-primary text-primary-foreground font-semibold'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="w-44">
          <Select
            aria-label="Filter by status"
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
      </Card>

      {actionError && <Alert variant="error" message={actionError} />}

      {query.isLoading ? (
        <LoadingSkeleton rows={3} />
      ) : query.isError ? (
        <Alert
          variant="error"
          title="Could not load appointments"
          message={getErrorMessage(query.error)}
          action={
            <Button variant="outline" size="sm" onClick={() => query.refetch()}>
              Retry
            </Button>
          }
        />
      ) : query.data && query.data.items.length > 0 ? (
        <>
          <div className="space-y-4">
            {query.data.items.map((appt) => {
              const isCancellableStatus =
                appt.status === 'pending' || appt.status === 'confirmed';
              const withinWindow = isWithinPatientCancellationWindow(appt.startTime);

              return (
                <Card key={appt.id} className="p-5">
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-semibold">{appt.service.title}</h2>
                        <StatusBadge status={appt.status} />
                        <Badge tone="neutral">{formatConsultationMode(appt.consultationMode)}</Badge>
                      </div>

                      <p className="text-sm text-foreground">
                        with <span className="font-semibold">{appt.doctor.fullName}</span>
                        {appt.doctor.clinicName ? ` · ${appt.doctor.clinicName}` : ''}
                      </p>

                      <p className="text-xs text-muted-foreground">
                        {formatDateTime(appt.startTime)} ({formatTimeRange(appt.startTime, appt.endTime)})
                      </p>

                      {appt.consultationMode === 'in_person' && appt.doctor.clinicAddress && (
                        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <MapPin className="h-3.5 w-3.5" />
                          <span>
                            {appt.doctor.clinicAddress}
                            {appt.doctor.city ? `, ${appt.doctor.city}` : ''}
                          </span>
                        </p>
                      )}

                      {appt.consultationMode === 'online' && appt.meetingLink && (
                        <a
                          href={appt.meetingLink}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground underline underline-offset-4"
                        >
                          <Video className="h-3.5 w-3.5" />
                          Join Online Consultation
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}

                      {appt.cancellationReason && (
                        <p className="text-xs text-muted-foreground">
                          Cancellation note: {appt.cancellationReason}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-row items-center justify-between gap-3 sm:flex-col sm:items-end">
                      <span className="text-base font-bold">
                        {formatFee(appt.feeAmount, appt.currency)}
                      </span>

                      {isCancellableStatus && (
                        <div className="text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={!withinWindow}
                            onClick={() => {
                              setActionError(null);
                              setCancellingAppt(appt);
                            }}
                          >
                            <CalendarX2 className="h-3.5 w-3.5" />
                            Cancel
                          </Button>
                          {!withinWindow && (
                            <p className="mt-1 text-[11px] text-muted-foreground">
                              Inside 2h cutoff
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>

          <Pagination meta={query.data.meta} onPageChange={setPage} />
        </>
      ) : (
        <EmptyState
          title="No appointments found"
          description="You don’t have any consultations matching this filter yet."
          action={
            <Link to="/doctors">
              <Button>Find a Verified Doctor</Button>
            </Link>
          }
        />
      )}

      <Modal
        open={Boolean(cancellingAppt)}
        title="Cancel Consultation"
        description={
          cancellingAppt
            ? `Cancel ${cancellingAppt.service.title} with ${cancellingAppt.doctor.fullName} on ${formatDateTime(cancellingAppt.startTime)}? The slot will be released for other patients.`
            : undefined
        }
        onClose={() => {
          setCancellingAppt(null);
          setCancelReason('');
        }}
      >
        <div className="space-y-4">
          <FieldWrapper id="cancel-reason" label="Reason for cancellation (optional)">
            <Textarea
              id="cancel-reason"
              placeholder="e.g., Need to reschedule to another day"
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
            />
          </FieldWrapper>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setCancellingAppt(null)}>
              Keep Appointment
            </Button>
            <Button
              variant="destructive"
              isLoading={cancelMutation.isPending}
              onClick={() => {
                if (cancellingAppt) {
                  cancelMutation.mutate({ id: cancellingAppt.id, reason: cancelReason.trim() });
                }
              }}
            >
              Confirm Cancellation
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
