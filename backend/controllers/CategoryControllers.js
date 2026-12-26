
import db from "../config/db.js";

// Get all categories
export const getCategories = async (req, res) => {
  try {
    const [categories] = await db.query(
      `SELECT
        c.id,
        c.name,
        c.created_at,
        COUNT(p.id) AS product_count
       FROM categories c
       LEFT JOIN products p ON p.category_id = c.id
       GROUP BY c.id
       ORDER BY c.name ASC`
    );

    res.json({
      success: true,
      count: categories.length,
      categories
    });
  } catch (error) {
    console.error("Get categories:", error.message);
    res.status(500).json({
      success: false,
      message: "Unable to fetch categories"
    });
  }
};

// Add category
export const addCategory = async (req, res) => {
  try {
    const { name } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Category name is required"
      });
    }

    const [result] = await db.query(
      "INSERT INTO categories (name) VALUES (?)",
      [name.trim()]
    );

    res.status(201).json({
      success: true,
      message: "Category added successfully",
      categoryId: result.insertId
    });
  } catch (error) {
    console.error("Add category:", error.message);

    res.status(error.code === "ER_DUP_ENTRY" ? 409 : 500).json({
      success: false,
      message:
        error.code === "ER_DUP_ENTRY"
          ? "Category already exists"
          : "Unable to add category"
    });
  }
};

// Update category
export const updateCategory = async (req, res) => {
  try {
    const { name } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Category name is required"
      });
    }

    const [result] = await db.query(
      "UPDATE categories SET name = ? WHERE id = ?",
      [name.trim(), req.params.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Category not found"
      });
    }

    res.json({
      success: true,
      message: "Category updated successfully"
    });
  } catch (error) {
    console.error("Update category:", error.message);

    res.status(error.code === "ER_DUP_ENTRY" ? 409 : 500).json({
      success: false,
      message:
        error.code === "ER_DUP_ENTRY"
          ? "Category name already exists"
          : "Unable to update category"
    });
  }
};

// Delete category
export const deleteCategory = async (req, res) => {
  try {
    const [result] = await db.query(
      "DELETE FROM categories WHERE id = ?",
      [req.params.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Category not found"
      });
    }

    res.json({
      success: true,
      message: "Category deleted successfully"
    });
  } catch (error) {
    console.error("Delete category:", error.message);
    res.status(500).json({
      success: false,
      message: "Unable to delete category"
    });
  }
};
