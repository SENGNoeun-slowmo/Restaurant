// // components/HistoryModal.jsx
// import { useState } from "react";
// import { X, Trash2, Calendar, Loader2 } from "lucide-react";

// function HistoryModal({
//   show,
//   historyDate,
//   historyOrders,
//   selectedHistoryOrders,
//   onDateChange,
//   onToggleOrder,
//   onDeleteSelected,
//   onClose,
//   onLoadOrders,
// }) {
//   const [loading, setLoading] = useState(false);

//   if (!show) return null;

//   async function loadOrders() {
//     setLoading(true);
//     try {
//       await onLoadOrders(historyDate);
//     } catch (err) {
//       console.error("Load orders failed", err);
//     } finally {
//       setLoading(false);
//     }
//   }

//   return (
//     <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
//       <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
//         {/* Header */}
//         <div className="flex justify-between items-center p-4 border-b">
//           <h3 className="font-bold text-lg flex items-center gap-2">
//             <Calendar size={20} />
//             History - Delete Orders by Date
//           </h3>
//           <button
//             onClick={onClose}
//             className="text-gray-500 hover:text-gray-700 p-1 rounded"
//           >
//             <X size={24} />
//           </button>
//         </div>

//         {/* Date Selector */}
//         <div className="p-4 border-b">
//           <div className="flex items-center gap-2">
//             <label className="font-medium">Select Date:</label>
//             <input
//               type="date"
//               value={historyDate}
//               onChange={onDateChange}
//               className="border rounded px-2 py-1"
//             />
//             <button
//               onClick={loadOrders}
//               disabled={loading}
//               className="px-3 py-1 bg-blue-500 text-white rounded disabled:opacity-50 flex items-center gap-1"
//             >
//               {loading ? <Loader2 size={16} className="animate-spin" /> : null}
//               {loading ? "Loading..." : "Load Orders"}
//             </button>
//           </div>
//         </div>

//         {/* Actions */}
//         <div className="p-4 border-b flex justify-end gap-2">
//           <button
//             onClick={onDeleteSelected}
//             disabled={selectedHistoryOrders.length === 0 || loading}
//             className="px-4 py-2 bg-red-500 text-white rounded flex items-center gap-1 disabled:opacity-50"
//           >
//             <Trash2 size={16} />
//             Delete Selected ({selectedHistoryOrders.length})
//           </button>
//         </div>

//         {/* Orders Table */}
//         <div className="p-4">
//           {loading ? (
//             <p className="text-center py-4 flex items-center justify-center gap-2">
//               <Loader2 className="animate-spin" size={20} />
//               Loading orders...
//             </p>
//           ) : historyOrders.length > 0 ? (
//             <table className="w-full border-collapse border border-gray-300">
//               <thead>
//                 <tr className="bg-gray-100">
//                   <th className="border border-gray-300 p-2 text-left">Select</th>
//                   <th className="border border-gray-300 p-2 text-left">Order ID</th>
//                   <th className="border border-gray-300 p-2 text-left">Table ID</th>
//                   <th className="border border-gray-300 p-2 text-left">Status</th>
//                   <th className="border border-gray-300 p-2 text-left">Total Amount</th>
//                   <th className="border border-gray-300 p-2 text-left">Created At</th>
//                 </tr>
//               </thead>
//               <tbody>
//                 {historyOrders.map((order) => (
//                   <tr key={order.id} className="hover:bg-gray-50">
//                     <td className="border border-gray-300 p-2">
//                       <input
//                         type="checkbox"
//                         checked={selectedHistoryOrders.includes(order.id)}
//                         onChange={() => onToggleOrder(order.id)}
//                         className="rounded"
//                       />
//                     </td>
//                     <td className="border border-gray-300 p-2">{order.id}</td>
//                     <td className="border border-gray-300 p-2">{order.table_id}</td>
//                     <td className="border border-gray-300 p-2">
//                       <span className={`px-2 py-1 rounded text-xs ${
//                         order.status === 'open' ? 'bg-yellow-200 text-yellow-800' :
//                         order.status === 'billed' ? 'bg-blue-200 text-blue-800' :
//                         order.status === 'paid' ? 'bg-green-200 text-green-800' : 'bg-gray-200 text-gray-800'
//                       }`}>
//                         {order.status}
//                       </span>
//                     </td>
//                     <td className="border border-gray-300 p-2">${(order.total_amount || 0).toFixed(2)}</td>
//                     <td className="border border-gray-300 p-2">{new Date(order.created_at).toLocaleDateString()}</td>
//                   </tr>
//                 ))}
//               </tbody>
//             </table>
//           ) : (
//             <p className="text-center py-8 text-gray-500">No orders found for {historyDate}. Try a different date.</p>
//           )}
//         </div>
//       </div>
//     </div>
//   );
// }

// export default HistoryModal;