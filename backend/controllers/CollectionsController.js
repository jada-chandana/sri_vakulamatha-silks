
import db from "../config/db.js";

// Get all collections
export const getCollections = async (req, res) => {
  try {
    const [collections] = await db.query(
      `SELECT
        c.id,
        c.name,
        c.description,
        c.created_at,
        COUNT(pc.product_id) AS product_count
       FROM collections c
       LEFT JOIN product_collections pc
         ON pc.collection_id = c.id
       GROUP BY c.id
       ORDER BY c.id ASC`
    );

    res.json({
      success: true,
      count: collections.length,
      collections
    });
  } catch (error) {
    console.error("Get collections:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch collections"
    });
  }
};

// Add collection
export const addCollection = async (req, res) => {
  try {
    const { name, description } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Collection name is required"
      });
    }

    const [result] = await db.query(
      "INSERT INTO collections (name, description) VALUES (?, ?)",
      [name.trim(), description || null]
    );

    res.status(201).json({
      success: true,
      message: "Collection added successfully",
      collectionId: result.insertId
    });
  } catch (error) {
    console.error("Add collection:", error.message);

    res.status(error.code === "ER_DUP_ENTRY" ? 409 : 500).json({
      success: false,
      message:
        error.code === "ER_DUP_ENTRY"
          ? "Collection already exists"
          : "Unable to add collection"
    });
  }
};

// Update collection
export const updateCollection = async (req, res) => {
  try {
    const { name, description } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Collection name is required"
      });
    }

    const [result] = await db.query(
      `UPDATE collections
       SET name = ?, description = ?
       WHERE id = ?`,
      [name.trim(), description || null, req.params.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Collection not found"
      });
    }

    res.json({
      success: true,
      message: "Collection updated successfully"
    });
  } catch (error) {
    console.error("Update collection:", error.message);

    res.status(error.code === "ER_DUP_ENTRY" ? 409 : 500).json({
      success: false,
      message:
        error.code === "ER_DUP_ENTRY"
          ? "Collection name already exists"
          : "Unable to update collection"
    });
  }
};

// Delete collection
export const deleteCollection = async (req, res) => {
  try {
    const [result] = await db.query(
      "DELETE FROM collections WHERE id = ?",
      [req.params.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Collection not found"
      });
    }

    res.json({
      success: true,
      message: "Collection deleted successfully"
    });
  } catch (error) {
    console.error("Delete collection:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to delete collection"
    });
  }
};
