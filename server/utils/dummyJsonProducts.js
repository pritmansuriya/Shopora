export const APPAREL_AND_SHOE_CATEGORY_GROUPS = Object.freeze({
  "men-clothes": Object.freeze(["mens-shirts"]),
  "women-clothes": Object.freeze(["tops", "womens-dresses"]),
  "men-shoes": Object.freeze(["mens-shoes"]),
  "women-shoes": Object.freeze(["womens-shoes"]),
});

export const APPAREL_AND_SHOE_CATEGORIES = Object.freeze(
  Object.values(APPAREL_AND_SHOE_CATEGORY_GROUPS).flat(),
);

const apparelAndShoeCategories = new Set(APPAREL_AND_SHOE_CATEGORIES);

export const getApparelAndShoeCategories = (category) => {
  if (
    typeof category === "string" &&
    Object.prototype.hasOwnProperty.call(
      APPAREL_AND_SHOE_CATEGORY_GROUPS,
      category,
    )
  ) {
    return APPAREL_AND_SHOE_CATEGORY_GROUPS[category];
  }

  return typeof category === "string" && apparelAndShoeCategories.has(category)
    ? [category]
    : [];
};

export const fetchApparelAndShoeProducts = async () => {
  const response = await fetch("https://dummyjson.com/products?limit=0");

  if (!response.ok) {
    throw new Error("Unable to fetch products from DummyJSON");
  }

  const data = await response.json();

  if (!Array.isArray(data.products)) {
    throw new Error("DummyJSON returned an invalid products response");
  }

  return data.products.filter((product) =>
    apparelAndShoeCategories.has(product.category),
  );
};
