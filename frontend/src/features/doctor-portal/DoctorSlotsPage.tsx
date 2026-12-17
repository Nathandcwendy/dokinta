/**
 * Doctor availability slot management (`/doctor/slots`) supporting single slots,
 * bulk slot generation (ADR-010), blocking/unblocking, and safe deletion.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarClock, Lock, Plus, Sparkles, Trash2, Unlock } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { getErrorMessage } from '../../api/client';
import { doctorsApi } from '../../api/endpoints';
import {
  Alert,
  Button,
  Card,
  EmptyState,
  FieldWrapper,
  Input,
  LoadingSkeleton,
  Select,
  StatusBadge,
} from '../../components/ui/Primitives';
import { type SlotStatus } from '../../types/api';
import { formatDateHeading, formatTimeRange } from '../../utils/format';

function tomorrowDateInput(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

export function DoctorSlotsPage() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<SlotStatus | ''>('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Bulk generator form state
  const [bulkDate, setBulkDate] = useState(tomorrowDateInput());
  const [bulkStart, setBulkStart] = useState('09:00');
  const [bulkEnd, setBulkEnd] = useState('12:00');
  const [bulkDuration, setBulkDuration] = useState('30');
  const [skipOverlaps, setSkipOverlaps] = useState(true);

  // Single slot form state
  const [singleDate, setSingleDate] = useState(tomorrowDateInput());
  const [singleStart, setSingleStart] = useState('14:00');
  const [singleEnd, setSingleEnd] = useState('14:45');

  const slotsQuery = useQuery({
    queryKey: ['doctor-own-slots', statusFilter],
    queryFn: () => doctorsApi.listOwnSlots({ status: statusFilter || undefined }),
    retry: false,
  });

  const createSingleMutation = useMutation({
    mutationFn: doctorsApi.createOwnSlot,
    onSuccess: () => {
      setFeedback({ type: 'success', text: 'Availability slot created.' });
      void queryClient.invalidateQueries({ queryKey: ['doctor-own-slots'] });
      void queryClient.invalidateQueries({ queryKey: ['doctor-dashboard'] });
    },
    onError: (err) => setFeedback({ type: 'error', text: getErrorMessage(err) }),
  });

  const bulkMutation = useMutation({
    mutationFn: doctorsApi.bulkCreateOwnSlots,
    onSuccess: (res) => {
      setFeedback({
        type: 'success',
        text: `Generated ${res.createdCount} slot(s)${res.skippedCount > 0 ? ` (${res.skippedCount} overlapping skipped)` : ''}.`,
      });
      void queryClient.invalidateQueries({ queryKey: ['doctor-own-slots'] });
      void queryClient.invalidateQueries({ queryKey: ['doctor-dashboard'] });
    },
    onError: (err) => setFeedback({ type: 'error', text: getErrorMessage(err) }),
  });

  const toggleBlockMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: 'available' | 'blocked' }) =>
      doctorsApi.updateOwnSlot(id, { status }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['doctor-own-slots'] });
    },
    onError: (err) => setFeedback({ type: 'error', text: getErrorMessage(err) }),
  });

  const deleteMutation = useMutation({
    mutationFn: doctorsApi.deleteOwnSlot,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['doctor-own-slots'] });
      void queryClient.invalidateQueries({ queryKey: ['doctor-dashboard'] });
    },
    onError: (err) => setFeedback({ type: 'error', text: getErrorMessage(err) }),
  });

  function handleBulkSubmit(event: FormEvent) {
    event.preventDefault();
    setFeedback(null);
    const windowStart = new Date(`${bulkDate}T${bulkStart}:00`).toISOString();
    const windowEnd = new Date(`${bulkDate}T${bulkEnd}:00`).toISOString();
    bulkMutation.mutate({
      windowStart,
      windowEnd,
      slotDurationMinutes: Number(bulkDuration),
      skipOverlaps,
    });
  }

  function handleSingleSubmit(event: FormEvent) {
    event.preventDefault();
    setFeedback(null);
    const startTime = new Date(`${singleDate}T${singleStart}:00`).toISOString();
    const endTime = new Date(`${singleDate}T${singleEnd}:00`).toISOString();
    createSingleMutation.mutate({ startTime, endTime });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Availability Slots</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Publish open consultation windows. Overlapping or past slots are rejected automatically.
        </p>
      </div>

      {feedback && (
        <Alert
          variant={feedback.type === 'success' ? 'success' : 'error'}
          message={feedback.text}
        />
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Bulk Generator */}
        <Card className="p-5">
          <div className="mb-4 flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-foreground" />
            <h2 className="text-base font-semibold">Bulk Generate Slots</h2>
          </div>
          <form onSubmit={handleBulkSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <FieldWrapper id="bulk-date" label="Date" required>
                <Input
                  id="bulk-date"
                  type="date"
                  value={bulkDate}
                  onChange={(e) => setBulkDate(e.target.value)}
                  required
                />
              </FieldWrapper>
              <FieldWrapper id="bulk-duration" label="Slot Duration" required>
                <Select
                  id="bulk-duration"
                  value={bulkDuration}
                  onChange={(e) => setBulkDuration(e.target.value)}
                >
                  <option value="15">15 minutes</option>
                  <option value="20">20 minutes</option>
                  <option value="30">30 minutes</option>
                  <option value="45">45 minutes</option>
                  <option value="60">60 minutes</option>
                </Select>
              </FieldWrapper>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <FieldWrapper id="bulk-start" label="From" required>
                <Input
                  id="bulk-start"
                  type="time"
                  value={bulkStart}
                  onChange={(e) => setBulkStart(e.target.value)}
                  required
                />
              </FieldWrapper>
              <FieldWrapper id="bulk-end" label="To" required>
                <Input
                  id="bulk-end"
                  type="time"
                  value={bulkEnd}
                  onChange={(e) => setBulkEnd(e.target.value)}
                  required
                />
              </FieldWrapper>
            </div>
            <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={skipOverlaps}
                onChange={(e) => setSkipOverlaps(e.target.checked)}
                className="h-4 w-4 accent-primary"
              />
              <span>Skip intervals that overlap existing slots</span>
            </label>
            <Button type="submit" size="sm" isLoading={bulkMutation.isPending}>
              Generate Slots
            </Button>
          </form>
        </Card>

        {/* Single Slot Creator */}
        <Card className="p-5">
          <div className="mb-4 flex items-center gap-2">
            <Plus className="h-4 w-4 text-foreground" />
            <h2 className="text-base font-semibold">Add Single Slot</h2>
          </div>
          <form onSubmit={handleSingleSubmit} className="space-y-4">
            <FieldWrapper id="single-date" label="Date" required>
              <Input
                id="single-date"
                type="date"
                value={singleDate}
                onChange={(e) => setSingleDate(e.target.value)}
                required
              />
            </FieldWrapper>
            <div className="grid grid-cols-2 gap-3">
              <FieldWrapper id="single-start" label="Start time" required>
                <Input
                  id="single-start"
                  type="time"
                  value={singleStart}
                  onChange={(e) => setSingleStart(e.target.value)}
                  required
                />
              </FieldWrapper>
              <FieldWrapper id="single-end" label="End time" required>
                <Input
                  id="single-end"
                  type="time"
                  value={singleEnd}
                  onChange={(e) => setSingleEnd(e.target.value)}
                  required
                />
              </FieldWrapper>
            </div>
            <Button
              type="submit"
              variant="secondary"
              size="sm"
              isLoading={createSingleMutation.isPending}
            >
              Add Single Slot
            </Button>
          </form>
        </Card>
      </div>

      {/* Existing Slots List */}
      <Card className="p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold">Published Schedule</h2>
          <div className="w-40">
            <Select
              aria-label="Filter slots by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as SlotStatus | '')}
            >
              <option value="">All Statuses</option>
              <option value="available">Available</option>
              <option value="booked">Booked</option>
              <option value="blocked">Blocked</option>
            </Select>
          </div>
        </div>

        {slotsQuery.isLoading ? (
          <LoadingSkeleton rows={3} />
        ) : slotsQuery.isError ? (
          <Alert variant="error" message={getErrorMessage(slotsQuery.error)} />
        ) : slotsQuery.data && slotsQuery.data.length > 0 ? (
          <div className="divide-y divide-border">
            {slotsQuery.data.map((slot) => (
              <div
                key={slot.id}
                className="flex flex-col justify-between gap-2 py-3 sm:flex-row sm:items-center"
              >
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-sm font-semibold">{formatDateHeading(slot.startTime)}</span>
                  <span className="text-xs text-muted-foreground">
                    {formatTimeRange(slot.startTime, slot.endTime)}
                  </span>
                  <StatusBadge status={slot.status} />
                </div>

                {slot.status !== 'booked' && (
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        toggleBlockMutation.mutate({
                          id: slot.id,
                          status: slot.status === 'available' ? 'blocked' : 'available',
                        })
                      }
                    >
                      {slot.status === 'available' ? (
                        <>
                          <Lock className="h-3.5 w-3.5" />
                          Block
                        </>
                      ) : (
                        <>
                          <Unlock className="h-3.5 w-3.5" />
                          Unblock
                        </>
                      )}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => deleteMutation.mutate(slot.id)}
                      aria-label="Delete slot"
                    >
                      <Trash2 className="h-3.5 w-3.5 text-destructive" />
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<CalendarClock className="h-6 w-6" />}
            title="No availability slots yet"
            description="Use the bulk generator above to publish open consultation slots quickly."
          />
        )}
      </Card>
    </div>
  );
}
