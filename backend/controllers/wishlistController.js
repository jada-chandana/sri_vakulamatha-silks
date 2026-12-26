
import db from "../config/db.js";

// GET: Fetch logged-in customer's wishlist
export const getWishlist = async (req, res) => {
  try {
    const userId = req.user.id;

    const [items] = await db.query(
      `SELECT
          wishlist.id AS wishlist_id,
          wishlist.product_id,
          wishlist.product_source,
          wishlist.created_at AS wishlist_created_at,
          products.name,
          products.description,
          products.price,
          products.original_price,
          products.category,
          products.image,
          products.stock
       FROM wishlist
       LEFT JOIN products
          ON wishlist.product_source = 'database'
          AND wishlist.product_id = products.id
       WHERE wishlist.user_id = ?
       ORDER BY wishlist.created_at DESC`,
      [userId]
    );

    res.status(200).json({ success: true, items });
  } catch (error) {
    console.error("Get wishlist error:", error.message);
    res.status(500).json({
      success: false,
      message: "Unable to fetch wishlist"
    });
  }
};


// POST: Add local or database product
export const addToWishlist = async (req, res) => {
  try {
    const userId = req.user.id;
    const { productId, productSource } = req.body;

    const source = productSource || "database";
    const id = Number(productId);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Valid product ID is required"
      });
    }

    if (!["local", "database"].includes(source)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product source"
      });
    }

    // Only database products need a database existence check
    if (source === "database") {
      const [products] = await db.query(
        "SELECT id FROM products WHERE id = ?",
        [id]
      );

      if (products.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Product not found"
        });
      }
    }

    await db.query(
      `INSERT INTO wishlist (user_id, product_id, product_source)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE id = id`,
      [userId, id, source]
    );

    res.status(200).json({
      success: true,
      message: "Product added to wishlist"
    });
  } catch (error) {
    console.error("Add wishlist error:", error.message);
    res.status(500).json({
      success: false,
      message: "Unable to add product to wishlist"
    });
  }
};


// DELETE: Remove local or database product
export const removeFromWishlist = async (req, res) => {
  try {
    const userId = req.user.id;
    const { productId } = req.params;
    const source = req.query.source || "database";

    const id = Number(productId);

    if (!Number.isInteger(id) || id <= 0 ||
        !["local", "database"].includes(source)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product details"
      });
    }

    const [result] = await db.query(
      `DELETE FROM wishlist
       WHERE user_id = ?
       AND product_id = ?
       AND product_source = ?`,
      [userId, id, source]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Wishlist product not found"
      });
    }

    res.status(200).json({
      success: true,
      message: "Product removed from wishlist"
    });
  } catch (error) {
    console.error("Remove wishlist error:", error.message);
    res.status(500).json({
      success: false,
      message: "Unable to remove product"
    });
  }
};
