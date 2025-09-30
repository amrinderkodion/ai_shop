import { useQuery } from "@tanstack/react-query";
import axios from "axios";
import { useParams, Link } from "@tanstack/react-router";

export default function ProductPage() {
  const { productId } = useParams({ from: "/products/$productId" });

  // Use a new useQuery to fetch the specific product by ID
  const { data: product, isLoading: isProductLoading } = useQuery({
    queryKey: ["product", productId],
    queryFn: async () => {
      const res = await axios.get(`http://localhost:4000/products/${productId}`);
      return res.data;
    },
    // The query will only run if a productId exists
    enabled: !!productId,
  });

  // Use another useQuery to fetch recommendations for the product
  const { data: recommended = [], isLoading: isRecommendedLoading } = useQuery({
    queryKey: ["recommendations", productId],
    queryFn: async () => {
      const res = await axios.get(`http://localhost:4000/recommendations?productId=${productId}`);
      return res.data;
    },
    // The query will only run if a productId exists
    enabled: !!productId,
  });


  if (isProductLoading) return <p className="p-4 text-gray-500">Loading product details...</p>;
  if (!product) return <p className="p-4 text-red-500">Product not found.</p>;

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="flex flex-col md:flex-row gap-6">
        <img
          src={product.image}
          alt={product.name}
          className="w-full md:w-1/2 rounded-2xl shadow-lg object-cover"
        />
        <div className="flex-1">
          <h1 className="text-3xl font-bold">{product.name}</h1>
          <p className="text-gray-600 my-4">{product.description}</p>
          <p className="text-lg text-gray-800 mb-2">
            <strong>Category:</strong> {product.category}
          </p>
          <p className="text-lg text-blue-600 font-bold mb-4">
            ${product.price}
          </p>
          <div className="flex gap-2 flex-wrap">
            {product.tags?.map((tag, idx) => (
              <span
                key={idx}
                className="bg-gray-200 text-gray-700 px-3 py-1 rounded-full text-sm"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>
      </div>

      {isRecommendedLoading ? (
        <p className="text-gray-500 mt-10">Loading recommendations...</p>
      ) : recommended.length > 0 ? (
        <div className="mt-10">
          <h2 className="text-2xl font-semibold mb-4">You may also like</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {recommended.map((p) => (
              <Link
                key={p.id}
                to="/products/$productId"
                params={{ productId: p.id }}
                className="rounded-2xl border shadow p-4 flex flex-col hover:shadow-lg transition"
              >
                <img
                  src={p.image}
                  alt={p.name}
                  className="w-full h-40 object-cover rounded-xl mb-2"
                />
                <h3 className="text-lg font-semibold">{p.name}</h3>
                <p className="text-blue-600 font-bold">${p.price}</p>
              </Link>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}