// components/MenuGrid.jsx
function MenuGrid({ menus, onAddMenu, orderStatus }) {
  return (
    <>
      <h2 className="font-bold mb-2  ">Menus</h2>
      <div className="flex flex-wrap gap-2">
        {menus.map((m) => (
          <button
            key={m.id}
            onClick={() => onAddMenu(m)}
            className={`p-9 border-black  hover:bg-green-300 border-3 ${
              ["billed", "paid"].includes(orderStatus)
                ? "opacity-50 cursor-not-allowed"
                : ""
            }`}
            disabled={["billed", "paid"].includes(orderStatus)}
          >
            {m.name} (${m.price})
          </button>
        ))}
      </div>
      
   </>
  );
}

export default MenuGrid;