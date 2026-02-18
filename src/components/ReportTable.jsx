function ReportTable({ orders, startIndex = 0 }) {
  return (
    <table className="w-full mt-2 border border-collapse text-sm">
      <thead>
        <tr className="bg-gray-100 border-b">
          <th className="border px-2 py-1 text-left">No</th>
          <th className="border px-2 py-1 text-left">Order ID</th>
          <th className="border px-2 py-1 text-left">Date</th>
          <th className="border px-2 py-1 text-left">Table</th>
          <th className="border px-2 py-1 text-left">Total</th>
          <th className="border px-2 py-1 text-right">Date Start</th>
          <th className="border px-2 py-1 text-right">Date End</th>
        </tr>
      </thead>
      <tbody>
        {orders.map((order, index) => (
          <tr key={order.id}>
            <td className="border px-2 py-1 text-right">
              {startIndex + index + 1}
            </td>
            <td className="border px-2 py-1 text-right">{order.id}</td>
            <td className="border px-2 py-1 text-right">{order.date}</td>
            <td className="border px-2 py-1 text-right">{order.table_name}</td>
            <td className="border px-2 py-1 text-right">
              ${parseFloat(order.total_amount).toFixed(2)}
            </td>
            <td className="border px-2 py-1 text-right">
              {order.endDate}
            </td>
            <td className="border px-2 py-1 text-right">
              {order.startDate}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default ReportTable;
