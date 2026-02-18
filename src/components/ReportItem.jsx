export default function ReportItem({report,currentPage,}) {
  return (
   <div className="mt-4">
        <h3 className="font-semibold mb-2">Report for {report.date}</h3>
        <p>Total Quantity: {report.total_quantity}</p>
        <p>Total Sales: ${report.total_sales.toFixed(2)}</p>

        <table className="w-full mt-2 border border-collapse">
          <thead>
            <tr className="border-b">
              <th className="border px-2 py-1 text-left">Menu</th>
              <th className="border px-2 py-1 text-right">Qty</th>
              <th className="border px-2 py-1 text-right">Price</th>
              <th className="border px-2 py-1 text-right">Subtotal</th>
            </tr>
          </thead>
          <tbody>
            {currentItems.map((item) => (
              <tr key={item.id} className="border-b">
                <td className="border px-2 py-1">{item.menu?.name || "N/A"}</td>
                <td className="border px-2 py-1 text-right">{item.quantity}</td>
                <td className="border px-2 py-1 text-right">${parseFloat(item.price).toFixed(2)}</td>
                <td className="border px-2 py-1 text-right">${parseFloat(item.subtotal).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Pagination */}
        <div className="flex justify-center gap-2 mt-4">
          <button
            onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
            disabled={currentPage === 1}
            className="px-3 py-1 border rounded disabled:opacity-50"
          >
            Prev
          </button>

          <span className="px-3 py-1 border rounded">
            {currentPage} / {totalPages}
          </span>

          <button
            onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
            disabled={currentPage === totalPages}
            className="px-3 py-1 border rounded disabled:opacity-50"
          >
            Next
          </button>
        </div>
      </div>
  );
}
