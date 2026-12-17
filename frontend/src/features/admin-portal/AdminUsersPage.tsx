/**
 * Admin user management table (`/admin/users`) with role filter and activate/deactivate controls.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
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
} from '../../components/ui/Primitives';
import { useAuth } from '../../context/useAuth';
import { type UserRole } from '../../types/api';

export function AdminUsersPage() {
  const { user: currentAdmin } = useAuth();
  const queryClient = useQueryClient();
  const [role, setRole] = useState<UserRole | ''>('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const query = useQuery({
    queryKey: ['admin-users', { role, q, page }],
    queryFn: () =>
      adminApi.listUsers({
        role: role || undefined,
        q: q.trim() || undefined,
        page,
        limit: 12,
      }),
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: number; isActive: boolean }) =>
      adminApi.updateUserStatus(id, isActive),
    onSuccess: () => {
      setFeedback({ type: 'success', text: 'User account status updated.' });
      void queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-overview'] });
    },
    onError: (err) => setFeedback({ type: 'error', text: getErrorMessage(err) }),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">User Directory</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Monitor platform accounts and activate or deactivate access immediately.
        </p>
      </div>

      <Card className="flex flex-wrap gap-3 p-4">
        <div className="min-w-[220px] flex-1">
          <Input
            placeholder="Search by name or email..."
            aria-label="Search users"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <div className="w-44">
          <Select
            aria-label="Filter users by role"
            value={role}
            onChange={(e) => {
              setRole(e.target.value as UserRole | '');
              setPage(1);
            }}
          >
            <option value="">All Roles</option>
            <option value="patient">Patients</option>
            <option value="doctor">Doctors</option>
            <option value="admin">Admins</option>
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
        <LoadingSkeleton rows={4} />
      ) : query.isError ? (
        <Alert variant="error" message={getErrorMessage(query.error)} />
      ) : query.data && query.data.items.length > 0 ? (
        <>
          <Card className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-muted/50 text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {query.data.items.map((u) => {
                  const isSelf = currentAdmin?.id === u.id;
                  return (
                    <tr key={u.id}>
                      <td className="px-4 py-3">
                        <p className="font-semibold">{u.fullName}</p>
                        <p className="text-xs text-muted-foreground">{u.email}</p>
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone="primary">{u.role}</Badge>
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={u.isActive ? 'emerald' : 'rose'}>
                          {u.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          size="sm"
                          variant={u.isActive ? 'outline' : 'secondary'}
                          disabled={isSelf}
                          onClick={() => toggleMutation.mutate({ id: u.id, isActive: !u.isActive })}
                        >
                          {isSelf ? 'Current Admin' : u.isActive ? 'Deactivate' : 'Activate'}
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Card>
          <Pagination meta={query.data.meta} onPageChange={setPage} />
        </>
      ) : (
        <EmptyState
          title="No users found"
          description="Adjust your role or keyword filter to see accounts."
        />
      )}
    </div>
  );
}
