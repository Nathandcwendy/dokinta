/**
 * Admin canonical specialties catalog CRUD page (`/admin/specialties`).
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Tags, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { getErrorMessage } from '../../api/client';
import { specialtiesApi } from '../../api/endpoints';
import {
  Alert,
  Button,
  Card,
  EmptyState,
  FieldWrapper,
  Input,
  LoadingSkeleton,
} from '../../components/ui/Primitives';

export function AdminSpecialtiesPage() {
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const query = useQuery({
    queryKey: ['specialties'],
    queryFn: specialtiesApi.list,
  });

  const createMutation = useMutation({
    mutationFn: specialtiesApi.create,
    onSuccess: () => {
      setName('');
      setDescription('');
      setFeedback({ type: 'success', text: 'Specialty added to catalog.' });
      void queryClient.invalidateQueries({ queryKey: ['specialties'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-overview'] });
    },
    onError: (err) => setFeedback({ type: 'error', text: getErrorMessage(err) }),
  });

  const deleteMutation = useMutation({
    mutationFn: specialtiesApi.remove,
    onSuccess: () => {
      setFeedback({ type: 'success', text: 'Specialty removed.' });
      void queryClient.invalidateQueries({ queryKey: ['specialties'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-overview'] });
    },
    onError: (err) => setFeedback({ type: 'error', text: getErrorMessage(err) }),
  });

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setFeedback(null);
    createMutation.mutate({
      name: name.trim(),
      description: description.trim() || null,
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Medical Specialties Catalog</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage the canonical specialty list used for doctor profiles and patient search filters.
        </p>
      </div>

      {feedback && (
        <Alert
          variant={feedback.type === 'success' ? 'success' : 'error'}
          message={feedback.text}
        />
      )}

      <Card className="p-5">
        <form onSubmit={handleSubmit} className="grid gap-3 sm:grid-cols-12 sm:items-end">
          <div className="sm:col-span-4">
            <FieldWrapper id="spec-name" label="Specialty name" required>
              <Input
                id="spec-name"
                placeholder="e.g. Neurology"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </FieldWrapper>
          </div>
          <div className="sm:col-span-6">
            <FieldWrapper id="spec-desc" label="Short description">
              <Input
                id="spec-desc"
                placeholder="Brain, spinal cord, and nervous system care"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </FieldWrapper>
          </div>
          <div className="sm:col-span-2">
            <Button type="submit" className="w-full" isLoading={createMutation.isPending}>
              <Plus className="h-4 w-4" />
              Add
            </Button>
          </div>
        </form>
      </Card>

      {query.isLoading ? (
        <LoadingSkeleton rows={3} />
      ) : query.isError ? (
        <Alert variant="error" message={getErrorMessage(query.error)} />
      ) : query.data && query.data.length > 0 ? (
        <div className="grid gap-3 md:grid-cols-2">
          {query.data.map((spec) => (
            <Card key={spec.id} className="flex items-start justify-between gap-3 p-4">
              <div>
                <p className="font-semibold">{spec.name}</p>
                <p className="text-xs font-mono text-muted-foreground">{spec.slug}</p>
                {spec.description && (
                  <p className="mt-1 text-xs text-muted-foreground">{spec.description}</p>
                )}
              </div>
              <Button
                variant="ghost"
                size="sm"
                aria-label={`Delete ${spec.name}`}
                onClick={() => deleteMutation.mutate(spec.id)}
              >
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<Tags className="h-6 w-6" />}
          title="No specialties configured"
          description="Add specialties above so doctors can tag their profiles."
        />
      )}
    </div>
  );
}
