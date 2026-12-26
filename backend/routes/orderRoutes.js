
import express from "express";
import db from "../config/db.js";
import authMiddleware,{adminOnly,} from "../middleware/authMiddleware.js";

const router = express.Router();



// ==========================================
// ADMIN: GET ALL CUSTOMER ORDERS
// ==========================================

router.get("/admin/all", authMiddleware, adminOnly, async (req, res) => {
  try {
    const [orders] = await db.query(
      `SELECT orders.*, users.name AS customer_name,
              users.email AS customer_email,
              users.phone AS customer_phone
       FROM orders
       JOIN users ON orders.user_id = users.id
       ORDER BY orders.created_at DESC`
    );

    if (orders.length === 0) {
      return res.json({
        success: true,
        orders: [],
      });
    }

    const orderIds = orders.map((order) => order.id);
    const placeholders = orderIds.map(() => "?").join(",");

    const [items] = await db.query(
      `SELECT * FROM order_items
       WHERE order_id IN (${placeholders})`,
      orderIds
    );

    const formattedOrders = orders.map((order) => ({
      ...order,
      items: items.filter(
        (item) => Number(item.order_id) === Number(order.id)
      ),
    }));

    res.json({
      success: true,
      orders: formattedOrders,
    });
  } catch (error) {
    console.error("Admin fetch orders error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch all orders",
    });
  }
});


// ==========================================
// ADMIN: UPDATE ORDER STATUS
// ==========================================

router.patch("/:id/status", authMiddleware, adminOnly, async (req, res) => {
  try {
    const { status } = req.body;
    const orderId = Number(req.params.id);

    const allowedStatuses = [
      "PLACED",
      "CONFIRMED",
      "SHIPPED",
      "OUT_FOR_DELIVERY",
      "DELIVERED",
      "CANCELLED",
    ];

    if (!Number.isInteger(orderId) || orderId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID",
      });
    }

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order status",
      });
    }

    const [result] = await db.query(
      `UPDATE orders SET order_status = ? WHERE id = ?`,
      [status, orderId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    res.json({
      success: true,
      message: "Order status updated successfully",
      status,
    });
  } catch (error) {
    console.error("Admin update order error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to update order status",
    });
  }
});

// ==========================================
// GET LOGGED-IN USER ORDERS
// ==========================================

router.get("/", authMiddleware, async (req, res) => {
  try {
    const [orders] = await db.query(
      `SELECT *
       FROM orders
       WHERE user_id = ?
       ORDER BY created_at DESC`,
      [req.user.id]
    );

    if (orders.length === 0) {
      return res.json({
        success: true,
        orders: [],
      });
    }

    const orderIds = orders.map((order) => order.id);
    const placeholders = orderIds.map(() => "?").join(",");

    const [items] = await db.query(
      `SELECT *
       FROM order_items
       WHERE order_id IN (${placeholders})`,
      orderIds
    );

    const formattedOrders = orders.map((order) => ({
      ...order,
      items: items.filter(
        (item) => Number(item.order_id) === Number(order.id)
      ),
    }));

    res.json({
      success: true,
      orders: formattedOrders,
    });
  } catch (error) {
    console.error("Fetch orders error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch orders",
    });
  }
});


// ==========================================
// PLACE NEW ORDER
// ==========================================

router.post("/", authMiddleware, async (req, res) => {
  let connection;

  try {
    const { customer, items, payment } = req.body;

    if (
      !customer?.name ||
      !customer?.phone ||
      !customer?.address ||
      !customer?.city ||
      !customer?.pincode
    ) {
      return res.status(400).json({
        success: false,
        message: "Complete delivery details are required",
      });
    }

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Order items are required",
      });
    }

    // Validate and prepare order items
    const orderItems = items.map((item) => {
      const productName =
        item.name || item.product?.name || "Saree";

      const price = Number(
        item.price ?? item.product?.price
      );

      const quantity = Number(
        item.quantity ?? item.qty ?? 1
      );

    const productId = null;

      const productImage =
        item.image ||
        item.img ||
        item.product?.image ||
        null;

      if (
        !Number.isFinite(price) ||
        price <= 0 ||
        !Number.isInteger(quantity) ||
        quantity <= 0
      ) {
        throw new Error("Invalid product price or quantity");
      }

      return {
        productId,
        productName,
        productImage,
        quantity,
        price,
      };
    });

    // Calculate total on backend
    const totalAmount = orderItems.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );

    const shippingAddress = [
      `Customer: ${customer.name.trim()}`,
      `Mobile: ${customer.phone.trim()}`,
      `Address: ${customer.address.trim()}`,
      `City: ${customer.city.trim()}`,
      `Pincode: ${customer.pincode.trim()}`,
    ].join(", ");

    connection = await db.getConnection();

    await connection.beginTransaction();

    // Insert order
    const [orderResult] = await connection.query(
      `INSERT INTO orders
       (
         user_id,
         total_amount,
         payment_method,
         payment_status,
         order_status,
         shipping_address
       )
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        req.user.id,
        totalAmount,
        payment || "Cash on Delivery",
        "PENDING",
        "PLACED",
        shippingAddress,
      ]
    );

    const orderId = orderResult.insertId;

    // Insert order items
    for (const item of orderItems) {
      await connection.query(
        `INSERT INTO order_items
         (
           order_id,
           product_id,
           product_name,
           product_image,
           quantity,
           price
         )
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          orderId,
          item.productId,
          item.productName,
          item.productImage,
          item.quantity,
          item.price,
        ]
      );
    }

    await connection.commit();

    res.status(201).json({
      success: true,
      message: "Order placed successfully",
      order: {
        id: orderId,
        orderNumber: `SVS${orderId}`,
        total: totalAmount,
      },
    });
  } 
 catch (error) {
  if (connection) {
    try {
      await connection.rollback();
    } catch (rollbackError) {
      console.error("Rollback error:", rollbackError.message);
    }
  }

  console.error("========== PLACE ORDER ERROR ==========");
  console.error("Message:", error.message);
  console.error("Code:", error.code);
  console.error("SQL Message:", error.sqlMessage);
  console.error("SQL:", error.sql);
  console.error("========================================");

  res.status(500).json({
    success: false,
    message: error.sqlMessage || error.message || "Unable to place order",
  });
}
  finally {
    if (connection) {
      connection.release();
    }
  }
});

export default router;
