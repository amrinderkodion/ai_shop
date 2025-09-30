export default function CrudTable({ data, fields, relatedData = {}, onEdit, onDelete }) {
  return (
    <table className="w-full border border-gray-200">
      <thead className="bg-gray-100">
        <tr>
          <th className="p-2 border">ID</th>
          {fields.map((field) => (
            <th key={field.name} className="p-2 border">
              {field.label}
            </th>
          ))}
          <th className="p-2 border">Actions</th>
        </tr>
      </thead>
      <tbody>
        {console.log(data)}
        {(Array.isArray(data) ? (
          data.map((item) => (
          <tr key={item.id}>
            <td className="p-2 border">{item.id}</td>

            {fields.map((field) => {
              const value = item[field.name];
              const relatedItems = relatedData[field.relation?.resource];
              const itemsToFind = Array.isArray(relatedItems) ? relatedItems : [];

              if (field.relation) {
                if (Array.isArray(value)) {
                  // multiple related items
                  return (
                    <td key={field.name} className="p-2 border">
                      {value
                        .map(product => product.name) 
                        .join(", ")/*value
                        .map(
                          (id) =>
                            (itemsToFind || []).find((r) => String(r.id) === String(id))?.name || id
                        )
                        .join(", ")*/}
                    </td>
                  );
                } else {
                  // single related item
                  return (
                    <td key={field.name} className="p-2 border">
                      {(itemsToFind || []).find((r) => String(r.id) === String(value))?.name || value}
                    </td>
                  );
                }
              }

              return <td key={field.name} className="p-2 border">{value}</td>;
            })}

            <td className="p-2 border flex gap-2">
              <button
                className="bg-yellow-500 text-white px-2 py-1 rounded"
                onClick={() => onEdit(item)}
              >
                Edit
              </button>
              <button
                className="bg-red-500 text-white px-2 py-1 rounded"
                onClick={() => onDelete(item.id)}
              >
                Delete
              </button>
            </td>
          </tr>
        ))): (
          <tr>
            <td colSpan={fields.length + 2} className="p-4 text-center text-gray-500">
              No data available.
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
