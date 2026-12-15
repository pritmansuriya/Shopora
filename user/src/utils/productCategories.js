export const productCategories = [
  {
    value: "men-clothes",
    label: "Men's Clothing",
    sourceCategories: ["mens-shirts"],
  },
  {
    value: "women-clothes",
    label: "Women's Clothing",
    sourceCategories: ["tops", "womens-dresses"],
  },
  {
    value: "men-shoes",
    label: "Men's Shoes",
    sourceCategories: ["mens-shoes"],
  },
  {
    value: "women-shoes",
    label: "Women's Shoes",
    sourceCategories: ["womens-shoes"],
  },
];

export const getProductCategoryLabel = (category) =>
  productCategories.find((group) => group.sourceCategories.includes(category))
    ?.label || category;

export const productBelongsToCategory = (productCategory, category) =>
  productCategories
    .find((group) => group.value === category)
    ?.sourceCategories.includes(productCategory) || productCategory === category;
