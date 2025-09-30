import { useEffect, useState } from "react";
import { getAIAnalytics } from "../api/ai";
import ReactApexChart from "react-apexcharts";

export default function Analytics() {
  const [data, setData] = useState([]);

  useEffect(() => {
    getAIAnalytics().then(res => setData(res.analytics || [])); // use analytics array
  }, []);

  const seriesData = data.map(d => ({
    x: `User ${d.userId}`, // use userId as x-axis label
    y: d.totalRevenue ?? 0  // use totalRevenue as y value
  }));

  const series = [{ name: "Revenue", data: seriesData }];

  const options = {
    chart: { id: "analytics-chart" },
    xaxis: { type: "category" },
    tooltip: { y: { formatter: val => `$${val}` } }
  };

  return (
    seriesData.length > 0 
      ? <ReactApexChart type="line" series={series} options={options} height={300} />
      : <p>Loading analytics...</p>
  );
}
