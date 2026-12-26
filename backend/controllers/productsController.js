
import db from "../config/db.js";

// Convert category name to match categories table.
const findCategoryId = async (connection, category, categoryId) => {
  if (categoryId != null && categoryId !== "") {
    const [rows] = await connection.query(
      "SELECT id, name FROM categories WHERE id = ?",
      [categoryId]
    );

    if (!rows.length) {
      throw new Error("Selected category not found");
    }

    return rows[0];
  }

  if (!category) {
    throw new Error("Category is required");
  }

  const categoryName = String(category).trim();

  const [rows] = await connection.query(
    `SELECT id, name FROM categories
     WHERE LOWER(name) = LOWER(?)
        OR LOWER(name) = LOWER(?)`,
    [
      categoryName,
      categoryName.toLowerCase().endsWith("sarees")
        ? categoryName
        : `${categoryName} Sarees`
    ]
  );

  if (!rows.length) {
    throw new Error(`Category "${categoryName}" not found`);
  }

  return rows[0];
};

// Parse collections from JSON or an array.
const parseCollections = (collections) => {
  if (collections == null || collections === "") return [];

  if (Array.isArray(collections)) return collections;

  try {
    const parsed = JSON.parse(collections);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    throw new Error("Invalid collections format");
  }
};

// Resolve collection IDs.
const getCollectionIds = async (connection, collections = []) => {
  const items = parseCollections(collections);
  const ids = [];

  for (const item of items) {
    let collection;

    if (typeof item === "number" || /^\d+$/.test(String(item))) {
      const [rows] = await connection.query(
        "SELECT id FROM collections WHERE id = ?",
        [Number(item)]
      );

      collection = rows[0];
    } else {
      const [rows] = await connection.query(
        "SELECT id FROM collections WHERE LOWER(name) = LOWER(?)",
        [String(item).trim()]
      );

      collection = rows[0];
    }

    if (!collection) {
      throw new Error(`Collection "${item}" not found`);
    }

    ids.push(collection.id);
  }

  return [...new Set(ids)];
};

// Save product-collection relationships.
const saveProductCollections = async (
  connection,
  productId,
  collectionIds
) => {
  await connection.query(
    "DELETE FROM product_collections WHERE product_id = ?",
    [productId]
  );

  if (collectionIds.length > 0) {
    const values = collectionIds.map((id) => [productId, id]);

    await connection.query(
      `INSERT INTO product_collections (product_id, collection_id)
       VALUES ?`,
      [values]
    );
  }
};

// Convert uploaded files into accessible URLs.
const getUploadedImageUrls = (req) => {
  return (req.files || []).map((file) => {
    return `${req.protocol}://${req.get("host")}/uploads/products/${file.filename}`;
  });
};

// Fetch products with category, collections and images.
const getProductsWithDetails = async (connection, productId = null) => {
  let sql = `
    SELECT p.*, c.name AS category_name
    FROM products p
    LEFT JOIN categories c ON p.category_id = c.id
  `;

  const params = [];

  if (productId !== null) {
    sql += " WHERE p.id = ?";
    params.push(productId);
  }

  sql += " ORDER BY p.created_at DESC";

  const [products] = await connection.query(sql, params);

  if (!products.length) return [];

  const productIds = products.map((product) => product.id);
  const placeholders = productIds.map(() => "?").join(",");

  const [mappings] = await connection.query(
    `SELECT
       pc.product_id,
       c.id AS collection_id,
       c.name AS collection_name
     FROM product_collections pc
     JOIN collections c ON pc.collection_id = c.id
     WHERE pc.product_id IN (${placeholders})`,
    productIds
  );

  const [imageRows] = await connection.query(
    `SELECT id, product_id, image_url, is_primary
     FROM product_images
     WHERE product_id IN (${placeholders})
     ORDER BY is_primary DESC, id ASC`,
    productIds
  );

  const collectionMap = {};
  const imageMap = {};

  for (const mapping of mappings) {
    if (!collectionMap[mapping.product_id]) {
      collectionMap[mapping.product_id] = [];
    }

    collectionMap[mapping.product_id].push({
      id: mapping.collection_id,
      name: mapping.collection_name
    });
  }

  for (const image of imageRows) {
    if (!imageMap[image.product_id]) {
      imageMap[image.product_id] = [];
    }

    imageMap[image.product_id].push({
      id: image.id,
      url: image.image_url,
      is_primary: Boolean(image.is_primary)
    });
  }

  return products.map((product) => {
    const images = imageMap[product.id] || [];

    // Support older products that only have products.image.
    const finalImages = images.length
      ? images
      : product.image
        ? [{
            id: null,
            url: product.image,
            is_primary: true
          }]
        : [];

    return {
      ...product,
      images: finalImages,
      collections: (collectionMap[product.id] || []).map(
        (item) => item.name
      ),
      collection_ids: (collectionMap[product.id] || []).map(
        (item) => item.id
      )
    };
  });
};

// Get all products.
export const getProducts = async (req, res) => {
  try {
    const products = await getProductsWithDetails(db);

    res.json({
      success: true,
      count: products.length,
      products
    });
  } catch (error) {
    console.error("Get products:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch products"
    });
  }
};

