import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../api/resources";

export function useCrud(resourceKey, endpoint) {
  const queryClient = useQueryClient();

  const list = useQuery({
    queryKey: [resourceKey],
    queryFn: api.fetch(endpoint),
  });

  const create = useMutation({
    mutationFn: api.create(endpoint),
    onSuccess: () => queryClient.invalidateQueries([resourceKey]),
  });

  const update = useMutation({
    mutationFn: api.update(endpoint),
    onSuccess: () => queryClient.invalidateQueries([resourceKey]),
  });

  const remove = useMutation({
    mutationFn: api.remove(endpoint),
    onSuccess: () => queryClient.invalidateQueries([resourceKey]),
  });

  return { list, create, update, remove };
}
