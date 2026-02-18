// components/LeftPanel.jsx
import TableGrid from './TableGrid';
import CategoryGrid from './CategoryGrid';
import MenuGrid from './MenuGrid';
import ActionButtons from './ActionButtons';

function LeftPanel({
  tables,
  tableOrderMap,
  selectedTable,
  onSelectTable,
  categories,
  selectedCategory,
  onSelectCategory,
  filteredMenus,
  onAddMenu,
  orderStatus,
  onOpenMergeModal,
    totalAmount,
    amountPaid,
    paymentMethod,
 selectedItems,
  onClear,
  onSave,
  onPrint,
  onPay,
  onOpenReports,
  onOpenReportsItems,
  onMoveItemall,
  onCancelBill,
  onreprintBill,
   onConfirmMerge
         
}) {
  return (
    <div className='flex flex-col w-[75%]'>
    <div className=" h-[90%] ">
      <TableGrid
        tables={tables}
        tableOrderMap={tableOrderMap}
        selectedTable={selectedTable}
        onSelectTable={onSelectTable}
        onOpenMergeModal={onOpenMergeModal}
      />
      <CategoryGrid
        categories={categories}
        selectedCategory={selectedCategory}
        onSelectCategory={onSelectCategory}
      />
      <MenuGrid menus={filteredMenus} onAddMenu={onAddMenu} orderStatus={orderStatus} />
      
    </div>
    <div className=' h-[10%] flex justify-center items-center p-1  border-t-4  border-green-400/20'>
         <ActionButtons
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
          onMoveItem={onMoveItemall}
          onCancelBill={onCancelBill}
          onreprintBill={onreprintBill}
           onConfirmMerge={onConfirmMerge}

        /> 
        
     </div>
    </div>
    
  );
}

export default LeftPanel;