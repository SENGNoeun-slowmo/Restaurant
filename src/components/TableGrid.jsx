// components/TableGrid.jsx
import { UtensilsCrossed, Plus } from "lucide-react";

function TableGrid({ tables, tableOrderMap, selectedTable, onSelectTable, onOpenMergeModal }) {
  return (
    <>
      <h2 className="font-bold mb-2">Tables</h2>
      <div className="flex gap-4 flex-wrap mb-4">
        {tables.map((t) => {
          const order = tableOrderMap[t.id];
          const isSelected = selectedTable === t.id;
          let buttonColor = "bg-gray-200";
          let textcolor = "text-black";
          if (isSelected) {
            buttonColor = "bg-green-300";
            textcolor="text-red-600";}
          else if (order?.status === "open" || order?.status === "cancelled")
            buttonColor = "bg-red-500 text-white";
          else if (order?.status === "billed"  || order?.status === "cancelled")
            buttonColor = "bg-gray-500   text-white";
          else if (order?.status === "paid")
            buttonColor = "bg-green-500 text-white";

          return (
            <div key={t.id} className="relative group">
              <button
                onClick={() => onSelectTable(t.id)}
                className={`px-16 border-3 border-black py-9 ${buttonColor} relative`}
              >
                {t.name}
              </button>

              {/* Merge button, visible on hover, only if table has order */}
              {order && (
                <button
                  onClick={() => onOpenMergeModal(t.id)}
                  className="absolute top-2 left-2 opacity-0 group-hover:opacity-100 transition-opacity bg-blue-500 text-white p-1 rounded text-sm"
                >
                  <Plus size={16} />
                </button>
              )}

              {/* Show icon only if table has order, visible on hover */}
              {order && (
                <UtensilsCrossed
                  className={ `absolute top-2 right-2 ${textcolor} text-3xl font-bold transition-opacity`}
                  size={33}
                />
              )}
              
            </div>
          );
        })}
      </div>
    </>
  );
}

export default TableGrid;