// Get product by ID.
export const getProductById = async (req, res) => {
  try {
    const products = await getProductsWithDetails(db, req.params.id);

    if (!products.length) {
      return res.status(404).json({
        success: false,
        message: "Product not found"
      });
    }

    res.json({
      success: true,
      product: products[0]
    });
  } catch (error) {
    console.error("Get product:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch product"
    });
  }
};

// Add product.
export const addProduct = async (req, res) => {
  const connection = await db.getConnection();
  let transactionStarted = false;

  try {
    const {
      name,
      description,
      price,
      original_price,
      category,
      category_id,
      image,
      stock,
      collections,
      color,
      tag,
      tone,
      fabric,
      work
    } = req.body|| {};

    if (!name || price == null || !category) {
      return res.status(400).json({
        success: false,
        message: "Name, price and category are required"
      });
    }

    const uploadedImages = getUploadedImageUrls(req);
    const primaryImage = uploadedImages[0] || image || null;

    await connection.beginTransaction();
    transactionStarted = true;

    const selectedCategory = await findCategoryId(
      connection,
      category,
      category_id
    );

    const collectionIds = await getCollectionIds(
      connection,
      collections
    );

    const [result] = await connection.query(
      `INSERT INTO products
       (
         name, description, price, original_price,
         category, category_id, image, stock,
         color, tag, tone, fabric, work
       )
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        name,
        description || null,
        price,
        original_price ?? null,
        category,
        selectedCategory.id,
        primaryImage,
        stock ?? 0,
        color || null,
        tag || null,
        tone || null,
        fabric || null,
        work || null
      ]
    );

    const productId = result.insertId;

    // Save all uploaded images.
    if (uploadedImages.length > 0) {
      const imageValues = uploadedImages.map((url, index) => [
        productId,
        url,
        index === 0
      ]);

      await connection.query(
        `INSERT INTO product_images
         (product_id, image_url, is_primary)
         VALUES ?`,
        [imageValues]
      );
    }

    await saveProductCollections(
      connection,
      productId,
      collectionIds
    );

    await connection.commit();
    transactionStarted = false;

    res.status(201).json({
      success: true,
      message: "Product added successfully",
      productId,
      images: uploadedImages
    });
  } catch (error) {
    if (transactionStarted) {
      await connection.rollback();
    }

    console.error("Add product:", error.message);

    res.status(400).json({
      success: false,
      message: error.message || "Unable to add product"
    });
  } finally {
    connection.release();
  }
};

// Update product. Newly uploaded images are added to existing images.
export const updateProduct = async (req, res) => {
  const connection = await db.getConnection();
  let transactionStarted = false;

  try {
    const {
      name,
      description,
      price,
      original_price,
      category,
      category_id,
      image,
      stock,
      collections,
      color,
      tag,
      tone,
      fabric,
      work
    } = req.body|| {};


    await connection.beginTransaction();
    transactionStarted = true;

    const [existing] = await connection.query(
      "SELECT id, image FROM products WHERE id = ?",
      [req.params.id]
    );

    if (!existing.length) {
      await connection.rollback();
      transactionStarted = false;

      return res.status(404).json({
        success: false,
        message: "Product not found"
      });
    }

    const selectedCategory = await findCategoryId(
      connection,
      category,
      category_id
    );

    const uploadedImages = getUploadedImageUrls(req);

    // Keep existing primary image unless there isn't one.
    const primaryImage =
      existing[0].image ||
      uploadedImages[0] ||
      image ||
      null;

    await connection.query(
      `UPDATE products SET
        name = ?,
        description = ?,
        price = ?,
        original_price = ?,
        category = ?,
        category_id = ?,
        image = ?,
        stock = ?,
        color = ?,
        tag = ?,
        tone = ?,
        fabric = ?,
        work = ?
       WHERE id = ?`,
      [
        name,
        description || null,
        price,
        original_price ?? null,
        category,
        selectedCategory.id,
        primaryImage,
        stock ?? 0,
        color || null,
        tag || null,
        tone || null,
        fabric || null,
        work || null,
        req.params.id
      ]
    );

    // Append newly uploaded images without deleting old ones.
    if (uploadedImages.length > 0) {
      const [oldImages] = await connection.query(
        "SELECT id FROM product_images WHERE product_id = ?",
        [req.params.id]
      );

      const imageValues = uploadedImages.map((url, index) => [
        req.params.id,
        url,
        oldImages.length === 0 && index === 0
      ]);

      await connection.query(
        `INSERT INTO product_images
         (product_id, image_url, is_primary)
         VALUES ?`,
        [imageValues]
      );
    }

    if (collections !== undefined) {
      const collectionIds = await getCollectionIds(
        connection,
        collections
      );

      await saveProductCollections(
        connection,
        req.params.id,
        collectionIds
      );
    }

    await connection.commit();
    transactionStarted = false;

    res.json({
      success: true,
      message: "Product updated successfully",
      images: uploadedImages
    });
  } catch (error) {
    if (transactionStarted) {
      await connection.rollback();
    }

    console.error("Update product:", error.message);

    res.status(400).json({
      success: false,
      message: error.message || "Unable to update product"
    });
  } finally {
    connection.release();
  }
};

// Delete product.
export const deleteProduct = async (req, res) => {
  try {
    const [result] = await db.query(
      "DELETE FROM products WHERE id = ?",
      [req.params.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Product not found"
      });
    }

    res.json({
      success: true,
      message: "Product deleted successfully"
    });
  } catch (error) {
    console.error("Delete product:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to delete product"
    });
  }
};
