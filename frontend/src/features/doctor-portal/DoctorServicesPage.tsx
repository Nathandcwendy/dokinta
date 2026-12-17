/**
 * Doctor consultation services & pricing CRUD page (`/doctor/services`).
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BriefcaseMedical, Edit2, Plus, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { getErrorMessage } from '../../api/client';
import { doctorsApi } from '../../api/endpoints';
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
  Select,
  Textarea,
} from '../../components/ui/Primitives';
import { type ServiceConsultationMode, type ServiceItem } from '../../types/api';
import { formatConsultationMode, formatFee } from '../../utils/format';

export function DoctorServicesPage() {
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ServiceItem | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [durationMinutes, setDurationMinutes] = useState('30');
  const [feeAmount, setFeeAmount] = useState('15000');
  const [consultationMode, setConsultationMode] = useState<ServiceConsultationMode>('both');
  const [isActive, setIsActive] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const servicesQuery = useQuery({
    queryKey: ['doctor-own-services'],
    queryFn: doctorsApi.listOwnServices,
    retry: false,
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        title: title.trim(),
        description: description.trim() || null,
        durationMinutes: Number(durationMinutes),
        feeAmount: Number(feeAmount),
        consultationMode,
        isActive,
      };
      if (editing) {
        return doctorsApi.updateOwnService(editing.id, payload);
      }
      return doctorsApi.createOwnService(payload);
    },
    onSuccess: () => {
      setModalOpen(false);
      setEditing(null);
      setFeedback({ type: 'success', text: 'Consultation service saved.' });
      void queryClient.invalidateQueries({ queryKey: ['doctor-own-services'] });
      void queryClient.invalidateQueries({ queryKey: ['doctor-dashboard'] });
    },
    onError: (err) => setFeedback({ type: 'error', text: getErrorMessage(err) }),
  });

  const deleteMutation = useMutation({
    mutationFn: doctorsApi.deleteOwnService,
    onSuccess: (res) => {
      setFeedback({
        type: 'success',
        text: res.message ?? 'Service deleted successfully.',
      });
      void queryClient.invalidateQueries({ queryKey: ['doctor-own-services'] });
      void queryClient.invalidateQueries({ queryKey: ['doctor-dashboard'] });
    },
    onError: (err) => setFeedback({ type: 'error', text: getErrorMessage(err) }),
  });

  function openCreate() {
    setEditing(null);
    setTitle('');
    setDescription('');
    setDurationMinutes('30');
    setFeeAmount('15000');
    setConsultationMode('both');
    setIsActive(true);
    setModalOpen(true);
  }

  function openEdit(svc: ServiceItem) {
    setEditing(svc);
    setTitle(svc.title);
    setDescription(svc.description ?? '');
    setDurationMinutes(String(svc.durationMinutes));
    setFeeAmount(String(Number(svc.feeAmount)));
    setConsultationMode(svc.consultationMode);
    setIsActive(svc.isActive);
    setModalOpen(true);
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setFeedback(null);
    saveMutation.mutate();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Consultation Services & Fees</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Define the consultations patients can book with transparent pricing and duration.
          </p>
        </div>
        <Button size="sm" onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Add Service
        </Button>
      </div>

      {feedback && (
        <Alert
          variant={feedback.type === 'success' ? 'success' : 'error'}
          message={feedback.text}
        />
      )}

      {servicesQuery.isLoading ? (
        <LoadingSkeleton rows={3} />
      ) : servicesQuery.isError ? (
        <Alert variant="error" message={getErrorMessage(servicesQuery.error)} />
      ) : servicesQuery.data && servicesQuery.data.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2">
          {servicesQuery.data.map((svc) => (
            <Card key={svc.id} className="flex flex-col justify-between p-5">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h2 className="text-base font-semibold">{svc.title}</h2>
                  <Badge tone={svc.isActive ? 'emerald' : 'neutral'}>
                    {svc.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {svc.durationMinutes} mins · {formatConsultationMode(svc.consultationMode)}
                </p>
                {svc.description && (
                  <p className="mt-2.5 text-xs text-muted-foreground">{svc.description}</p>
                )}
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-border pt-4">
                <span className="text-base font-bold">
                  {formatFee(svc.feeAmount, svc.currency)}
                </span>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" onClick={() => openEdit(svc)}>
                    <Edit2 className="h-3.5 w-3.5" />
                    Edit
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => deleteMutation.mutate(svc.id)}
                    aria-label={`Delete ${svc.title}`}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-destructive" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<BriefcaseMedical className="h-6 w-6" />}
          title="No consultation services yet"
          description="Create at least one consultation service so patients can book your open slots."
          action={<Button onClick={openCreate}>Create First Service</Button>}
        />
      )}

      <Modal
        open={modalOpen}
        title={editing ? 'Edit Consultation Service' : 'New Consultation Service'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <FieldWrapper id="svc-title" label="Service title" required>
            <Input
              id="svc-title"
              placeholder="e.g. Initial Cardiology Consultation"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </FieldWrapper>

          <div className="grid grid-cols-2 gap-3">
            <FieldWrapper id="svc-duration" label="Duration (minutes)" required>
              <Input
                id="svc-duration"
                type="number"
                min={10}
                max={240}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
                required
              />
            </FieldWrapper>

            <FieldWrapper id="svc-fee" label="Fee (NGN)" required>
              <Input
                id="svc-fee"
                type="number"
                min={0}
                step="100"
                value={feeAmount}
                onChange={(e) => setFeeAmount(e.target.value)}
                required
              />
            </FieldWrapper>
          </div>

          <FieldWrapper id="svc-mode" label="Consultation mode" required>
            <Select
              id="svc-mode"
              value={consultationMode}
              onChange={(e) => setConsultationMode(e.target.value as ServiceConsultationMode)}
            >
              <option value="both">Both In-Person & Online</option>
              <option value="in_person">In-Person Only</option>
              <option value="online">Online Only</option>
            </Select>
          </FieldWrapper>

          <FieldWrapper id="svc-desc" label="Description">
            <Textarea
              id="svc-desc"
              placeholder="What is included in this consultation?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </FieldWrapper>

          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="h-4 w-4 accent-primary"
            />
            <span>Active and visible for patient booking</span>
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={saveMutation.isPending}>
              {editing ? 'Update Service' : 'Create Service'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
