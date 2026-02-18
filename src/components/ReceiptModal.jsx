// components/ReceiptModal.jsx
import { Printer } from "lucide-react";

function ReceiptModal({ show, receiptData, onPrintReceipt, onClose }) {
  if (!show || !receiptData) return null;

  // Safeguard: Ensure items is an array
  const items = Array.isArray(receiptData.items) ? receiptData.items : [];

  return (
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
            <p className="text-xs">Bill ID: {receiptData.billId || 'N/A'}</p>
            <p className="text-xs">Date: {new Date().toLocaleString()}</p>
            <p className="text-xs">Table: {receiptData.tableName || 'Unknown'}</p>
          </div>

          {/* Items */}
          <ul>
            {items.map((item, index) => (
              <li
                key={index}
                className="flex justify-between py-1 border-b border-dotted text-sm"
              >
                <span>
                  {item.name || 'Unknown Item'} x {item.quantity || 0}
                </span>
                <span>${Number(item.subtotal || 0).toFixed(2)}</span>
              </li>
            ))}
            {items.length === 0 && (
              <li className="text-center py-2 text-sm italic">No items</li>
            )}
          </ul>

          {/* Total */}
          <div className="border-t border-dashed mt-3 pt-2">
            <p className="flex justify-between font-bold text-base">
              <span>Total</span>
              <span>${Number(receiptData.total || 0).toFixed(2)}</span>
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
                <span>${Number(receiptData.amountPaid || 0).toFixed(2)}</span>
              </p>
              {receiptData.paymentMethod === "cash" && (
                <p className="flex justify-between">
                  <span>Change:</span>
                  <span>${Number(receiptData.change || 0).toFixed(2)}</span>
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
          {/* <button
            onClick={onPrintReceipt}
            className="px-4 py-2 bg-blue-500 text-white rounded flex items-center gap-2"
          >
            <Printer size={16} />
            Print
          </button> */}
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-300 rounded"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export default ReceiptModal;