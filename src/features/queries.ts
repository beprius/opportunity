import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { activityRepository } from '@/data/activityRepository';
import { responseRepository } from '@/data/responseRepository';
import type { ActivityInput, ResponseUpdate } from '@/domain/types';
import { useAuth } from '@/auth/AuthProvider';

export const qk = {
  activities: (scope: 'mine' | 'all') => ['activities', scope] as const,
  activity: (id: string) => ['activity', id] as const,
  links: (id: string) => ['links', id] as const,
  responses: (ids: string[]) => ['responses', ...[...ids].sort()] as const,
};

/** Own activities (users) or, with scope 'all', every activity (supervisors; RLS enforces it server-side). */
export function useActivities(scope: 'mine' | 'all' = 'mine') {
  const { profile } = useAuth();
  return useQuery({
    queryKey: qk.activities(scope),
    queryFn: () => activityRepository.list(scope === 'mine' && profile ? { ownerId: profile.id } : {}),
    enabled: !!profile,
  });
}

export function useActivity(id: string) {
  return useQuery({ queryKey: qk.activity(id), queryFn: () => activityRepository.get(id) });
}

export function useLinks(id: string) {
  return useQuery({ queryKey: qk.links(id), queryFn: () => activityRepository.links(id) });
}

export function useResponses(activityIds: string[], enabled = true) {
  return useQuery({ queryKey: qk.responses(activityIds), queryFn: () => responseRepository.forActivities(activityIds), enabled: enabled && activityIds.length > 0 });
}

function useInvalidateActivityData() {
  const qc = useQueryClient();
  return () => Promise.all([
    qc.invalidateQueries({ queryKey: ['activities'] }),
    qc.invalidateQueries({ queryKey: ['activity'] }),
    qc.invalidateQueries({ queryKey: ['responses'] }),
    qc.invalidateQueries({ queryKey: ['links'] }),
    qc.invalidateQueries({ queryKey: ['dashboard'] }),
  ]);
}

export function useCreateActivity() {
  const inv = useInvalidateActivityData();
  return useMutation({ mutationFn: (input: ActivityInput) => activityRepository.create(input), onSuccess: inv });
}

export function useUpdateActivity() {
  const inv = useInvalidateActivityData();
  return useMutation({ mutationFn: ({ id, input }: { id: string; input: Partial<ActivityInput> }) => activityRepository.update(id, input), onSuccess: inv });
}

export function useDeleteActivities() {
  const inv = useInvalidateActivityData();
  return useMutation({
    mutationFn: async (ids: string[]) => { for (const id of ids) await activityRepository.remove(id); },
    onSettled: inv,
  });
}

export function useUpdateResponse() {
  const inv = useInvalidateActivityData();
  return useMutation({ mutationFn: ({ id, patch }: { id: string; patch: ResponseUpdate }) => responseRepository.update(id, patch), onSuccess: inv });
}

export function useDeleteResponses() {
  const inv = useInvalidateActivityData();
  return useMutation({ mutationFn: (ids: string[]) => responseRepository.removeMany(ids), onSettled: inv });
}

export function useDeleteAllResponses() {
  const inv = useInvalidateActivityData();
  return useMutation({ mutationFn: (activityId: string) => responseRepository.removeAllOfActivity(activityId), onSettled: inv });
}

export function useLinkMutations(activityId: string) {
  const qc = useQueryClient();
  const inv = () => qc.invalidateQueries({ queryKey: qk.links(activityId) });
  return {
    regenerate: useMutation({ mutationFn: (kind: 'main' | 'ges') => activityRepository.regenerateLink(activityId, kind), onSuccess: inv }),
    setActive: useMutation({ mutationFn: ({ id, active }: { id: string; active: boolean }) => activityRepository.setLinkActive(id, active), onSuccess: inv }),
  };
}
