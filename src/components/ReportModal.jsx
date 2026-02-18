// components/ReportModal.jsx
import { useState } from "react";
import ReportTable from './ReportTable';

function ReportModal({
  show,
  reportType,
  startDate,
  endDate,
  reportDate,
  reportMonth,
  reportData,
  onReportTypeChange,
  onStartDateChange,
  onEndDateChange,
  onReportDateChange,
  onReportMonthChange,
  onGenerateReport,
  onClose,
  onExportToExcel,
}) {
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 7; // Show 10 orders per page

  if (!show) return null;

  const orders = reportData?.orders || [];
  const totalPages = Math.ceil(orders.length / itemsPerPage);

  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentOrders = orders.slice(indexOfFirstItem, indexOfLastItem);

  const handlePrevPage = () => {
    if (currentPage > 1) setCurrentPage(currentPage - 1);
  };

  const handleNextPage = () => {
    if (currentPage < totalPages) setCurrentPage(currentPage + 1);
  };

  return (
        <div className="fixed inset-0 bg-black/30 bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white p-4 rounded-lg max-w-4xl w-full mx-4 max-h-[80vh] overflow-y-auto">
        <h3 className="font-bold mb-4">Generate Report</h3>

        {/* Report Type Selector */}
        <div className="mb-4">
          <label className="block mb-2">Report Type:</label>
          <select
            value={reportType}
            onChange={onReportTypeChange}
            className="border p-2 w-full"
          >
            <option value="daily">Daily Report</option>
            <option value="monthly">Monthly Report</option>
            <option value="range">Custom Range Report</option>
          </select>
        </div>

        {/* Daily */}
        {reportType === "daily" && (
          <div className="mb-4">
            <label className="block mb-1">Date:</label>
            <input
              type="date"
              value={reportDate}
              onChange={onReportDateChange}
              className="border p-2 w-full"
            />
          </div>
        )}

        {/* Monthly */}
        {reportType === "monthly" && (
          <div className="mb-4">
            <label className="block mb-1">Month:</label>
            <input
              type="month"
              value={reportMonth}
              onChange={onReportMonthChange}
              className="border p-2 w-full"
            />
          </div>
        )}

        {/* Range */}
        {reportType === "range" && (
          <div className="mb-4 grid grid-cols-2 gap-4">
            <div>
              <label className="block mb-1">Start Date:</label>
              <input
                type="date"
                value={startDate}
                onChange={onStartDateChange}
                className="border p-2 w-full"
              />
            </div>
            <div>
              <label className="block mb-1">End Date:</label>
              <input
                type="date"
                value={endDate}
                onChange={onEndDateChange}
                className="border p-2 w-full"
              />
            </div>
          </div>
        )}

        {/* Buttons */}
        <div className="flex gap-2 mb-4">
          <button
            onClick={onGenerateReport}
            className="px-4 py-2 bg-blue-500 text-white rounded"
          >
            Generate
          </button>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-300 rounded"
          >
            Close
          </button>
        </div>

        {/* Report Data */}
        {reportData && (
          <div className="mt-4">
            <h4 className="font-bold mb-2">Report Summary</h4>
            <p className="mb-4 font-semibold">
              Total Sales: ${reportData.total_sales.toFixed(2)}
            </p>

            {orders.length > 0 ? (
              <>
                <ReportTable orders={currentOrders} startIndex={indexOfFirstItem} />
                {/* <ReportTable orders={currentOrders} startIndex={indexOfFirstItem} /> */}

                {/* Pagination Controls */}
                <div className="flex justify-between items-center mt-4">
                  <button
                    onClick={handlePrevPage}
                    disabled={currentPage === 1}
                    className="px-3 py-1 bg-gray-200 rounded disabled:opacity-50"
                  >
                    Prev
                  </button>
                  <span>
                    Page {currentPage} of {totalPages}
                  </span>
                  <button
                    onClick={handleNextPage}
                    disabled={currentPage === totalPages}
                    className="px-3 py-1 bg-gray-200 rounded disabled:opacity-50"
                  >
                    Next
                  </button>
                </div>
              </>
            ) : (
              <p>No orders found for the selected period.</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default ReportModal;
