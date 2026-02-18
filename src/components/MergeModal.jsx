// components/MergeModal.jsx
import { Plus } from "lucide-react"; // Assuming icon

function MergeModal({
  show,
  primaryTable,
  selectedMergeTables,
  tables,
  tableOrderMap,
  onToggleMergeTable,
  onConfirmMerge,
  onClose,
}) {
  if (!show) return null;

  return (
    <div className="fixed inset-0  h-[90%] bg-opacity-50 flex items-center justify-center z-50">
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
                  onChange={() => onToggleMergeTable(t.id)}
                  className="mr-2"
                />
                {t.name}
              </label>
            ))}
        </div>
        <div className="flex justify-end gap-2">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-300 rounded"
          >
            Cancel
          </button>
          {/* <button
            onClick={onConfirmMerge}
            className="px-4 py-2 bg-blue-500 text-white rounded"
          >
            Merge
          </button> */}
        </div>
      </div>
    </div>
  );
}

export default MergeModal;