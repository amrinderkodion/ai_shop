import { useState, useEffect } from "react";

export default function CrudForm({
  fields,
  onSubmit,
  initialData,
  relatedData = {},
  onCancel, // ✅ new prop
}) {
  const [formData, setFormData] = useState({});

  useEffect(() => {
    if (initialData) {
      setFormData(initialData);
    } else {
      setFormData({});
    }
  }, [initialData]);

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(formData);
    setFormData({});
  };

  const handleCancel = () => {
    setFormData({});
    if (onCancel) onCancel(); // ✅ notify parent to clear editingItem
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="p-4 border rounded-lg shadow-md space-y-3 bg-gray-50"
    >
      {fields.map((field) => {
        if (field.relation) {
          const relatedItems = relatedData[field.relation.resource] || [];
          const itemsToRender = Array.isArray(relatedItems) ? relatedItems : [];
          return (
            <div key={field.name}>
              <label className="block text-sm font-medium">{field.label}</label>
              <select
                className="border p-2 w-full rounded"
                value={formData[field.name] || ""}
                onChange={(e) => handleChange(field.name, e.target.value)}
              >
                <option value="">Select {field.label}</option>
                {itemsToRender.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name || `ID ${item.id}`}
                  </option>
                ))}
              </select>
            </div>
          );
        }

        return (
          <div key={field.name}>
            <label className="block text-sm font-medium">{field.label}</label>
            <input
              className="border p-2 w-full rounded"
              type={field.type || "text"}
              value={formData[field.name] || ""}
              onChange={(e) => handleChange(field.name, e.target.value)}
            />
          </div>
        );
      })}

      <div className="flex gap-2">
        <button
          type="submit"
          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
        >
          {initialData ? "Update" : "Create"}
        </button>

        {initialData && (
          <button
            type="button"
            onClick={handleCancel}
            className="bg-gray-400 text-white px-4 py-2 rounded hover:bg-gray-500"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
