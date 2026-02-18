// components/CategoryGrid.jsx
function CategoryGrid({ categories, selectedCategory, onSelectCategory }) {
  return (
    <>
      <h2 className="font-bold mb-2">Categories</h2>
      <div className="flex gap-4 flex-wrap mb-4">
        <button
          onClick={() => onSelectCategory(null)}
          className={`px-16 py-9 hover:bg-blue-300 border-3 text-black ${
            selectedCategory === null
              ? "bg-blue-500 text-white"
              : "bg-gray-200"
          }`}
        >
          All
        </button>
        {categories.map((c) => (
          <button
            key={c.id}
            onClick={() => onSelectCategory(c.id)}
            className={`px-16 py-9 hover:bg-blue-300 border-3 text-black ${
              selectedCategory === c.id
                ? "bg-blue-500 text-white"
                : "bg-gray-200"
            }`}
          >
            {c.name}
          </button>
        ))}
      </div>
    </>
  );
}

export default CategoryGrid;