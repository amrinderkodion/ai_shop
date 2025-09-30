import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import axios from "axios";
import { Link } from "@tanstack/react-router";

export default function Shop() {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState(search);
  const [page, setPage] = useState(1);
  const pageSize = 12; // items per page

  // Debounce AI search
  useEffect(() => {
    const handler = setTimeout(() => setDebouncedSearch(search), 500);
    return () => clearTimeout(handler);
  }, [search]);

  // Fetch products (pagination) when no search query
  const { data: allProductsData = [], isLoading: isProductsLoading } = useQuery({
    queryKey: ["products", page],
    queryFn: async () => {
      const res = await axios.get(
        `http://localhost:4000/products?_page=${page}&_limit=${pageSize}`
      );
      return res.data;
    },
    keepPreviousData: true,
    enabled: search === "",
  });

  // Simple search
  const { data: simpleSearchResults = [], isFetching: isSimpleFetching } = useQuery({
    queryKey: ["simple-search", search],
    queryFn: async () => {
      const res = await axios.get(`http://localhost:4000/simple-search?q=${search}`);
      return res.data;
    },
    enabled: !!search && search.length > 1,
  });

  // AI search
  const { data: aiSearchResults = [], isFetching: isAiFetching } = useQuery({
    queryKey: ["ai-search", debouncedSearch],
    queryFn: async () => {
      const res = await axios.get(`http://localhost:4000/ai-search?q=${debouncedSearch}`);
      return res.data;
    },
    enabled: !!debouncedSearch && debouncedSearch.length > 2,
  });

  // Combine and de-duplicate results
  const combinedResults = (() => {
    if (!search) return allProductsData;

    if (isAiFetching) return simpleSearchResults;

    const combined = [...simpleSearchResults];
    const simpleIds = new Set(simpleSearchResults.map(p => p.id));
    aiSearchResults.forEach(p => {
      if (!simpleIds.has(p.id)) combined.push(p);
    });
    return combined;
  })();

  const isLoading = isProductsLoading || isSimpleFetching || isAiFetching;

  return (
    <div className="max-w-6xl mx-auto p-6">
      <h1 className="text-3xl font-bold mb-4">Shop</h1>

      <input
        type="text"
        placeholder="Search products..."
        value={search}
        onChange={(e) => {
          setSearch(e.target.value);
          setPage(1); // reset pagination on new search
        }}
        className="border rounded-xl p-2 w-full mb-6 shadow-sm"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
        {combinedResults.map((p) => (
          <Link
            key={p.id}
            to="/products/$productId"
            params={{ productId: p.id }}
            className="rounded-2xl border shadow hover:shadow-lg transition p-4 flex flex-col"
          >
            <img
              src={p.image}
              alt={p.name}
              className="w-full h-48 object-cover rounded-xl mb-4"
            />
            <h2 className="text-lg font-semibold">{p.name}</h2>
            <p className="text-gray-600 text-sm line-clamp-2">{p.description}</p>
            <p className="mt-auto font-bold text-blue-600">${p.price}</p>
          </Link>
        ))}
      </div>

      {isLoading && <p className="text-gray-500 text-center mt-6">Loading...</p>}
      {!isLoading && combinedResults.length === 0 && (
        <p className="text-gray-500 text-center mt-6">No products found.</p>
      )}

      {/* Pagination Controls */}
      {!search && (
        <div className="flex justify-center mt-6 gap-2">
          <button
            className="px-4 py-2 border rounded"
            onClick={() => setPage((old) => Math.max(old - 1, 1))}
            disabled={page === 1}
          >
            Previous
          </button>
          <span className="px-4 py-2">Page {page}</span>
          <button
            className="px-4 py-2 border rounded"
            onClick={() => setPage((old) => old + 1)}
            disabled={allProductsData.length < pageSize}
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
