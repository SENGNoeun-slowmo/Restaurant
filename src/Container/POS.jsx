// container/POS.jsx
import { useState, useEffect } from "react";
import axios from "axios";
import * as XLSX from 'xlsx';

import LeftPanel from '../components/LeftPanel';
import OrderSidebar from '../components/OrderSidebar';
import MergeModal from '../components/MergeModal';
import ReportModal from '../components/ReportModal';
import ReceiptModal from '../components/ReceiptModal';
import DailyReportItem from '../components/DailyReportItem';
import MoveItemsModal from "../components/MoveItemsModel";

export default function POS() {
  const api = axios.create({ baseURL: "http://127.0.0.1:8000/api" });

  const [tables, setTables] = useState([]);
  const [menus, setMenus] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(null);

  const [selectedTable, setSelectedTable] = useState(null);
  const [selectedItems, setSelectedItems] = useState([]);
  const [tableOrderMap, setTableOrderMap] = useState({});
  const [orderStatus, setOrderStatus] = useState("cancelled"|| "open");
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
  const [showReportModalItems, setShowReportModalItems] = useState(false);
  const [showReportMoveItems, setShowReportMoveItems] = useState(false);
  const [reportType, setReportType] = useState("daily");
  const [reportItemType, setReportItemType] = useState("daily");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [reportDate, setReportDate] = useState(new Date().toISOString().split('T')[0]);
  const [reportMonth, setReportMonth] = useState(new Date().toISOString().slice(0, 7));
  const [reportData, setReportData] = useState(null);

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
        if (["open", "billed","cancelled"].includes(order.status)) {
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

  async function selectTable(table_id) {
    setSelectedTable(table_id);
    setSelectedItems([]);
    setOrderStatus("open"||"cancelled");
    setAmountPaid(0);
    setBillId(null);

    const order = tableOrderMap[table_id];
    if (order) {
      try {
        const res = await api.get(`/orders/${order.id}`);
        const orderData = res.data;
      const items = (orderData.order_items || orderData.orderItems || []).map((i) => ({
  menu_id: i.menu.id,
  quantity: i.quantity,
  price: parseFloat(i.price),
  subtotal: parseFloat(i.price * i.quantity),
  order_item_id: i.id,
}));

        setSelectedItems(items);
        setOrderStatus(orderData.status || "open");
        if (orderData.status === "billed"|| orderData.status ==="cancelled") {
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
    if (["billed", "paid","cancelled"].includes(orderStatus)) return;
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
async function removeItemall(menu_id) {
  // 1. Early return if order is in final state
  if (["billed", "paid", "cancelled"].includes(orderStatus)) {
    alert("Cannot modify items in a billed, paid, or cancelled order.");
    return;
  }

  // 2. Prevent removing the last item
  if (selectedItems.length <= 1) {
    alert("Cannot remove the last item. At least one item must remain in the order.");
    return;
  }

  // 3. Find the item to remove
  const itemToRemove = selectedItems.find((i) => i.menu_id === menu_id);
  if (!itemToRemove) {
    console.warn(`Item with menu_id ${menu_id} not found in selectedItems`);
    return;
  }

  // 4. If the item already exists on the server (has order_item_id), try to cancel it
  if (itemToRemove.order_item_id) {
    try {
      // FIXED: correct endpoint – remove the extra "cancel" string
      await api.delete(`/order-items/${itemToRemove.order_item_id}`);

      // Optional: you can also do PATCH if you prefer
      // await api.patch(`/order-items/${itemToRemove.order_item_id}/cancel`);
    } catch (err) {
      console.error("Failed to cancel order item on server:", err);

      // Better UX: show specific message based on response if possible
      const errorMsg = err.response?.data?.error || "Failed to remove item from order";
      alert(errorMsg);
      return; // ← important: stop here so UI doesn't go out of sync
    }
  }

  // 5. Optimistically remove from local state (UI updates instantly)
  setSelectedItems((prev) => prev.filter((i) => i.menu_id !== menu_id));

  // 6. Refresh table/order data from server to stay in sync
  if (selectedTable) {
    try {
      await selectTable(selectedTable); // this should re-fetch the full order
    } catch (refreshErr) {
      console.error("Failed to refresh table after item removal:", refreshErr);
      // Optional: show a soft warning, but don't revert UI
      // alert("Item removed locally, but table refresh failed. Please refresh manually.");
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
      } else {
        const res = await api.post("/orders", payload);
        const newStatus = res.data.order.status || "open";  
        setTableOrderMap((prev) => ({
          ...prev,
          [selectedTable]: { id: res.data.order.id, status:newStatus, },
        }));
      }
      await selectTable(selectedTable);
      await fetchData();
    } catch (err) {
      console.error("Save order failed", err);
      alert("Save order failed");
    }
  }

// container/POS.jsx (relevant updates to payBill and printBill for safety)

async function printBill() {
  const orderId = tableOrderMap[selectedTable]?.id;
  if (!orderId) return alert("No order to bill");

  try {
    const res = await api.post(`/orders/${orderId}/print-bill`, {});
    const extractedBillId = res.data.order?.bill?.id || res.data.bill_id || `BILL-${Date.now()}`;

    const receiptItems = selectedItems.map((item) => {
      const menu = menus.find((m) => m.id === item.menu_id);
      return {
        name: menu?.name || "Unknown Item",
        quantity: item.quantity,
        price: item.price,
        subtotal: item.subtotal,
      };
    });

    const receipt = {
      tableName: tables.find((t) => t.id === selectedTable)?.name || "Unknown",
      items: receiptItems,  // Explicit array
      total: totalAmount,
      billId: extractedBillId,
      paymentMethod: null,
      amountPaid: 0,
      change: 0,
    };
  //  const newStatus = res.data.order?.status || "billed";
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
    // Fallback
    const fallbackBillId = `BILL-${Date.now()}`;
    const receiptItems = selectedItems.map((item) => {
      const menu = menus.find((m) => m.id === item.menu_id);
      return {
        name: menu?.name || "Unknown Item",
        quantity: item.quantity,
        price: item.price,
        subtotal: item.subtotal,
      };
    });
    const receipt = {
      tableName: tables.find((t) => t.id === selectedTable)?.name || "Unknown",
      items: receiptItems,  // Explicit array
      total: totalAmount,
      billId: fallbackBillId,
      paymentMethod: null,
      amountPaid: 0,
      change: 0,
    };
    const res= await api.get(`/orders/${orderId}`);
    // const newStatus = res.data.status || "billed";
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
  }
}
async function cancelBill() {
  const orderId = tableOrderMap[selectedTable]?.id;
  if (!orderId) return alert("No order found to cancel bill");

  try {
    const res = await api.post(`/orders/${orderId}/cancel-bill`, {}); // call backend
    const newStatus = res.data?.order?.status || "open"; // get new status from API

    setOrderStatus("open"); // ✅ sets 'open' or 'cancelled'
    setBillId(null);
    setAmountPaid(0);
    setReceiptData(null);

    setTableOrderMap((prev) => ({
      ...prev,
      [selectedTable]: {
        ...prev[selectedTable],
        status: newStatus, // ✅ sets 'open' or 'cancelled'
        bill_id: null,
      },
    }));

    await selectTable(selectedTable);
    await fetchData();

    alert(
      newStatus === "cancelled"
        ? "Bill cancelled successfully"
        : "Bill reopened successfully"
    );
  } catch (err) {
    console.error("Cancel bill failed:", err.response?.data || err.message);
    alert("Failed to cancel bill: " + (err.response?.data?.error || err.message));
  }
}


async function payBill() {
  const idToUse = billId || tableOrderMap[selectedTable]?.bill_id;
  if (!idToUse) return alert("No bill to pay");
  if (orderStatus !== "billed" ) return alert("Bill must be printed before payment");
  if (amountPaid < totalAmount) return alert("Insufficient payment amount");

  // Guard: Ensure receiptData exists before updating
  if (!receiptData) {
    alert("Receipt data not available. Please print bill first.");
    return;
  }

  try {
    const payload = { amount_paid: amountPaid, payment_method: paymentMethod };
    const res=await api.post(`/bills/${idToUse}/pay`, payload);
    setOrderStatus("paid");
    setTableOrderMap((prev) => ({
      ...prev,
      [selectedTable]: { ...prev[selectedTable], status: "paid" },
    }));

    // Safe update: Preserve existing structure
    const updatedReceipt = {
      ...receiptData,
      paymentMethod,
      amountPaid,
      change: paymentMethod === "cash" ? Math.max(0, amountPaid - totalAmount) : 0,
    };
    setReceiptData(updatedReceipt);

    printReceipt();

    setShowReceiptModal(true);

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
// function printReceipt() {
//   if (!receiptData) return;

//   const printWindow = window.open("", "", "height=600,width=800");
//   if (!printWindow) {
//     alert("Please allow popups for this site to print the receipt.");
//     return;
//   }

//   // Safe numeric conversions
//   const safeAmountPaid = Number(receiptData.amountPaid || 0);
//   const safeChange = Number(receiptData.change || 0);
//   const safeTotal = Number(receiptData.total || 0);

//   printWindow.document.write("<html><head><title>Receipt</title>");
//   printWindow.document.write(`
//     <style>
//       @media print {
//         body { margin: 0; }
//         .receipt { max-width: 100%; width: auto; }
//       }
//       body {
//         font-family: monospace;
//         font-size: 14px;
//         line-height: 1.6;
//         margin: 0;
//         padding: 20px;
//         background: #fff;
//       }
//       .receipt {
//         max-width: 600px;
//         margin: auto;
//         border: 2px solid #f2f2f2;
//         border-radius: 8px;
//         padding: 20px;
//         page-break-inside: avoid;
//       }
//       .logo {
//         text-align: center;
//         margin-bottom: 10px;
//       }
//       .logo img {
//         max-height: 60px;
//         object-fit: contain;
//       }
//       .center {
//         text-align: center;
//       }
//       .row {
//         display: flex;
//         justify-content: space-between;
//         margin: 5px 0;
//       }
//       .divider {
//         border-top: 1px dashed #000;
//         margin: 10px 0;
//       }
//       .total {
//         font-weight: bold;
//         font-size: 16px;
//       }
//       .footer {
//         margin-top: 20px;
//         text-align: center;
//         font-weight: bold;
//         font-size: 16px;
//         page-break-inside: avoid;
//       }
//       .items-section {
//         page-break-inside: avoid;
//       }
//       .page-break {
//         page-break-before: always;
//       }
//     </style>
//   `);
//   printWindow.document.write("</head><body>");
//   printWindow.document.write(`
//     <div class="receipt">
//       <div class="logo">
//         <img src="./vite.svg" alt="Logo" />
//       </div>
//       <div class="center">
//         <h3>SengNoeun Restaurant</h3>
//         <p>Bill ID: ${receiptData.billId || 'N/A'}</p>
//         <p>Date: ${new Date().toLocaleString()}</p>
//         <p>Table: ${receiptData.tableName || 'Unknown'}</p>
//       </div>

//       <div class="divider"></div>

//       <div class="items-section">
//         ${receiptData.items
//           .map(
//             (item) => `
//             <div class="row">
//               <span>${item.name || 'Unknown Item'} x ${item.quantity || 0}</span>
//               <span>$${Number(item.subtotal || 0).toFixed(2)}</span>
//             </div>
//           `
//           )
//           .join("")}
//       </div>

//       <div class="divider"></div>

//       <div class="row total">
//         <span>Total</span>
//         <span>$${safeTotal.toFixed(2)}</span>
//       </div>

//       ${receiptData.paymentMethod ? `
//         <div class="divider"></div>
//         <div class="row">
//           <span>Paid via: ${receiptData.paymentMethod}</span>
//           <span></span>
//         </div>
//         <div class="row">
//           <span>Amount Paid:</span>
//           <span>$${safeAmountPaid.toFixed(2)}</span>
//         </div>
//         ${receiptData.paymentMethod === "cash" ? `
//           <div class="row">
//             <span>Change:</span>
//             <span>$${safeChange.toFixed(2)}</span>
//           </div>
//         ` : ''}
//       ` : ''}

//       <div class="divider"></div>

//       <div class="footer">
//         Thank you for dining with us!
//       </div>
//     </div>
//   `);
//   printWindow.document.write("</body></html>");
//   printWindow.document.close();

//   setTimeout(() => {
//     printWindow.print();
//   }, 500);
// }
function printReceipt(){
    return;
}

  async function payBill() {
    const idToUse = billId || tableOrderMap[selectedTable]?.bill_id;
    if (!idToUse) return alert("No bill to pay");
    if (orderStatus !== "billed") return alert("Bill must be printed before payment");
    if (amountPaid < totalAmount) return alert("Insufficient payment amount");

    try {
      const payload = { amount_paid: amountPaid, payment_method: paymentMethod };
     const res= await api.post(`/bills/${idToUse}/pay`, payload);
      // const newStatus = res.data?.order?.status || "paid";
      setOrderStatus("paid");
      setTableOrderMap((prev) => ({
        ...prev,
        [selectedTable]: { ...prev[selectedTable], status: "paid" },
      }));

      const updatedReceipt = {
        ...receiptData,
        paymentMethod,
        amountPaid,
        change: paymentMethod === "cash" ? Math.max(0, amountPaid - totalAmount) : 0,
      };
      setReceiptData(updatedReceipt);

      printReceipt();

      setShowReceiptModal(true);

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
async function reprintBill() {
  const orderId = tableOrderMap[selectedTable]?.id;
  if (!orderId) return alert("No order found to reprint bill");

  try {
    const res = await api.post(`/orders/${orderId}/reprint-bill`, {});
    const order = res.data.order;

    // Build receipt items
    const receiptItems = (order.order_items || order.orderItems || []).map((item) => {
      return {
        name: item.menu?.name || "Unknown Item",
        quantity: item.quantity,
        price: parseFloat(item.price),
        subtotal: parseFloat(item.price) * item.quantity,
      };
    });

    const receipt = {
      tableName: tables.find((t) => t.id === order.table_id)?.name || "Unknown",
      items: receiptItems,
      total: order.total_amount || receiptItems.reduce((sum, i) => sum + i.subtotal, 0),
      billId: order.bill?.id || billId || `BILL-${Date.now()}`,
      paymentMethod: order.bill?.payment_method || null,
      amountPaid: order.bill?.amount_paid || 0,
      change:
        order.bill?.payment_method === "cash"
          ? Math.max(0, (order.bill?.amount_paid || 0) - (order.total_amount || 0))
          : 0,
    };

    setReceiptData(receipt);
    setShowReceiptModal(true); // Open the receipt modal for printing

  } catch (err) {
    console.error("Reprint bill failed:", err.response?.data || err.message);
    alert("Failed to reprint bill: " + (err.response?.data?.error || err.message));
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
          startDate: p.bill?.order?.created_at 
  ? formatDateTime(p.bill.order.created_at) 
  : "N/A",

endDate: p.bill?.order?.updated_at 
  ? formatDateTime(p.bill.order.updated_at) 
  : "N/A",

          payment_method: p.payment_method || 'N/A',
          amount_paid: p.amount_paid || 0,
          change: p.change || 0,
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

    const summaryData = [
      ['Metric', 'Value'],
      ['Total Sales', parseFloat(reportData.total_sales).toFixed(2)]
    ];
    const summaryWs = XLSX.utils.aoa_to_sheet(summaryData);
    summaryWs['!cols'] = [{ wch: 20 }, { wch: 15 }];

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

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, summaryWs, "Summary");
    XLSX.utils.book_append_sheet(wb, ordersWs, "Orders");

    let fileName = `report_${reportType}.xls`;
    if (reportType === "daily") fileName = `daily_report_${reportDate}.xls`;
    else if (reportType === "monthly") fileName = `monthly_report_${reportMonth}.xls`;
    else if (reportType === "range") fileName = `range_report_${startDate}_to_${endDate}.xls`;

    XLSX.writeFile(wb, fileName, { bookType: "biff8" });
  }

  const totalAmount = selectedItems.reduce((sum, i) => sum + i.subtotal, 0);
  const change = paymentMethod === "cash" ? Math.max(0, amountPaid - totalAmount) : 0;

  const filteredMenus = selectedCategory
    ? menus.filter((m) => m.category_id === selectedCategory)
    : menus;

  const handleSelectTable = selectTable;
  const handleOpenMergeModal = openMergeModal;
  const handleSelectCategory = setSelectedCategory;
  const handleAddMenu = addMenu;
  const handleRemoveItemall = removeItemall;
  const handleClear = () => setSelectedItems([]);
  const handleSave = saveOrder;
  const handlePrint = printBill;
  const handlePay = payBill;
  const handleOpenReports = () => setShowReportModal(true);
  const handleOpenReportsItems = () => setShowReportModalItems(true);
  const handleOpenMoveItem = () => setShowReportMoveItems(true);
  const handlePaymentMethodChange = (e) => setPaymentMethod(e.target.value);
  const handleAmountPaidChange = (e) => setAmountPaid(parseFloat(e.target.value) || 0);
  const handleToggleMergeTable = toggleMergeTable;
  const handleConfirmMerge = confirmMerge;
  const handleCloseMerge = () => setShowMergeModal(false);
  const handleReportTypeChange = (e) => setReportType(e.target.value);
  const handleStartDateChange = (e) => setStartDate(e.target.value);
  const handleEndDateChange = (e) => setEndDate(e.target.value);
  const handleReportDateChange = (e) => setReportDate(e.target.value);
  const handleReportMonthChange = (e) => setReportMonth(e.target.value);
  const handleGenerateReport = generateReport;
  const handleCloseReport = () => {
    setShowReportModal(false);
    setShowReportModalItems(false);
    setShowReportMoveItems(false);
    setReportData(null);
    setStartDate("");
    setEndDate("");
    setReportDate(new Date().toISOString().split('T')[0]);
    setReportMonth(new Date().toISOString().slice(0, 7));
  };
  const handleExportToExcel = exportToExcel;
  const handlePrintReceipt = printReceipt;
  const handleCloseReceipt = () => setShowReceiptModal(false);

  return (
    <>
      <div className="flex w-screen bg-amber-500 font-bold  text-xl gap-4 p-4 overflow-hidden h-screen">
        <LeftPanel
          tables={tables}
          tableOrderMap={tableOrderMap}
          selectedTable={selectedTable}
          onSelectTable={handleSelectTable}
          categories={categories}
          selectedCategory={selectedCategory}
          onSelectCategory={handleSelectCategory}
          filteredMenus={filteredMenus}
          onAddMenu={handleAddMenu}
          orderStatus={orderStatus}
          onOpenMergeModal={handleOpenMergeModal}
               selectedItems={selectedItems}
           onRemoveItemall={handleRemoveItemall}
          onClear={handleClear}
          onSave={handleSave}
          onPrint={handlePrint}
          onPay={handlePay}
          onOpenReports={handleOpenReports}
           onAmountPaidChange={handleAmountPaidChange}
          onMoveItem={handleOpenMoveItem}
          onCancelBill={cancelBill}
          totalAmount={totalAmount}
          paymentMethod={paymentMethod}
          amountPaid={amountPaid}
          reprintBill={reprintBill}
           onConfirmMerge={handleConfirmMerge}

        />
        <OrderSidebar
          tables={tables}
          tableOrderMap={tableOrderMap}
          selectedTable={selectedTable}
          selectedItems={selectedItems}
          menus={menus}
          totalAmount={totalAmount}
          orderStatus={orderStatus}
          paymentMethod={paymentMethod}
          amountPaid={amountPaid}
          change={change}
          
         onRemoveItemall={handleRemoveItemall}
          onOpenReportsItems={handleOpenReportsItems}
          onPaymentMethodChange={handlePaymentMethodChange}
         
        />
      </div>

      <MergeModal
        show={showMergeModal}
        primaryTable={primaryTable}
        selectedMergeTables={selectedMergeTables}
        tables={tables}
        tableOrderMap={tableOrderMap}
        onToggleMergeTable={handleToggleMergeTable}
       
        onClose={handleCloseMerge}
      />

      <ReportModal
        show={showReportModal}
        reportType={reportType}
        startDate={startDate}
        endDate={endDate}
        reportDate={reportDate}
        reportMonth={reportMonth}
        reportData={reportData}
        onReportTypeChange={handleReportTypeChange}
        onStartDateChange={handleStartDateChange}
        onEndDateChange={handleEndDateChange}
        onReportDateChange={handleReportDateChange}
        onReportMonthChange={handleReportMonthChange}
        onGenerateReport={handleGenerateReport}
        onClose={handleCloseReport}
        onExportToExcel={handleExportToExcel}
      />
<DailyReportItem
        show={showReportModalItems}
        onClose={handleCloseReport}

        />
        <MoveItemsModal 
        show={showReportMoveItems}
        onClose={handleCloseReport}
        tables={tables}
          tableOrderMap={tableOrderMap}
          selectedTable={selectedTable}
          onSelectTable={handleSelectTable}
        />

      <ReceiptModal
        show={showReceiptModal}
        receiptData={receiptData}
        onPrintReceipt={handlePrintReceipt}
        onClose={handleCloseReceipt}
      />
    </>
  );
}