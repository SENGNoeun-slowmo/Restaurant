// components/OrderSidebar.jsx
import OrderItemsList from './OrderItemsList';
import PaymentForm from './PaymentForm';
import ActionButtons from './ActionButtons';

function OrderSidebar({
  selectedItems,
  menus,
  totalAmount,
  orderStatus,
  paymentMethod,
  amountPaid,
  change,
  selectedTable,
  onRemoveItemall,
  // onClear,
  // onSave,
  // onPrint,
  // onPay,
  // onOpenReports,
  onPaymentMethodChange,
  onAmountPaidChange,
  // onOpenReportsItems,
  // onMoveItem,
  // onCancelBill,
  // onreprintBill,
    tables
}) {
  return (
    <div className="w-[25%] flex flex-col font-bold  border-l-4 p-4 bg-amber-500 border-green-400/20 h-[100vh]">
      <OrderItemsList
        selectedItems={selectedItems}
        menus={menus}
        orderStatus={orderStatus}
        onRemoveItemall={onRemoveItemall}
        tables={tables}
        selectedTable={selectedTable}
        

      />
      <div className="mb-6 w-[100%] border-t-3 border-emerald-400/20 pt-4">
        <p className="font-bold mt-2">Total: <span className='text-3xl text-white'>  ${totalAmount.toFixed(2)}</span></p>
        <p className="font-semibold">Status: <span className='text-3xl text-white'>{orderStatus}</span></p>

        {(orderStatus === "billed" ) && (
  <PaymentForm
    paymentMethod={paymentMethod}
    amountPaid={amountPaid}
    totalAmount={totalAmount}
    change={change}
    onPaymentMethodChange={onPaymentMethodChange}
    onAmountPaidChange={onAmountPaidChange}
  />
)}


        {/* <ActionButtons
          orderStatus={orderStatus}
          selectedTable={selectedTable}
          selectedItems={selectedItems}
          totalAmount={totalAmount}
          paymentMethod={paymentMethod}
          amountPaid={amountPaid}
          onClear={onClear}
          onSave={onSave}
          onPrint={onPrint}
          onPay={onPay}
          onOpenReports={onOpenReports}
          onOpenReportsItems={onOpenReportsItems}
          onMoveItem={onMoveItem}
          onCancelBill={onCancelBill}
          onreprintBill={onreprintBill}

        /> */}
      </div>
    </div>
  );
}

export default OrderSidebar;