// components/OrderItemsList.jsx
import { X } from "lucide-react";

function OrderItemsList({ selectedItems, menus, orderStatus,  onRemoveItemall ,tables, selectedTable}) {
  return (
    <div className="flex-grow overflow-y-auto ">
      {/* <h2 className="font-bold mb-4">Selected Items</h2> */}
      {tables.find((t) => t.id === selectedTable) && (
        <h2 className="font-bold mb-4">Table: {tables.find((t) => t.id === selectedTable)?.name}</h2>
      )}
      {selectedItems.length === 0 ? (
        <p>No items selected</p>
      ) : (
        <ul>
          {selectedItems.map((item, index) => {
            const menu = menus.find((m) => m.id === item.menu_id);
            // const isOnlyItem = selectedItems.length === 1;
            // Use order_item_id if available (unique from backend), else composite key
            const uniqueKey = item.order_item_id || `item-${item.menu_id}-${index}`;
            return (
            <>
         
              <li
                key={uniqueKey}
                className="flex justify-between p-2 transform-stroke bg-gray-200  border-b-2 mb-1 rounded"
              >
                <span>
                  {menu?.name || "Menu"} x {item.quantity} = $
                  {Number(item.subtotal || 0).toFixed(2)}
                </span>
                <div className="flex gap-1">
                  <button
                    onClick={() =>  onRemoveItemall(item.menu_id)}
                    disabled={
                      ["billed", "paid"].includes(orderStatus) 
                      // isOnlyItem
                    }
                  >
                    <X size={16} color="red"/>
                  </button>
                </div>
              </li>
              </>
            );
          })
          }
        </ul>
      )}
    </div>
  );
}

export default OrderItemsList;