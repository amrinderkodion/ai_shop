import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import client from "../api/client";
import CrudTable from "../components/CrudTable";
import CrudForm from "../components/CrudForm";

export default function CrudFeature({ resourceKey, endpoint, fields }) {
  const queryClient = useQueryClient();
  const [editingItem, setEditingItem] = useState(null);

  // ------------------------
  // Main resource query
  // ------------------------
  const { data: items = [], isLoading, error } = useQuery({
    queryKey: [resourceKey],
    queryFn: () => client.get(endpoint).then((res) => res.data),
  });

  // ------------------------
  // Related resources queries
  // ------------------------
  const relatedData = {};
  fields
    .filter((f) => f.relation)
    .forEach((f) => {
      const { resource } = f.relation;
      const query = useQuery({
        queryKey: [resource],
        queryFn: () => client.get(`/${resource}`).then((res) => res.data),
      });
      relatedData[resource] = query.data || [];
    });

  // ------------------------
  // Mutations
  // ------------------------
  const createMutation = useMutation({
    mutationFn: (newItem) => {
      const payload = { ...newItem };
      delete payload.id; // let server generate string ID
      return client.post(endpoint, payload);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [resourceKey] }),
  });

  const updateMutation = useMutation({
    mutationFn: (updatedItem) => client.put(`${endpoint}/${updatedItem.id}`, updatedItem),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [resourceKey] }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => client.delete(`${endpoint}/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [resourceKey] }),
  });

  // ------------------------
  // Event Handlers
  // ------------------------
  const handleCreate = (item) => createMutation.mutate(item);
  const handleUpdate = (item) => updateMutation.mutate(item);
  const handleDelete = (id) => deleteMutation.mutate(id);

  // ------------------------
  // Render
  // ------------------------
  const relatedQueries = fields
  .filter((f) => f.relation)
  .map((f) => {
    const { resource } = f.relation;
    return useQuery({
      queryKey: [resource],
      queryFn: () => client.get(`/${resource}`).then((res) => res.data),
    });
  });
  const relatedIsLoading = relatedQueries.some(q => q.isLoading);
  if (isLoading || relatedIsLoading) return <p>Loading...</p>;
  if (error) return <p>Error loading data</p>;

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold capitalize">{resourceKey}</h2>

      {/* Form for create/update */}
      <CrudForm
        fields={fields}
        onSubmit={(item) => {
          editingItem ? handleUpdate(item) : handleCreate(item);
          setEditingItem(null);
        }}
        initialData={editingItem}
        relatedData={relatedData}
        onCancel={() => setEditingItem(null)}
      />

      {/* Table for listing items */}
      <CrudTable
        data={items}
        fields={fields}
        relatedData={relatedData}
        onEdit={setEditingItem}
        onDelete={handleDelete}
      />
    </div>
  );
}
