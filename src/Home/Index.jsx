import { useState, useEffect } from "react";
import axios from "axios";
import * as XLSX from 'xlsx';
import { UtensilsCrossed, Plus, X, Printer } from "lucide-react"; // or any icon

export default function POS() {
  const api = axios.create({ baseURL: "http://127.0.0.1:8000/api" });

  const [tables, setTables] = useState([]);
  const [menus, setMenus] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(null);

  const [selectedTable, setSelectedTable] = useState(null);
  const [selectedItems, setSelectedItems] = useState([]);
  const [tableOrderMap, setTableOrderMap] = useState({});
  const [orderStatus, setOrderStatus] = useState("open");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [amountPaid, setAmountPaid] = useState(0);
  const [billId, setBillId] = useState(null);

  // Merge modal states
  const [showMergeModal, setShowMergeModal] = useState(false);
  const [primaryTable, setPrimaryTable] = useState(null);
  const [selectedMergeTables, setSelectedMergeTables] = useState([]);

  // Receipt modal states
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [receiptData, setReceiptData] = useState(null);

  // Report modal states
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportType, setReportType] = useState("daily");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [reportDate, setReportDate] = useState(new Date().toISOString().split('T')[0]);
  const [reportMonth, setReportMonth] = useState(new Date().toISOString().slice(0, 7));
  const [reportData, setReportData] = useState(null);
  const [includeCanceled, setIncludeCanceled] = useState(false);

  // History modal states
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [historyData, setHistoryData] = useState([]);

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    try {
      const [tableRes, menuRes, orderRes, categoryRes] = await Promise.all([
        api.get("/tables"),
        api.get("/menus"),
        api.get("/orders"),
        api.get("/categories"),
      ]);

      setTables(tableRes.data.tables || tableRes.data || []);
      setMenus(menuRes.data.menus || menuRes.data || []);
      setCategories(categoryRes.data.categories || categoryRes.data || []);

      const map = {};
      (orderRes.data || []).forEach((order) => {
        if (["open", "billed"].includes(order.status)) {
          map[order.table_id] = {
            id: order.id,
            status: order.status,
            bill_id: order.bill?.id || null,
          };
        }
      });
      setTableOrderMap(map);
    } catch (err) {
      console.error("Fetch data failed", err);
    }
  }

  async function fetchHistoryData() {
    try {
      // Fetch canceled order items using the allCanceled endpoint
      const res = await api.get("/orders/all-canceled");
      const allItems = res.data.data || [];
      const processedHistory = allItems.map(item => ({
        id: item.id,
        date: new Date(item.canceled_at || item.updated_at || item.created_at).toLocaleDateString(),
        table_name: item.order?.table?.name || `Table ${item.order?.table?.id || item.order_id}`,
        menu_name: item.menu?.name || "Unknown",
        quantity: item.quantity,
        price: parseFloat(item.price),
        subtotal: parseFloat(item.subtotal),
        status: item.status,
        cancel_reason: item.cancel_reason || null,
        created_at: item.created_at,
        updated_at: item.updated_at,
        canceled_at: item.canceled_at,
      }));
      setHistoryData(processedHistory);
    } catch (err) {
      console.error("Fetch history failed", err);
      alert("Failed to fetch history data");
    }
  }

  async function selectTable(table_id) {
    setSelectedTable(table_id);
    setSelectedItems([]);
    setOrderStatus("open");
    setAmountPaid(0);
    setBillId(null);

    const order = tableOrderMap[table_id];
    if (order) {
      try {
        const res = await api.get(`/orders/${order.id}`);
        const orderData = res.data;
        const items = orderData.order_items.map((i) => ({
          menu_id: i.menu.id,
          quantity: i.quantity,
          price: parseFloat(i.price),
          subtotal: parseFloat(i.subtotal),
          order_item_id: i.id,
        }));
        setSelectedItems(items);
        setOrderStatus(orderData.status || "open");
        if (orderData.status === "billed") {
          setBillId(orderData.bill?.id || order.bill_id);
          setAmountPaid(orderData.total_amount || totalAmount);
        }
      } catch (err) {
        console.error("Fetch order items failed", err);
      }
    }
  }

  function openMergeModal(tableId) {
    setPrimaryTable(tableId);
    setSelectedMergeTables([tableId]);
    setShowMergeModal(true);
  }

  function toggleMergeTable(tableId) {
    setSelectedMergeTables((prev) =>
      prev.includes(tableId)
        ? prev.filter((id) => id !== tableId)
        : [...prev, tableId]
    );
  }

  async function confirmMerge() {
    if (selectedMergeTables.length < 2) {
      alert("Select at least one more table to merge");
      return;
    }

    try {
      const payload = { table_ids: selectedMergeTables };
      await api.post("/tables/merge", payload);
      // alert("Tables merged successfully!");
      setShowMergeModal(false);
      setSelectedMergeTables([]);
      setPrimaryTable(null);
      await fetchData();
      if (selectedTable && !tables.some((t) => t.id === selectedTable)) {
        setSelectedTable(null);
        setSelectedItems([]);
      }
    } catch (err) {
      console.error("Merge failed", err);
      alert("Merge failed: " + (err.response?.data?.error || err.message));
    }
  }

  function addMenu(menu) {
    if (["billed", "paid"].includes(orderStatus)) return;
    setSelectedItems((prev) => {
      const existing = prev.find((i) => i.menu_id === menu.id);
      if (existing) {
        return prev.map((i) =>
          i.menu_id === menu.id
            ? {
                ...i,
                quantity: i.quantity + 1,
                subtotal: (i.quantity + 1) * i.price,
              }
            : i
        );
      } else {
        return [
          ...prev,
          {
            menu_id: menu.id,
            quantity: 1,
            price: parseFloat(menu.price),
            subtotal: parseFloat(menu.price),
          },
        ];
      }
    });
  }

  async function removeItem(menu_id) {
    if (["billed", "paid"].includes(orderStatus)) return;
    if (selectedItems.length <= 1) {
      alert("Cannot remove the last item. At least one item must remain.");
      return;
    }
    const item = selectedItems.find((i) => i.menu_id === menu_id);
    if (item?.order_item_id) {
      try {
        await api.delete(`/order-items/${item.order_item_id}`);
      } catch (err) {
        console.error("Delete item failed", err);
        alert("Failed to delete item from order");
        return;
      }
    }
    setSelectedItems((prev) => prev.filter((i) => i.menu_id !== menu_id));
    // Refetch to ensure sync
    if (selectedTable) {
      await selectTable(selectedTable);
    }
  }

  async function cancelItem(menu_id) {
    if (["billed", "paid"].includes(orderStatus)) return;
    const item = selectedItems.find((i) => i.menu_id === menu_id);
    if (!item?.order_item_id) return;

    const reason = prompt("Reason for cancel (optional):");
    if (confirm(`Cancel ${menus.find(m => m.id === menu_id)?.name || 'item'}?`)) {
      try {
        // Backend uses DELETE to cancel, no payload for reason yet
        await api.delete(`/order-items/${item.order_item_id}`);
        // Refresh the order to reflect the change
        if (selectedTable) await selectTable(selectedTable);
        alert("Item canceled successfully");
      } catch (err) {
        console.error("Cancel failed", err);
        alert("Failed to cancel item");
      }
    }
  }

  async function saveOrder() {
    if (!selectedTable) return alert("Select a table first");
    if (!selectedItems.length) return alert("No items selected");

    try {
      const orderId = tableOrderMap[selectedTable]?.id;
      const payload = {
        table_id: selectedTable,
        items: selectedItems.map((i) => ({
          menu_id: i.menu_id,
          quantity: i.quantity,
        })),
      };

      if (orderId) {
        await api.put(`/orders/${orderId}`, payload);
        // alert("Order updated!");
      } else {
        const res = await api.post("/orders", payload);
        setTableOrderMap((prev) => ({
          ...prev,
          [selectedTable]: { id: res.data.order.id, status: "open" },
        }));
        // alert("Order created!");
      }
      await selectTable(selectedTable);
      await fetchData();
    } catch (err) {
      console.error("Save order failed", err);
      alert("Save order failed");
    }
  }

  async function printBill() {
    const orderId = tableOrderMap[selectedTable]?.id;
    if (!orderId) return alert("No order to bill");

    try {
      const res = await api.post(`/orders/${orderId}/print-bill`, {});
      const extractedBillId = res.data.order?.bill?.id || res.data.bill_id || `BILL-${Date.now()}`;

      const receipt = {
        tableName: tables.find((t) => t.id === selectedTable)?.name || "Unknown",
        items: selectedItems.map((item) => {
          const menu = menus.find((m) => m.id === item.menu_id);
          return {
            name: menu?.name || "Unknown Item",
            quantity: item.quantity,
            price: item.price,
            subtotal: item.subtotal,
          };
        }),
        total: totalAmount,
        billId: extractedBillId,
        paymentMethod: null, // not yet paid
        amountPaid: 0,
        change: 0,
      };

      setReceiptData(receipt);
      setOrderStatus("billed");
      setTableOrderMap((prev) => ({
        ...prev,
        [selectedTable]: { ...prev[selectedTable], status: "billed", bill_id: extractedBillId },
      }));
      setBillId(extractedBillId);
      setAmountPaid(totalAmount);
      setShowReceiptModal(true);

      await fetchData();
    } catch (err) {
      console.error("Print bill failed:", err.response?.data || err.message);
      // Fallback: show receipt with local data even if API fails
      const fallbackBillId = `BILL-${Date.now()}`;
      const receipt = {
        tableName: tables.find((t) => t.id === selectedTable)?.name || "Unknown",
        items: selectedItems.map((item) => {
          const menu = menus.find((m) => m.id === item.menu_id);
          return {
            name: menu?.name || "Unknown Item",
            quantity: item.quantity,
            price: item.price,
            subtotal: item.subtotal,
          };
        }),
        total: totalAmount,
        billId: fallbackBillId,
        paymentMethod: null,
        amountPaid: 0,
        change: 0,
      };
      setReceiptData(receipt);
      setOrderStatus("billed");
      setTableOrderMap((prev) => ({
        ...prev,
        [selectedTable]: {
          ...prev[selectedTable],
          status: "billed",
          bill_id: fallbackBillId,
        },
      }));
      setBillId(fallbackBillId);
      setAmountPaid(totalAmount);
      setShowReceiptModal(true);
      // alert("Bill generated locally (API failed)");
    }
  }

  // Simple print functionality - opens browser print dialog
  function printReceipt() {
    if (!receiptData) return;

    const printWindow = window.open("", "", "height=600,width=400");
    if (!printWindow) {
      alert("Please allow popups for this site to print the receipt.");
      return;
    }

    printWindow.document.write("<html><head><title>Receipt</title>");
    printWindow.document.write(`
      <style>
        body {
          font-family: monospace;
          font-size: 13px;
          line-height: 1.5;
          margin: 0;
          padding: 15px;
          background: #fff;
        }
        .receipt {
          width: 280px; /* thermal receipt width */
          margin: auto;
          border: 2px solid #f2f2f2;
          border-radius: 8px;
          padding: 15px;
        }
        .logo {
          text-align: center;
          margin-bottom: 8px;
        }
        .logo img {
          max-height: 50px;
          object-fit: contain;
        }
        .center {
          text-align: center;
        }
        .row {
          display: flex;
          justify-content: space-between;
          margin: 4px 0;
        }
        .divider {
          border-top: 1px dashed #000;
          margin: 8px 0;
        }
        .total {
          font-weight: bold;
          font-size: 14px;
        }
        .footer {
          margin-top: 15px;
          text-align: center;
          font-weight: bold;
          font-size: 14px;
        }
      </style>
    `);
    printWindow.document.write("</head><body>");
    printWindow.document.write(`
      <div class="receipt">
        <div class="logo">
          <img src="./vite.svg" alt="Logo" />
        </div>
        <div class="center">
          <h3>SengNoeun Restaurant</h3>
          <p>Bill ID: ${receiptData.billId}</p>
          <p>Date: ${new Date().toLocaleString()}</p>
          <p>Table: ${receiptData.tableName}</p>
        </div>

        <div class="divider"></div>

        ${receiptData.items
          .map(
            (item) => `
            <div class="row">
              <span>${item.name} x ${item.quantity}</span>
              <span>$${item.subtotal.toFixed(2)}</span>
            </div>
          `
          )
          .join("")}

        <div class="divider"></div>

        <div class="row total">
          <span>Total</span>
          <span>$${receiptData.total.toFixed(2)}</span>
        </div>

        ${receiptData.paymentMethod ? `
          <div class="divider"></div>
          <div class="row">
            <span>Paid via: ${receiptData.paymentMethod}</span>
            <span></span>
          </div>
          <div class="row">
            <span>Amount Paid:</span>
            <span>$${receiptData.amountPaid.toFixed(2)}</span>
          </div>
          ${receiptData.paymentMethod === "cash" ? `
            <div class="row">
              <span>Change:</span>
              <span>$${receiptData.change.toFixed(2)}</span>
            </div>
          ` : ''}
        ` : ''}

        <div class="divider"></div>

        <div class="footer">
          Thank you for dining with us!
        </div>
      </div>
    `);
    printWindow.document.write("</body></html>");
    printWindow.document.close();

    // Add a small delay to ensure content is loaded before printing
    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 500);
  }

  async function payBill() {
    const idToUse = billId || tableOrderMap[selectedTable]?.bill_id;
    if (!idToUse) return alert("No bill to pay");
    if (orderStatus !== "billed") return alert("Bill must be printed before payment");
    if (amountPaid < totalAmount) return alert("Insufficient payment amount");

    try {
      const payload = { amount_paid: amountPaid, payment_method: paymentMethod };
      await api.post(`/bills/${idToUse}/pay`, payload);

      setOrderStatus("paid");
      setTableOrderMap((prev) => ({
        ...prev,
        [selectedTable]: { ...prev[selectedTable], status: "paid" },
      }));

      // ✅ update receipt with payment info
      const updatedReceipt = {
        ...receiptData,
        paymentMethod,
        amountPaid,
        change: paymentMethod === "cash" ? Math.max(0, amountPaid - totalAmount) : 0,
      };
      setReceiptData(updatedReceipt);

      // Auto-print the receipt after successful payment
      printReceipt();

      setShowReceiptModal(true);

      // Reset POS state (but keep receipt open)
      setSelectedTable(null);
      setSelectedItems([]);
      setAmountPaid(0);
      setPaymentMethod("cash");
      setBillId(null);
      await fetchData();
    } catch (err) {
      console.error("Payment failed:", err.response?.data || err.message);
      alert("Failed to process payment: " + (err.response?.data?.error || err.message));
    }
  }

  async function generateReport() {
    let url = "/reports/";
    if (reportType === "daily") {
      if (!reportDate) {
        alert("Please select a date for daily report");
        return;
      }
      url += `daily?date=${reportDate}`;
    } else if (reportType === "monthly") {
      if (!reportMonth) {
        alert("Please select a month for monthly report");
        return;
      }
      url += `monthly?month=${reportMonth}`;
    } else if (reportType === "range") {
      if (!startDate || !endDate) {
        alert("Please select start and end dates for range report");
        return;
      }
      url += `range?start_date=${startDate}&end_date=${endDate}`;
    }

    if (includeCanceled) {
      url += `&include_canceled=true`;
    }

    try {
      const res = await api.get(url);
      const rawData = res.data;
      const transformedData = {
        total_sales: rawData.total_sales || 0,
        orders: (rawData.payments || []).map((p) => ({
          id: p.bill?.order?.id || 'N/A',
          date: p.received_at ? new Date(p.received_at).toLocaleDateString() : 'N/A',
          table_name: p.bill?.order?.table_id ? `Table ${p.bill.order.table_id}` : 'N/A',
          total_amount: p.amount_paid || 0,
        })),
      };
      setReportData(transformedData);
    } catch (err) {
      console.error("Generate report failed", err);
      alert("Failed to generate report");
    }
  }

 function exportToExcel() {
  if (!reportData) return;

  // --- 1. Summary Sheet ---
  const summaryData = [
    ['Metric', 'Value'],
    ['Total Sales', parseFloat(reportData.total_sales).toFixed(2)]
  ];
  const summaryWs = XLSX.utils.aoa_to_sheet(summaryData);
  summaryWs['!cols'] = [{ wch: 20 }, { wch: 15 }];

  // --- 2. Orders Sheet ---
  const ordersData = [
    ['Order ID', 'Date', 'Table', 'Total'],
    ...reportData.orders.map(order => [
      order.id,
      order.date,
      order.table_name,
      parseFloat(order.total_amount).toFixed(2)
    ])
  ];
  const ordersWs = XLSX.utils.aoa_to_sheet(ordersData);
  ordersWs['!cols'] = [
    { wch: 10 },
    { wch: 20 },
    { wch: 15 },
    { wch: 12 }
  ];

  // --- 3. Create Workbook ---
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, summaryWs, "Summary");
  XLSX.utils.book_append_sheet(wb, ordersWs, "Orders");

  // --- 4. File Name ---
  let fileName = `report_${reportType}.xls`;
  if (reportType === "daily") fileName = `daily_report_${reportDate}.xls`;
  else if (reportType === "monthly") fileName = `monthly_report_${reportMonth}.xls`;
  else if (reportType === "range") fileName = `range_report_${startDate}_to_${endDate}.xls`;

  // --- 5. Export as XLS ---
  XLSX.writeFile(wb, fileName, { bookType: "biff8" });
}

  // Delete canceled order item (permanent delete - note: backend may need update for this)
  async function deleteCanceledItem(itemId) {
    if (!confirm("Are you sure you want to permanently delete this canceled item?")) {
      return;
    }
    try {
      await api.delete(`/order-items/${itemId}`);
      setHistoryData(prev => prev.filter(item => item.id !== itemId));
      alert("Item deleted successfully");
    } catch (err) {
      console.error("Delete item failed", err);
      alert("Failed to delete item: " + (err.response?.data?.error || err.message));
    }
  }

  // Bulk delete canceled items (note: backend may need update for bulk)
  async function bulkDeleteCanceledItems() {
    if (!confirm(`Delete all ${historyData.length} canceled items?`)) return;
    try {
      await Promise.all(historyData.map(item => api.delete(`/order-items/${item.id}`)));
      setHistoryData([]);
      alert("All canceled items deleted");
    } catch (err) {
      console.error("Bulk delete failed", err);
      alert("Failed to delete all items");
    }
  }

  // Derived values
  const totalAmount = selectedItems.reduce((sum, i) => sum + i.subtotal, 0);
  const change = paymentMethod === "cash" ? Math.max(0, amountPaid - totalAmount) : 0;

  // ✅ Filter menus by category
  const filteredMenus = selectedCategory
    ? menus.filter((m) => m.category_id === selectedCategory)
    : menus;

  return (
    <>
      <div className="flex w-screen gap-4 p-4 overflow-hidden h-screen">
        <div className="w-[75%]">
          <h2 className="font-bold mb-2">Tables</h2>

          <div className="flex gap-4 flex-wrap mb-4">
            {tables.map((t) => {
              const order = tableOrderMap[t.id];
              const isSelected = selectedTable === t.id;
              let buttonColor = "bg-gray-200";
              if (isSelected) buttonColor = "bg-green-200 text-black";
              else if (order?.status === "open")
                buttonColor = "bg-red-500 text-white";
              else if (order?.status === "billed")
                buttonColor = "bg-yellow-500 text-white";
              else if (order?.status === "paid")
                buttonColor = "bg-green-500 text-white";

              return (
                <div key={t.id} className="relative group">
                  <button
                    onClick={() => selectTable(t.id)}
                    className={`px-16 border border-emerald-300 py-9 ${buttonColor} relative`}
                  >
                    {t.name}
                  </button>

                  {/* Merge button, visible on hover, only if table has order */}
                  {order && (
                    <button
                      onClick={() => openMergeModal(t.id)}
                      className="absolute top-2 left-2 opacity-0 group-hover:opacity-100 transition-opacity bg-blue-500 text-white p-1 rounded text-sm"
                    >
                      <Plus size={16} />
                    </button>
                  )}

                  {/* Show icon only if table has order, visible on hover */}
                  {order && (
                    <UtensilsCrossed
                      className="absolute top-2 right-2 text-black text-2xl transition-opacity"
                      size={20}
                    />
                  )}
                </div>
              );
            })}
          </div>

          <h2 className="font-bold mb-2">Categories</h2>
          <div className="flex gap-4 flex-wrap mb-4">
            <button
              onClick={() => setSelectedCategory(null)}
              className={`px-16 py-9 hover:bg-blue-200 text-black ${
                selectedCategory === null
                  ? "bg-blue-500 text-white"
                  : "bg-gray-200"
              }`}
            >
              All
            </button>
            {categories.map((c) => (
              <button
                key={c.id}
                onClick={() => setSelectedCategory(c.id)}
                className={`px-16 py-9 hover:bg-blue-200 text-black ${
                  selectedCategory === c.id
                    ? "bg-blue-500 text-white"
                    : "bg-gray-200"
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>

          <h2 className="font-bold mb-2">Menus</h2>
          <div className="flex flex-wrap gap-2">
            {filteredMenus.map((m) => (
              <button
                key={m.id}
                onClick={() => addMenu(m)}
                className={`p-9 border-emerald-600 hover:bg-green-100 border ${
                  ["billed", "paid"].includes(orderStatus)
                    ? "opacity-50 cursor-not-allowed"
                    : ""
                }`}
                disabled={["billed", "paid"].includes(orderStatus)}
              >
                {m.name} (${m.price})
              </button>
            ))}
          </div>
        </div>
        <div className="w-[25%] flex flex-col border-l-4 p-4 border-green-400/20 h-[100vh]">
          <div className="flex-grow overflow-y-auto">
            <h2 className="font-bold mb-4">Selected Items</h2>
            {selectedItems.length === 0 ? (
              <p>No items selected</p>
            ) : (
              <ul>
                {selectedItems.map((item) => {
                  const menu = menus.find((m) => m.id === item.menu_id);
                  const isOnlyItem = selectedItems.length === 1;
                  return (
                    <li
                      key={item.menu_id}
                      className="flex justify-between p-2 border mb-1 rounded"
                    >
                      <span>
                        {menu?.name || "Menu"} x {item.quantity} = $
                        {item.subtotal.toFixed(2)}
                      </span>
                      <div className="flex gap-1">
                        <button
                          onClick={() => removeItem(item.menu_id)}
                          disabled={
                            ["billed", "paid"].includes(orderStatus) ||
                            isOnlyItem
                          }
                        >
                          <X size={16} />
                        </button>
                        <button
                          onClick={() => cancelItem(item.menu_id)}
                          disabled={["billed", "paid"].includes(orderStatus) || !item.order_item_id}
                          className="text-red-500"
                        >
                          Cancel
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
          <div className="mb-6 w-[100%] border-t pt-4">
            <p className="font-bold mt-2">Total: ${totalAmount.toFixed(2)}</p>
            <p className="font-semibold">Status: {orderStatus}</p>

            {orderStatus === "billed" && (
              <div className="mb-4">
                <label>Payment Method:</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="border p-1 ml-2"
                >
                  <option value="cash">Cash</option>
                  <option value="card">Card</option>
                  <option value="other">Other</option>
                </select>
                <label className="ml-4">Amount Paid:</label>
                <input
                  type="number"
                  value={amountPaid}
                  onChange={(e) =>
                    setAmountPaid(parseFloat(e.target.value) || 0)
                  }
                  className="border p-1 ml-2"
                  min={totalAmount}
                  step="0.01"
                />
                {paymentMethod === "cash" && (
                  <p className="mt-1">Change: ${change.toFixed(2)}</p>
                )}
              </div>
            )}

            <div className="mt-2 flex gap-2 flex-wrap">
              <button
                onClick={() => setSelectedItems([])}
                className="px-6 py-2 bg-gray-300 rounded"
                disabled={
                  ["billed", "paid"].includes(orderStatus) ||
                  selectedItems.length <= 1
                }
              >
                Clear
              </button>
              <button
                onClick={saveOrder}
                className="px-6 py-2 bg-blue-500 text-white rounded"
                disabled={
                  !selectedTable ||
                  !selectedItems.length ||
                  ["billed", "paid"].includes(orderStatus)
                }
              >
                Save
              </button>
              <button
                onClick={printBill}
                className="px-6 py-2 bg-yellow-500 text-white rounded"
                disabled={
                  !selectedTable ||
                  !selectedItems.length ||
                  ["billed", "paid"].includes(orderStatus)
                }
              >
                Print
              </button>
              <button
                onClick={payBill}
                className="px-6 py-2 bg-green-500 text-white rounded"
                disabled={
                  !selectedTable ||
                  !selectedItems.length ||
                  orderStatus !== "billed" ||
                  amountPaid < totalAmount ||
                  !paymentMethod
                }
              >
                Pay Bill
              </button>
              <button
                onClick={() => setShowReportModal(true)}
                className="px-6 py-2 bg-purple-500 text-white rounded"
              >
                Reports
              </button>
              <button
                onClick={async () => {
                  await fetchHistoryData();
                  setShowHistoryModal(true);
                }}
                className="px-6 py-2 bg-indigo-500 text-white rounded"
              >
                History
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Merge Modal */}
      {showMergeModal && (
        <div className="fixed inset-0 bg-black/30 bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg max-w-md w-full mx-4">
            <h3 className="font-bold mb-4">Merge Tables</h3>
            <p className="mb-4">
              Select tables to merge with{" "}
              {tables.find((t) => t.id === primaryTable)?.name || primaryTable}:
            </p>
            <div className="max-h-48 overflow-y-auto mb-4">
              {tables
                .filter((t) => t.id !== primaryTable && tableOrderMap[t.id])
                .map((t) => (
                  <label key={t.id} className="flex items-center p-2 border-b">
                    <input
                      type="checkbox"
                      checked={selectedMergeTables.includes(t.id)}
                      onChange={() => toggleMergeTable(t.id)}
                      className="mr-2"
                    />
                    {t.name}
                  </label>
                ))}
            </div>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setShowMergeModal(false)}
                className="px-4 py-2 bg-gray-300 rounded"
              >
                Cancel
              </button>
              <button
                onClick={confirmMerge}
                className="px-4 py-2 bg-blue-500 text-white rounded"
              >
                Merge
              </button>
            </div>
          </div>
        </div>
      )}

      {/* History Modal */}
      {showHistoryModal && (
        <div className="fixed inset-0 bg-black/30 bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg max-w-4xl w-full mx-4 max-h-[80vh] overflow-y-auto">
            <h3 className="font-bold mb-4">Canceled Items History</h3>
            <div className="mb-4">
              <p className="text-sm text-gray-600">Showing canceled order items with delete option.</p>
            </div>
            {historyData.length === 0 ? (
              <p>No canceled items found.</p>
            ) : (
              <div className="space-y-4">
                {historyData.map((item) => (
                  <div key={item.id} className="border p-4 rounded-lg bg-gray-50">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <p className="font-semibold">Item ID: {item.id}</p>
                        <p className="text-sm">Date: {item.date}</p>
                        <p className="text-sm">Table: {item.table_name}</p>
                        <p className="text-sm">Menu: {item.menu_name}</p>
                        <p className="text-sm">Quantity: {item.quantity}</p>
                        <p className="text-sm">Price: ${item.price.toFixed(2)}</p>
                        <p className="text-sm">Subtotal: ${item.subtotal.toFixed(2)}</p>
                      </div>
                      <div className="text-right">
                        <span className={`px-2 py-1 rounded text-xs font-bold ${
                          item.status === "canceled" ? "bg-red-200 text-red-800" : ""
                        }`}>
                          {item.status.toUpperCase()}
                        </span>
                        {item.cancel_reason && (
                          <p className="text-xs text-gray-600 mt-1">Reason: {item.cancel_reason}</p>
                        )}
                      </div>
                    </div>
                    <button
                      onClick={() => deleteCanceledItem(item.id)}
                      className="px-3 py-1 bg-red-500 text-white text-sm rounded hover:bg-red-600"
                    >
                      Delete
                    </button>
                  </div>
                ))}
              </div>
            )}
            <div className="flex justify-end gap-2 mt-4">
              <button
                onClick={bulkDeleteCanceledItems}
                disabled={historyData.length === 0}
                className="px-4 py-2 bg-red-500 text-white rounded mr-2"
              >
                Delete All
              </button>
              <button
                onClick={() => {
                  setShowHistoryModal(false);
                  setHistoryData([]);
                }}
                className="px-4 py-2 bg-gray-300 rounded"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Report Modal */}
      {showReportModal && (
        <div className="fixed inset-0 bg-black/30 bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg max-w-2xl w-full mx-4 max-h-[80vh] overflow-y-auto">
            <h3 className="font-bold mb-4">Generate Report</h3>
            <div className="mb-4">
              <label className="block mb-2">Report Type:</label>
              <select
                value={reportType}
                onChange={(e) => setReportType(e.target.value)}
                className="border p-2 w-full"
              >
                <option value="daily">Daily Report</option>
                <option value="monthly">Monthly Report</option>
                <option value="range">Custom Range Report</option>
              </select>
            </div>
            <div className="mb-4">
              <label className="flex items-center mt-2">
                <input
                  type="checkbox"
                  checked={includeCanceled}
                  onChange={(e) => setIncludeCanceled(e.target.checked)}
                  className="mr-2"
                />
                Include Canceled Items
              </label>
            </div>
            {reportType === "daily" && (
              <div className="mb-4">
                <label className="block mb-1">Date:</label>
                <input
                  type="date"
                  value={reportDate}
                  onChange={(e) => setReportDate(e.target.value)}
                  className="border p-2 w-full"
                />
              </div>
            )}
            {reportType === "monthly" && (
              <div className="mb-4">
                <label className="block mb-1">Month:</label>
                <input
                  type="month"
                  value={reportMonth}
                  onChange={(e) => setReportMonth(e.target.value)}
                  className="border p-2 w-full"
                />
              </div>
            )}
            {reportType === "range" && (
              <div className="mb-4 grid grid-cols-2 gap-4">
                <div>
                  <label className="block mb-1">Start Date:</label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="border p-2 w-full"
                  />
                </div>
                <div>
                  <label className="block mb-1">End Date:</label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="border p-2 w-full"
                  />
                </div>
              </div>
            )}
            <div className="flex gap-2 mb-4">
              <button
                onClick={generateReport}
                className="px-4 py-2 bg-blue-500 text-white rounded"
              >
                Generate
              </button>
              <button
                onClick={() => {
                  setShowReportModal(false);
                  setReportData(null);
                  setStartDate("");
                  setEndDate("");
                  setReportDate(new Date().toISOString().split('T')[0]);
                  setReportMonth(new Date().toISOString().slice(0, 7));
                  setIncludeCanceled(false);
                }}
                className="px-4 py-2 bg-gray-300 rounded"
              >
                Close
              </button>
            </div>
            {reportData && (
              <div className="mt-4">
                <h4 className="font-bold mb-2">Report Summary</h4>
                <p className="mb-4 font-semibold">Total Sales: ${reportData.total_sales.toFixed(2)}</p>
                {reportData.orders && reportData.orders.length > 0 && (
                  <table className="w-full border-collapse border border-gray-300">
                    <thead>
                      <tr className="bg-gray-100">
                        <th className="border border-gray-300 p-2">Order ID</th>
                        <th className="border border-gray-300 p-2">Date</th>
                        <th className="border border-gray-300 p-2">Table</th>
                        <th className="border border-gray-300 p-2">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {reportData.orders.map((order) => (
                        <tr key={order.id}>
                          <td className="border border-gray-300 p-2">{order.id}</td>
                          <td className="border border-gray-300 p-2">{order.date}</td>
                          <td className="border border-gray-300 p-2">{order.table_name}</td>
                          <td className="border border-gray-300 p-2">${parseFloat(order.total_amount).toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
                {!reportData.orders || reportData.orders.length === 0 ? (
                  <p>No orders found for the selected period.</p>
                ) : null}
                <button
                  onClick={exportToExcel}
                  className="mt-4 px-4 py-2 bg-green-500 text-white rounded"
                  disabled={!reportData.orders || reportData.orders.length === 0}
                >
                  Export to Excel
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Receipt Modal */}
      {showReceiptModal && receiptData && (
        <div className="fixed inset-0 bg-black/30 bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg max-w-md w-full mx-4 max-h-[80vh] overflow-y-auto">
            <div
              id="receipt-content"
              className="w-80 mx-auto bg-white shadow-md rounded-lg p-4 font-mono text-sm"
            >
              {/* Header */}
              <div className="text-center border-b border-dashed pb-2 mb-2">
                <h3 className="font-bold text-lg tracking-wide">
                  SengNoeun Restaurant
                </h3>
                <p className="text-xs">Bill ID: {receiptData.billId}</p>
                <p className="text-xs">Date: {new Date().toLocaleString()}</p>
                <p className="text-xs">Table: {receiptData.tableName}</p>
              </div>

              {/* Items */}
              <ul>
                {receiptData.items.map((item, index) => (
                  <li
                    key={index}
                    className="flex justify-between py-1 border-b border-dotted text-sm"
                  >
                    <span>
                      {item.name} x {item.quantity}
                    </span>
                    <span>${item.subtotal.toFixed(2)}</span>
                  </li>
                ))}
              </ul>

              {/* Total */}
              <div className="border-t border-dashed mt-3 pt-2">
                <p className="flex justify-between font-bold text-base">
                  <span>Total</span>
                  <span>${receiptData.total.toFixed(2)}</span>
                </p>
              </div>

              {/* Payment Info */}
              {receiptData.paymentMethod && (
                <div className="mt-2 text-sm">
                  <p className="flex justify-between">
                    <span>Paid via:</span>
                    <span>{receiptData.paymentMethod}</span>
                  </p>
                  <p className="flex justify-between">
                    <span>Amount Paid:</span>
                    <span>${receiptData.amountPaid?.toFixed(2)}</span>
                  </p>
                  {receiptData.paymentMethod === "cash" && (
                    <p className="flex justify-between">
                      <span>Change:</span>
                      <span>${receiptData.change?.toFixed(2)}</span>
                    </p>
                  )}
                </div>
              )}

              {/* Footer */}
              <div className="text-center mt-4 text-xs italic">
                <p>Thank you for dining with us!</p>
              </div>
            </div>

            <div className="flex justify-end gap-2 mt-4">
              <button
                onClick={printReceipt}
                className="px-4 py-2 bg-blue-500 text-white rounded flex items-center gap-2"
              >
                <Printer size={16} />
                Print
              </button>
              <button
                onClick={() => setShowReceiptModal(false)}
                className="px-4 py-2 bg-gray-300 rounded"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}