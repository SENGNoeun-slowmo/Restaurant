// components/PaymentForm.jsx
function PaymentForm({ paymentMethod, amountPaid, totalAmount, change, onPaymentMethodChange, onAmountPaidChange }) {
  return (
    <div className="mb-4  flex flex-col">
      <label>Payment Method:</label>
      <select
        value={paymentMethod}
        onChange={onPaymentMethodChange}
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
        onChange={onAmountPaidChange}
        className="border p-1 ml-2"
        min={totalAmount}
        step="0.01"
      />
      {paymentMethod === "cash" && (
        <p className="mt-1">Change: ${change.toFixed(2)}</p>
      )}
    </div>
  );
}

export default PaymentForm;