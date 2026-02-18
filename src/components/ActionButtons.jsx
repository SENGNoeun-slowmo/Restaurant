import { X, Plus, Printer, Ban } from "lucide-react"; // Added Ban icon for cancel

function ActionButtons({
  orderStatus,
  selectedTable,
  selectedItems,
  totalAmount,
  paymentMethod,
  amountPaid,
  onClear,
  onSave,
  onPrint,
  onPay,
  onCancelBill,   // <-- new prop
  onOpenReports,
  // onOpenReportsItems,
  onMoveItemall,
  onConfirmMerge,
  // onreprintBill,  // <-- new prop
}) {
  return (
    <div className=" flex gap-4 w-[100%] h-[100%]  flex-wrap">
      <button
        onClick={onClear}
        className="px-12 border-3 border-black bg-gray-300 rounded"
        disabled={
          ["billed", "paid"].includes(orderStatus) ||
          selectedItems.length <= 1
        }
      >
        Clear
      </button>

      <button
        onClick={onSave}
        className="px-12 border-3 border-black bg-blue-500 text-white rounded"
        disabled={
          !selectedTable ||
          !selectedItems.length ||
          ["billed", "paid"].includes(orderStatus)
        }
      >
        Save
      </button>

      <button
        onClick={onPrint}
        className="px-12 border-3 border-black bg-yellow-500 text-white rounded"
        disabled={
          !selectedTable ||
          !selectedItems.length ||
          ["billed", "paid"].includes(orderStatus)
        }
      >
        Print
      </button>

      <button
        onClick={onPay}
        className="px-12 border-3 border-black bg-green-500 text-white rounded"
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

      {orderStatus === "billed" && (
        <button
          onClick={onCancelBill}
          className="px-12 border-3 border-black bg-red-500 text-white rounded"
        >
          Cancel Bill
        </button>
      )}

      <button
        onClick={onOpenReports}
        className="px-12 border-3 border-black bg-purple-500 text-white rounded"
      >
        Reports
      </button>

      {/* <button
        onClick={onOpenReportsItems}
        className="px-12 border-3 border-black bg-purple-500 text-white rounded"
      >
        History
      </button> */}

      <button
        onClick={onMoveItemall}
        className="px-12 border-3 border-black bg-purple-500 text-white rounded"
      >
        Move Items
      </button>
      {/* <button
        onClick={onreprintBill}
        className="px-6 py-2 bg-purple-500 text-white rounded"
      >
        RePrintBill
      </button> */}
      <button
            onClick={onConfirmMerge}
            className="px-6 py-2 border-3 border-black bg-blue-700 text-white rounded"
          >
            Merge
          </button>
    </div>
  );
}

export default ActionButtons;
