import axios from "axios";
import { useState } from "react";

export function ProductSearch() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);

  const handleSearch = async (e) => {
    const q = e.target.value;
    setQuery(q);
    if (q.length < 2) return; // avoid spamming API

    const res = await axios.get(`http://localhost:4000/ai-search?q=${q}`);
    setResults(res.data);
  };

  return (
    <div className="p-4">
      <input
        className="border rounded p-2 w-full"
        placeholder="Search products..."
        value={query}
        onChange={handleSearch}
      />
      <ul>
        {results.map(r => (
          <li key={r.id}>{r.name} - ${r.price}</li>
        ))}
      </ul>
    </div>
  );
}
