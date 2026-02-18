import { useState, useEffect } from "react";
import axios from "axios";

export default function MoveItemsModal({ show, onClose, orderId, tableOrderMap, selectedTable, onSelectTable }) {
  const [items, setItems] = useState([]);
  const [tables, setTables] = useState([]);
  const [selectedItems, setSelectedItems] = useState([]);
  const [targetTable, setTargetTable] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const api = axios.create({ baseURL: "http://127.0.0.1:8000/api" });

  // Load tables + items
  useEffect(() => {
    if (show) {
      fetchTables();
      fetchOrderItems(orderId);
    }
  }, [show, orderId]);

  const fetchTables = async () => {
    try {
      const res = await api.get("/tables");
      setTables(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchOrderItems = async (orderId) => {
    try {
      const res = await api.get(`/orders/${orderId}`);
      setItems(res.data.orderItems ?? []);
    } catch (err) {
      console.error(err);
    }
  };

  const toggleItem = (itemId) => {
    setSelectedItems((prev) =>
      prev.includes(itemId) ? prev.filter((id) => id !== itemId) : [...prev, itemId]
    );
  };

  const handleMove = async () => {
    if (selectedItems.length === 0 || !targetTable) {
      setMessage("⚠️ Please select at least one item and a target table.");
      return;
    }

    setLoading(true);
    try {
      const res = await api.post("/tables/move-items", {
        item_ids: selectedItems,
        target_table_id: targetTable,
      });
      setMessage("✅ " + res.data.message);
      fetchOrderItems(orderId);
      setSelectedItems([]);
      setTargetTable("");
    } catch (err) {
      setMessage("❌ " + (err.response?.data?.error || "Something went wrong"));
    } finally {
      setLoading(false);
    }
  };

  if (!show) return null;

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-black/50 z-50">
      <div className="bg-white rounded-2xl p-6 w-96 shadow-lg">
        <h2 className="text-xl font-semibold mb-4">Move Items to Another Table</h2>

        {/* Items */}
        <div className="mb-3 max-h-40 overflow-y-auto border rounded p-2">
          {items.length > 0 ? (
            items.map((item) => (
              <label key={item.id} className="flex items-center gap-2 mb-1">
                <input
                  type="checkbox"
                  value={item.id}
                  checked={selectedItems.includes(item.id)}
                  onChange={() => toggleItem(item.id)}
                />
                <span>
                  {item.menu?.name ?? "Unnamed"} (x{item.quantity}) - ${item.price}
                </span>
              </label>
            ))
          ) : (
            <p className="text-sm text-gray-500">No items in this order</p>
          )}
        </div>

        {/* Target Table */}
        <select
          className="border rounded w-full p-2 mb-3"
          value={targetTable}
          onChange={(e) => setTargetTable(e.target.value)}
        >
          <option value="">-- Select Target Table --</option>
          {tables.map((t) => {
            const order = tableOrderMap[t.id] || {};
            return (
              <option key={t.id} value={t.id}>
                Table {t.name} ({t.status})
              </option>
            );
          })}
        </select>

        {/* Message */}
        {message && <p className="text-sm mb-2 text-center">{message}</p>}

        {/* Actions */}
        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="px-4 py-2 bg-gray-300 rounded-lg">
            Cancel
          </button>
          <button
            onClick={handleMove}
            disabled={loading}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg"
          >
            {loading ? "Moving..." : "Move"}
          </button>
        </div>
      </div>
    </div>
  );
}
