import { useState } from "react";
import { generateAIReport } from "../api/ai";

export default function Reports() {
  const [loading, setLoading] = useState(false);

  const handleGenerate = async () => {
    setLoading(true);
    const report = await generateAIReport({ type: "monthly" });
    const url = window.URL.createObjectURL(new Blob([report]));
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "report.pdf");
    document.body.appendChild(link);
    link.click();
    setLoading(false);
  };

  return (
    <div className="border p-4 rounded-lg shadow">
      <h2 className="text-xl font-semibold mb-2">Reports</h2>
      <button
        onClick={handleGenerate}
        className="bg-green-500 text-white px-4 py-2 rounded"
        disabled={loading}
      >
        {loading ? "Generating..." : "Generate Report"}
      </button>
    </div>
  );
}
