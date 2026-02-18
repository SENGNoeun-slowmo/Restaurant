// DailyReportItem.jsx
import { useState } from "react";
import axios from "axios";

export default function DailyReportItem({ show, onClose }) {
  const [date, setDate] = useState("");
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  const api = axios.create({ baseURL: "http://127.0.0.1:8000/api" });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!date) return alert("Please select a date");

    setLoading(true);
    setError("");
    setReport(null);
    setCurrentPage(1);

    try {
      const res = await api.post("/report-items/daily", { date });
      setReport(res.data);
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || err.message);
    } finally {
      setLoading(false);
    }
  };

  if (!show) return null;

  // Only calculate pagination when report exists
  const currentItems = report
    ? report.items.slice(
        (currentPage - 1) * itemsPerPage,
        currentPage * itemsPerPage
      )
    : [];
  const totalPages = report
    ? Math.ceil(report.items.length / itemsPerPage)
    : 0;

  // Helper: format datetime
  const formatDateTime = (dt) => {
    if (!dt) return "-";
    return new Date(dt).toLocaleString("en-US", {
      year: "numeric",
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="fixed inset-0 bg-black/30 bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white p-4 rounded-lg max-w-4xl w-full mx-4 max-h-[80vh] overflow-y-auto">
        <h2 className="text-xl font-bold mb-4">
          Daily Deleted Order Items Report
        </h2>

        {/* Date Form */}
        <form onSubmit={handleSubmit} className="mb-4 px-10">
          <label className="block mb-2 font-semibold">Select Date:</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="border p-2 w-full mb-2"
          />
          <div className="flex gap-2 mb-4">
            <button
              type="submit"
              className="bg-blue-500 text-white px-4 py-2 rounded"
              disabled={loading}
            >
              {loading ? "Loading..." : "Generate"}
            </button>
            <button
              onClick={onClose}
              type="button"
              className="px-4 py-2 bg-gray-300 rounded"
            >
              Close
            </button>
          </div>
        </form>

        {/* Error */}
        {error && <p className="text-red-500">{error}</p>}

        {/* Report */}
        {report && (
          <div className="mt-4">
            <h3 className="font-semibold mb-2">Report for {report.date}</h3>
            <p>Total Quantity: {report.total_quantity}</p>
            <p>Total Sales: ${report.total_sales.toFixed(2)}</p>

            <table className="w-full mt-2 border border-collapse text-sm">
              <thead>
                <tr className="bg-gray-100 border-b">
                  <th className="border px-2 py-1 text-left">No</th>
                  <th className="border px-2 py-1 text-left">Menu</th>
                  <th className="border px-2 py-1 text-right">Qty</th>
                  <th className="border px-2 py-1 text-right">Price</th>
                  <th className="border px-2 py-1 text-right">Subtotal</th>
                  <th className="border px-2 py-1 text-right">Date Start</th>
                  <th className="border px-2 py-1 text-right">Date End</th>
                </tr>
              </thead>
              <tbody>
                {currentItems.map((item, index) => (
                  <tr key={item.id} className="border-b">
                    <td className="border px-2 py-1">
                      {(currentPage - 1) * itemsPerPage + index + 1}
                    </td>
                    <td className="border px-2 py-1">
                      {item.menu?.name || "N/A"}
                    </td>
                    <td className="border px-2 py-1 text-right">
                      {item.quantity}
                    </td>
                    <td className="border px-2 py-1 text-right">
                      ${parseFloat(item.price).toFixed(2)}
                    </td>
                    <td className="border px-2 py-1 text-right">
                      ${parseFloat(item.subtotal).toFixed(2)}
                    </td>
                    <td className="border px-2 py-1 text-right">
                      {formatDateTime(item.created_at)}
                    </td>
                    <td className="border px-2 py-1 text-right">
                      {formatDateTime(item.updated_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex justify-between gap-2 mt-4">
                <button
                  onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                  disabled={currentPage === 1}
                  className="px-3 py-1 border rounded disabled:opacity-50"
                >
                  Prev
                </button>

                <span>
                  Page {currentPage} of {totalPages}
                </span>

                <button
                  onClick={() =>
                    setCurrentPage((p) => Math.min(p + 1, totalPages))
                  }
                  disabled={currentPage === totalPages}
                  className="px-3 py-1 border rounded disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
