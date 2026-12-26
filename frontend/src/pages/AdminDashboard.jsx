
import React, { useEffect, useState } from "react";
import {
  LayoutDashboard,
  Package,
  Clock,
  Truck,
  CheckCircle,
  RefreshCw,
  Search,
  LogOut,
  ShoppingBag,
  IndianRupee,
  Plus,
  Pencil,
  Trash2,
  X,
  Image,
  Boxes,
  Tags,
  Layers,
} from "lucide-react";

import "./AdminDashboard.css";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000";

const STATUSES = [
  "PLACED",
  "CONFIRMED",
  "SHIPPED",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "CANCELLED",
];

const EMPTY_PRODUCT = {
  name: "",
  description: "",
  price: "",
  original_price: "",
  category: "",
  category_id: "",
  collections: [],
  image: "",
  stock: 0,
};

const formatStatus = (status = "") =>
  status.replaceAll("_", " ");

const formatDate = (date) =>
  new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

const formatPrice = (price) =>
  Number(price || 0).toLocaleString("en-IN");

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState("dashboard");

  // Orders
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [orderSearch, setOrderSearch] = useState("");

  // Products
  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(false);
  const [productSearch, setProductSearch] = useState("");
  const [showProductForm, setShowProductForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [productForm, setProductForm] = useState(EMPTY_PRODUCT);
  const [savingProduct, setSavingProduct] = useState(false);
const [selectedImages, setSelectedImages] = useState([]);
const [existingImages, setExistingImages] = useState([]);
  // Categories
  const [categories, setCategories] = useState([]);
  const [categoriesLoading, setCategoriesLoading] = useState(false);
  const [categorySearch, setCategorySearch] = useState("");
  const [showCategoryForm, setShowCategoryForm] = useState(false);
  const [editingCategoryId, setEditingCategoryId] = useState(null);
  const [categoryForm, setCategoryForm] = useState({
    name: "",
  });
  const [savingCategory, setSavingCategory] = useState(false);

  // Collections
  const [collections, setCollections] = useState([]);
  const [collectionsLoading, setCollectionsLoading] = useState(false);
  const [collectionSearch, setCollectionSearch] = useState("");
  const [showCollectionForm, setShowCollectionForm] = useState(false);
  const [editingCollectionId, setEditingCollectionId] = useState(null);
  const [collectionForm, setCollectionForm] = useState({
    name: "",
    description: "",
  });
  const [savingCollection, setSavingCollection] = useState(false);

  // Common
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const token = sessionStorage.getItem("token");

  const authHeaders = {
    Authorization: `Bearer ${token}`,
  };

  // =====================================
  // FETCH ORDERS
  // =====================================

  const fetchOrders = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        `${API_URL}/api/orders/admin/all`,
        {
          headers: authHeaders,
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to fetch orders");
      }

      setOrders(data.orders || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // =====================================
  // FETCH PRODUCTS
  // =====================================

  const fetchProducts = async () => {
    try {
      setProductsLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/api/products`);
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to fetch products");
      }

      setProducts(data.products || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setProductsLoading(false);
    }
  };

  // =====================================
  // FETCH CATEGORIES
  // =====================================

  const fetchCategories = async () => {
    try {
      setCategoriesLoading(true);

      const response = await fetch(`${API_URL}/api/categories`);
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to fetch categories");
      }

      setCategories(data.categories || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setCategoriesLoading(false);
    }
  };

  // =====================================
  // FETCH COLLECTIONS
  // =====================================

  const fetchCollections = async () => {
    try {
      setCollectionsLoading(true);

      const response = await fetch(`${API_URL}/api/collections`);
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to fetch collections");
      }

      setCollections(data.collections || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setCollectionsLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
    fetchProducts();
    fetchCategories();
    fetchCollections();
  }, []);

  // =====================================
  // UPDATE ORDER STATUS
  // =====================================

  const updateStatus = async (orderId, status) => {
    try {
      setUpdatingId(orderId);
      setError("");

      const response = await fetch(
        `${API_URL}/api/orders/${orderId}/status`,
        {
          method: "PATCH",
          headers: {
            ...authHeaders,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ status }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Status update failed");
      }

      setOrders((previous) =>
        previous.map((order) =>
          order.id === orderId
            ? { ...order, order_status: status }
            : order
        )
      );

      setSuccess("Order status updated successfully.");
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  // =====================================
  // PRODUCT FORM
  // =====================================

  const handleProductChange = (e) => {
    const { name, value } = e.target;

    setProductForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleImageSelect = (e) => {
  const files = Array.from(e.target.files || []);

  const remainingSlots = 10 - existingImages.length - selectedImages.length;

  if (files.length > remainingSlots) {
    setError(`You can upload a maximum of 10 images. ${remainingSlots} slots remaining.`);
    e.target.value = "";
    return;
  }

  const validFiles = [];

  for (const file of files) {
    if (!file.type.startsWith("image/")) {
      setError("Please select image files only.");
      continue;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError(`${file.name} exceeds the 5 MB limit.`);
      continue;
    }

    validFiles.push({
      file,
      preview: URL.createObjectURL(file),
    });
  }

  setSelectedImages((previous) => [...previous, ...validFiles]);
  e.target.value = "";
};

const removeSelectedImage = (index) => {
  setSelectedImages((previous) => {
    const updated = [...previous];
    URL.revokeObjectURL(updated[index].preview);
    updated.splice(index, 1);
    return updated;
  });
};

const clearSelectedImages = () => {
  selectedImages.forEach((item) => URL.revokeObjectURL(item.preview));
  setSelectedImages([]);
};
  const handleProductCollectionChange = (collectionId) => {
    setProductForm((previous) => {
      const selected = previous.collections || [];

      const updated = selected.includes(collectionId)
        ? selected.filter((id) => id !== collectionId)
        : [...selected, collectionId];

      return {
        ...previous,
        collections: updated,
      };
    });
  };

const openAddProduct = () => {
  clearSelectedImages();
  setExistingImages([]);
  setEditingId(null);
  setProductForm(EMPTY_PRODUCT);
  setShowProductForm(true);
  setError("");
  setSuccess("");
};
  const openEditProduct = (product) => {
  clearSelectedImages();

  setEditingId(product.id);

  setExistingImages(
    product.images?.length
      ? product.images.map((item) =>
          typeof item === "string" ? item : item.url
        )
      : product.image
      ? [product.image]
      : []
  );

  setProductForm({
    name: product.name || "",
    description: product.description || "",
    price: product.price ?? "",
    original_price: product.original_price ?? "",
    category: product.category || "",
    category_id: String(product.category_id || ""),
    collections: (product.collection_ids || []).map(String),
    image: product.image || "",
    stock: product.stock ?? 0,
  });

  setShowProductForm(true);
  setError("");
  setSuccess("");
};

const closeProductForm = () => {
  clearSelectedImages();
  setExistingImages([]);
  setShowProductForm(false);
  setEditingId(null);
  setProductForm(EMPTY_PRODUCT);
};

  // =====================================
  // SAVE PRODUCT
  // =====================================

 const handleSaveProduct = async (e) => {
  e.preventDefault();

  try {
    setSavingProduct(true);
    setError("");
    setSuccess("");

    if (!productForm.name.trim()) {
      throw new Error("Please enter product name.");
    }

    if (!productForm.category_id) {
      throw new Error("Please select product category.");
    }

    if (productForm.price === "" || Number(productForm.price) <= 0) {
      throw new Error("Please enter a valid selling price.");
    }

    if (
      productForm.original_price !== "" &&
      Number(productForm.original_price) < 0
    ) {
      throw new Error("Original price cannot be negative.");
    }

    if (
      productForm.stock === "" ||
      !Number.isInteger(Number(productForm.stock)) ||
      Number(productForm.stock) < 0
    ) {
      throw new Error("Please enter a valid stock quantity.");
    }

    if (existingImages.length + selectedImages.length > 10) {
      throw new Error("Maximum 10 images are allowed.");
    }

    const selectedCategory = categories.find(
      (category) =>
        String(category.id) === String(productForm.category_id)
    );

    if (!selectedCategory) {
      throw new Error("Selected category is not available.");
    }

    const formData = new FormData();

    formData.append("name", productForm.name.trim());
    formData.append("description", productForm.description.trim());
    formData.append("price", Number(productForm.price));

    formData.append(
      "original_price",
      productForm.original_price === ""
        ? ""
        : Number(productForm.original_price)
    );

    formData.append("category", selectedCategory.name);
    formData.append("category_id", Number(selectedCategory.id));
    formData.append(
      "collections",
      JSON.stringify(productForm.collections.map(Number))
    );
    formData.append("stock", Number(productForm.stock));
    formData.append("image", productForm.image || "");

    selectedImages.forEach((item) => {
      formData.append("images", item.file);
    });

    const isEditing = Boolean(editingId);

    const url = isEditing
      ? `${API_URL}/api/products/${editingId}`
      : `${API_URL}/api/products`;

    const response = await fetch(url, {
      method: isEditing ? "PUT" : "POST",
      headers: authHeaders,
      body: formData,
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Unable to save product.");
    }

    closeProductForm();

    await fetchProducts();

    setSuccess(
      isEditing
        ? "Product updated successfully!"
        : "Product added successfully!"
    );
  } catch (err) {
    setError(err.message);
  } finally {
    setSavingProduct(false);
  }
};

  // =====================================
  // DELETE PRODUCT
  // =====================================

  const handleDeleteProduct = async (product) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${product.name}"?`
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      const response = await fetch(
        `${API_URL}/api/products/${product.id}`,
        {
          method: "DELETE",
          headers: authHeaders,
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to delete product.");
      }

      setProducts((previous) =>
        previous.filter((item) => item.id !== product.id)
      );

      await Promise.all([
        fetchCategories(),
        fetchCollections(),
      ]);

      setSuccess("Product deleted successfully!");
    } catch (err) {
      setError(err.message);
    }
  };

  // =====================================
  // CATEGORY FORM
  // =====================================

  const openAddCategory = () => {
    setEditingCategoryId(null);
    setCategoryForm({ name: "" });
    setShowCategoryForm(true);
    setError("");
    setSuccess("");
  };

  const openEditCategory = (category) => {
    setEditingCategoryId(category.id);
    setCategoryForm({ name: category.name });
    setShowCategoryForm(true);
    setError("");
    setSuccess("");
  };

  const closeCategoryForm = () => {
    setShowCategoryForm(false);
    setEditingCategoryId(null);
    setCategoryForm({ name: "" });
  };

  const handleSaveCategory = async (e) => {
    e.preventDefault();

    try {
      setSavingCategory(true);
      setError("");
      setSuccess("");

      if (!categoryForm.name.trim()) {
        throw new Error("Please enter category name.");
      }

      const url = editingCategoryId
        ? `${API_URL}/api/categories/${editingCategoryId}`
        : `${API_URL}/api/categories`;

      const response = await fetch(url, {
        method: editingCategoryId ? "PUT" : "POST",
        headers: {
          ...authHeaders,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: categoryForm.name.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to save category.");
      }

      closeCategoryForm();
      await fetchCategories();

      setSuccess(
        editingCategoryId
          ? "Category updated successfully!"
          : "Category added successfully!"
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingCategory(false);
    }
  };

  const handleDeleteCategory = async (category) => {
    const confirmed = window.confirm(
      `Delete category "${category.name}"? Products will not be deleted.`
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      const response = await fetch(
        `${API_URL}/api/categories/${category.id}`,
        {
          method: "DELETE",
          headers: authHeaders,
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to delete category.");
      }

      await Promise.all([
        fetchCategories(),
        fetchProducts(),
      ]);

      setSuccess("Category deleted successfully!");
    } catch (err) {
      setError(err.message);
    }
  };

  // =====================================
  // COLLECTION FORM
  // =====================================

  const openAddCollection = () => {
    setEditingCollectionId(null);
    setCollectionForm({
      name: "",
      description: "",
    });
    setShowCollectionForm(true);
    setError("");
    setSuccess("");
  };

  const openEditCollection = (collection) => {
    setEditingCollectionId(collection.id);
    setCollectionForm({
      name: collection.name || "",
      description: collection.description || "",
    });
    setShowCollectionForm(true);
    setError("");
    setSuccess("");
  };

  const closeCollectionForm = () => {
    setShowCollectionForm(false);
    setEditingCollectionId(null);
    setCollectionForm({
      name: "",
      description: "",
    });
  };

  const handleSaveCollection = async (e) => {
    e.preventDefault();

    try {
      setSavingCollection(true);
      setError("");
      setSuccess("");

      if (!collectionForm.name.trim()) {
        throw new Error("Please enter collection name.");
      }

      const url = editingCollectionId
        ? `${API_URL}/api/collections/${editingCollectionId}`
        : `${API_URL}/api/collections`;

      const response = await fetch(url, {
        method: editingCollectionId ? "PUT" : "POST",
        headers: {
          ...authHeaders,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: collectionForm.name.trim(),
          description: collectionForm.description.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to save collection.");
      }

      closeCollectionForm();
      await fetchCollections();

      setSuccess(
        editingCollectionId
          ? "Collection updated successfully!"
          : "Collection added successfully!"
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingCollection(false);
    }
  };

  const handleDeleteCollection = async (collection) => {
    const confirmed = window.confirm(
      `Delete collection "${collection.name}"? Product links to this collection will also be removed.`
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      const response = await fetch(
        `${API_URL}/api/collections/${collection.id}`,
        {
          method: "DELETE",
          headers: authHeaders,
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to delete collection.");
      }

      await Promise.all([
        fetchCollections(),
        fetchProducts(),
      ]);

      setSuccess("Collection deleted successfully!");
    } catch (err) {
      setError(err.message);
    }
  };

  // =====================================
  // SEARCH FILTERS
  // =====================================

  const filteredOrders = orders.filter((order) => {
    const searchText = orderSearch.toLowerCase();

    return (
      String(order.id).includes(searchText) ||
      (order.customer_name || "").toLowerCase().includes(searchText) ||
      (order.customer_email || "").toLowerCase().includes(searchText) ||
      (order.customer_phone || "").includes(searchText)
    );
  });

  const filteredProducts = products.filter((product) => {
    const searchText = productSearch.toLowerCase();

    return (
      (product.name || "").toLowerCase().includes(searchText) ||
      (product.category_name || product.category || "")
        .toLowerCase()
        .includes(searchText)
    );
  });

  const filteredCategories = categories.filter((category) =>
    category.name.toLowerCase().includes(categorySearch.toLowerCase())
  );

  const filteredCollections = collections.filter((collection) =>
    collection.name.toLowerCase().includes(collectionSearch.toLowerCase())
  );

  // =====================================
  // DASHBOARD STATS
  // =====================================

  const stats = [
    {
      label: "Total Orders",
      value: orders.length,
      icon: Package,
    },
    {
      label: "Pending",
      value: orders.filter((o) =>
        ["PLACED", "CONFIRMED"].includes(o.order_status)
      ).length,
      icon: Clock,
    },
    {
      label: "Shipped",
      value: orders.filter((o) =>
        ["SHIPPED", "OUT_FOR_DELIVERY"].includes(o.order_status)
      ).length,
      icon: Truck,
    },
    {
      label: "Delivered",
      value: orders.filter((o) => o.order_status === "DELIVERED").length,
      icon: CheckCircle,
    },
  ];

  // =====================================
  // LOGOUT
  // =====================================

  const handleLogout = () => {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");
    window.location.href = "/login";
  };

  // =====================================
  // REFRESH ACTIVE TAB
  // =====================================

  const refreshActiveTab = () => {
    if (activeTab === "products") {
      fetchProducts();
      fetchCategories();
      fetchCollections();
    } else if (activeTab === "categories") {
      fetchCategories();
    } else if (activeTab === "collections") {
      fetchCollections();
    } else {
      fetchOrders();
    }
  };

  const isRefreshing =
    activeTab === "products"
      ? productsLoading
      : activeTab === "categories"
      ? categoriesLoading
      : activeTab === "collections"
      ? collectionsLoading
      : loading;

  return (
    <div className="admin-dashboard">

      {/* SIDEBAR */}

      <aside className="admin-sidebar">

        <div className="admin-brand">
          <ShoppingBag size={28} />
          <div>
            <h2>Sri Vakulamatha</h2>
            <span>Silks Admin</span>
          </div>
        </div>

        <nav>
          <div
            className={`admin-nav-item ${
              activeTab === "dashboard" ? "active" : ""
            }`}
            onClick={() => {
              setActiveTab("dashboard");
              setError("");
              setSuccess("");
            }}
          >
            <LayoutDashboard size={19} />
            Dashboard
          </div>

          <div
            className={`admin-nav-item ${
              activeTab === "orders" ? "active" : ""
            }`}
            onClick={() => {
              setActiveTab("orders");
              setError("");
              setSuccess("");
            }}
          >
            <Package size={19} />
            Orders
          </div>

          <div
            className={`admin-nav-item ${
              activeTab === "products" ? "active" : ""
            }`}
            onClick={() => {
              setActiveTab("products");
              setError("");
              setSuccess("");
            }}
          >
            <Boxes size={19} />
            Products
          </div>

          <div
            className={`admin-nav-item ${
              activeTab === "categories" ? "active" : ""
            }`}
            onClick={() => {
              setActiveTab("categories");
              setError("");
              setSuccess("");
            }}
          >
            <Tags size={19} />
            Categories
          </div>

          <div
            className={`admin-nav-item ${
              activeTab === "collections" ? "active" : ""
            }`}
            onClick={() => {
              setActiveTab("collections");
              setError("");
              setSuccess("");
            }}
          >
            <Layers size={19} />
            Collections
          </div>
        </nav>

        <button className="admin-logout" onClick={handleLogout}>
          <LogOut size={18} />
          Logout
        </button>

      </aside>

      {/* MAIN CONTENT */}

      <main className="admin-main">

        <header className="admin-header">
          <div>
            <span>WELCOME BACK</span>

            <h1>
              {activeTab === "dashboard"
                ? "Admin Dashboard"
                : activeTab === "orders"
                ? "Customer Orders"
                : activeTab === "products"
                ? "Product Management"
                : activeTab === "categories"
                ? "Category Management"
                : "Collection Management"}
            </h1>
          </div>

          <button
            className="admin-refresh"
            onClick={refreshActiveTab}
            disabled={isRefreshing}
          >
            <RefreshCw size={17} />
            Refresh
          </button>
        </header>

        {/* MESSAGES */}

        {error && <div className="admin-error">{error}</div>}
        {success && <div className="admin-success">{success}</div>}

        {/* DASHBOARD */}

        {activeTab === "dashboard" && (
          <>
            <section className="admin-stats">
              {stats.map((stat) => {
                const Icon = stat.icon;

                return (
                  <div className="admin-stat-card" key={stat.label}>
                    <div className="admin-stat-icon">
                      <Icon size={23} />
                    </div>

                    <div>
                      <span>{stat.label}</span>
                      <h2>{stat.value}</h2>
                    </div>
                  </div>
                );
              })}
            </section>

            <section className="admin-orders-section">
              <div className="admin-orders-heading">
                <div>
                  <h2>Store Overview</h2>
                  <p>Quick summary of your store</p>
                </div>
              </div>

              <div className="admin-overview-grid">
                <div className="admin-overview-card">
                  <Package size={25} />
                  <span>Total Products</span>
                  <h2>{products.length}</h2>
                </div>

                <div className="admin-overview-card">
                  <Boxes size={25} />
                  <span>Total Stock</span>
                  <h2>
                    {products.reduce(
                      (total, product) =>
                        total + Number(product.stock || 0),
                      0
                    )}
                  </h2>
                </div>

                <div className="admin-overview-card">
                  <IndianRupee size={25} />
                  <span>Delivered Orders</span>
                  <h2>{stats[3].value}</h2>
                </div>

                <div className="admin-overview-card">
                  <Tags size={25} />
                  <span>Categories</span>
                  <h2>{categories.length}</h2>
                </div>

                <div className="admin-overview-card">
                  <Layers size={25} />
                  <span>Collections</span>
                  <h2>{collections.length}</h2>
                </div>
              </div>

              <button
                className="admin-primary-btn"
                onClick={() => setActiveTab("products")}
              >
                <Plus size={18} />
                Manage Products
              </button>
            </section>
          </>
        )}

        {/* ORDERS */}

        {activeTab === "orders" && (
          <section className="admin-orders-section">

            <div className="admin-orders-heading">
              <div>
                <h2>Customer Orders</h2>
                <p>Manage and track customer purchases</p>
              </div>

              <div className="admin-search">
                <Search size={18} />
                <input
                  type="text"
                  placeholder="Search orders or customers..."
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                />
              </div>
            </div>

            {loading ? (
              <div className="admin-empty">Loading orders...</div>
            ) : filteredOrders.length === 0 ? (
              <div className="admin-empty">
                <Package size={40} />
                <h3>No orders found</h3>
              </div>
            ) : (
              <div className="admin-table-wrapper">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Order</th>
                      <th>Customer</th>
                      <th>Products</th>
                      <th>Date</th>
                      <th>Total</th>
                      <th>Payment</th>
                      <th>Status</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredOrders.map((order) => (
                      <tr key={order.id}>
                        <td>
                          <strong>SVS{order.id}</strong>
                        </td>

                        <td>
                          <div className="admin-customer">
                            <strong>{order.customer_name}</strong>
                            <span>{order.customer_email}</span>
                            <span>{order.customer_phone}</span>
                          </div>
                        </td>

                        <td>
                          <div className="admin-products">
                            {order.items?.map((item) => (
                              <div key={item.id}>
                                {item.product_name} × {item.quantity}
                              </div>
                            ))}
                          </div>
                        </td>

                        <td>{formatDate(order.created_at)}</td>

                        <td>
                          <strong>
                            ₹{formatPrice(order.total_amount)}
                          </strong>
                        </td>

                        <td>
                          <div className="admin-payment">
                            <span>{order.payment_method || "COD"}</span>
                            <small>{order.payment_status}</small>
                          </div>
                        </td>

                        <td>
                          <select
                            className="admin-status-select"
                            value={order.order_status}
                            disabled={updatingId === order.id}
                            onChange={(e) =>
                              updateStatus(order.id, e.target.value)
                            }
                          >
                            {STATUSES.map((status) => (
                              <option key={status} value={status}>
                                {formatStatus(status)}
                              </option>
                            ))}
                          </select>

                          {updatingId === order.id && (
                            <small>Updating...</small>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

          </section>
        )}

        {/* PRODUCTS */}

        {activeTab === "products" && (
          <section className="admin-orders-section">

            <div className="admin-products-heading">
              <div>
                <h2>All Products ({products.length})</h2>
                <p>Add and manage your saree collection</p>
              </div>

              <button
                className="admin-primary-btn"
                onClick={openAddProduct}
              >
                <Plus size={18} />
                Add New Product
              </button>
            </div>

            <div className="admin-products-toolbar">
              <div className="admin-search">
                <Search size={18} />
                <input
                  type="text"
                  placeholder="Search product or category..."
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                />
              </div>

              <span>{filteredProducts.length} products found</span>
            </div>

            {productsLoading ? (
              <div className="admin-empty">Loading products...</div>
            ) : filteredProducts.length === 0 ? (
              <div className="admin-empty">
                <Package size={42} />
                <h3>No products found</h3>
                <p>Add your first saree product.</p>
              </div>
            ) : (
              <div className="admin-product-grid">
                {filteredProducts.map((product) => (
                  <div className="admin-product-card" key={product.id}>

                    <div className="admin-product-image">
                      {product.image ? (
                        <img
                          src={product.image}
                          alt={product.name}
                          onError={(e) => {
                            e.currentTarget.style.display = "none";
                          }}
                        />
                      ) : (
                        <div className="admin-image-placeholder">
                          <Image size={35} />
                          <span>No Image</span>
                        </div>
                      )}

                      <span className="admin-product-stock">
                        Stock: {product.stock ?? 0}
                      </span>
                    </div>

                    <div className="admin-product-details">
                      <span className="admin-product-category">
                        {product.category_name || product.category}
                      </span>

                      <h3>{product.name}</h3>

                      <p className="admin-product-description">
                        {product.description || "No description available"}
                      </p>

                      <div className="admin-product-prices">
                        <strong>
                          ₹{formatPrice(product.price)}
                        </strong>

                        {product.original_price && (
                          <del>
                            ₹{formatPrice(product.original_price)}
                          </del>
                        )}
                      </div>

                      {product.collections?.length > 0 && (
                        <div className="admin-product-collections">
                          {product.collections.map((name) => (
                            <span key={name}>{name}</span>
                          ))}
                        </div>
                      )}

                      <div className="admin-product-actions">
                        <button
                          className="admin-edit-btn"
                          onClick={() => openEditProduct(product)}
                        >
                          <Pencil size={16} />
                          Edit
                        </button>

                        <button
                          className="admin-delete-btn"
                          onClick={() => handleDeleteProduct(product)}
                        >
                          <Trash2 size={16} />
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

          </section>
        )}

        {/* CATEGORIES */}

        {activeTab === "categories" && (
          <section className="admin-orders-section">

            <div className="admin-products-heading">
              <div>
                <h2>Categories ({categories.length})</h2>
                <p>Manage saree product categories</p>
              </div>

              <button
                className="admin-primary-btn"
                onClick={openAddCategory}
              >
                <Plus size={18} />
                Add Category
              </button>
            </div>

            <div className="admin-products-toolbar">
              <div className="admin-search">
                <Search size={18} />
                <input
                  type="text"
                  placeholder="Search categories..."
                  value={categorySearch}
                  onChange={(e) => setCategorySearch(e.target.value)}
                />
              </div>

              <span>{filteredCategories.length} categories found</span>
            </div>

            {categoriesLoading ? (
              <div className="admin-empty">Loading categories...</div>
            ) : filteredCategories.length === 0 ? (
              <div className="admin-empty">
                <Tags size={42} />
                <h3>No categories found</h3>
              </div>
            ) : (
              <div className="admin-management-list">
                {filteredCategories.map((category) => (
                  <div className="admin-management-card" key={category.id}>
                    <div className="admin-management-info">
                      <div className="admin-management-icon">
                        <Tags size={22} />
                      </div>

                      <div>
                        <h3>{category.name}</h3>
                        <span>
                          {category.product_count || 0} products
                        </span>
                      </div>
                    </div>

                    <div className="admin-product-actions">
                      <button
                        className="admin-edit-btn"
                        onClick={() => openEditCategory(category)}
                      >
                        <Pencil size={16} />
                        Edit
                      </button>

                      <button
                        className="admin-delete-btn"
                        onClick={() => handleDeleteCategory(category)}
                      >
                        <Trash2 size={16} />
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

          </section>
        )}

        {/* COLLECTIONS */}

        {activeTab === "collections" && (
          <section className="admin-orders-section">

            <div className="admin-products-heading">
              <div>
                <h2>Collections ({collections.length})</h2>
                <p>Manage product collections and groups</p>
              </div>

              <button
                className="admin-primary-btn"
                onClick={openAddCollection}
              >
                <Plus size={18} />
                Add Collection
              </button>
            </div>

            <div className="admin-products-toolbar">
              <div className="admin-search">
                <Search size={18} />
                <input
                  type="text"
                  placeholder="Search collections..."
                  value={collectionSearch}
                  onChange={(e) => setCollectionSearch(e.target.value)}
                />
              </div>

              <span>{filteredCollections.length} collections found</span>
            </div>

            {collectionsLoading ? (
              <div className="admin-empty">Loading collections...</div>
            ) : filteredCollections.length === 0 ? (
              <div className="admin-empty">
                <Layers size={42} />
                <h3>No collections found</h3>
              </div>
            ) : (
              <div className="admin-management-list">
                {filteredCollections.map((collection) => (
                  <div className="admin-management-card" key={collection.id}>
                    <div className="admin-management-info">
                      <div className="admin-management-icon">
                        <Layers size={22} />
                      </div>

                      <div>
                        <h3>{collection.name}</h3>
                        <p>
                          {collection.description || "No description"}
                        </p>
                        <span>
                          {collection.product_count || 0} products
                        </span>
                      </div>
                    </div>

                    <div className="admin-product-actions">
                      <button
                        className="admin-edit-btn"
                        onClick={() => openEditCollection(collection)}
                      >
                        <Pencil size={16} />
                        Edit
                      </button>

                      <button
                        className="admin-delete-btn"
                        onClick={() => handleDeleteCollection(collection)}
                      >
                        <Trash2 size={16} />
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

          </section>
        )}

      </main>

      {/* PRODUCT MODAL */}

      {showProductForm && (
        <div className="admin-modal-overlay">
          <div className="admin-product-modal">

            <div className="admin-modal-header">
              <div>
                <h2>
                  {editingId ? "Edit Product" : "Add New Product"}
                </h2>
                <p>Enter your saree product details</p>
              </div>

              <button
                type="button"
                className="admin-modal-close"
                onClick={closeProductForm}
              >
                <X size={22} />
              </button>
            </div>

            <form
              className="admin-product-form"
              onSubmit={handleSaveProduct}
            >
              <div className="admin-form-group">
                <label>Product Name *</label>
                <input
                  type="text"
                  name="name"
                  value={productForm.name}
                  onChange={handleProductChange}
                  placeholder="Enter saree name"
                  required
                />
              </div>

              <div className="admin-form-group">
                <label>Category *</label>
                <select
                  name="category_id"
                  value={productForm.category_id}
                  onChange={(e) => {
                    const selected = categories.find(
                      (category) =>
                        String(category.id) === e.target.value
                    );

                    setProductForm((previous) => ({
                      ...previous,
                      category_id: e.target.value,
                      category: selected?.name || "",
                    }));
                  }}
                  required
                >
                  <option value="">Select category</option>

                  {categories.map((category) => (
                    <option
                      key={category.id}
                      value={category.id}
                    >
                      {category.name}
                    </option>
                  ))}
                </select>

                {categories.length === 0 && (
                  <small>Please add a category first.</small>
                )}
              </div>

              <div className="admin-form-row">
                <div className="admin-form-group">
                  <label>Selling Price (₹) *</label>
                  <input
                    type="number"
                    name="price"
                    min="1"
                    step="0.01"
                    value={productForm.price}
                    onChange={handleProductChange}
                    placeholder="2500"
                    required
                  />
                </div>

                <div className="admin-form-group">
                  <label>Original Price (₹)</label>
                  <input
                    type="number"
                    name="original_price"
                    min="0"
                    step="0.01"
                    value={productForm.original_price}
                    onChange={handleProductChange}
                    placeholder="3500"
                  />
                </div>
              </div>

              <div className="admin-form-group">
                <label>Stock Quantity *</label>
                <input
                  type="number"
                  name="stock"
                  min="0"
                  step="1"
                  value={productForm.stock}
                  onChange={handleProductChange}
                  required
                />
              </div>

              <div className="admin-form-group">
                <label>Collections</label>

                {collections.length === 0 ? (
                  <p>No collections available. Add a collection first.</p>
                ) : (
                  <div className="admin-collection-options">
                    {collections.map((collection) => (
                      <label
                        className="admin-collection-option"
                        key={collection.id}
                      >
                        <input
                          type="checkbox"
                          checked={productForm.collections.includes(
                            String(collection.id)
                          )}
                          onChange={() =>
                            handleProductCollectionChange(
                              String(collection.id)
                            )
                          }
                        />
                        <span>{collection.name}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>

             <div className="admin-form-group">
  <label>Product Images</label>

  <div className="admin-image-upload">
    <input
      type="file"
      id="product-images"
      accept="image/*"
      multiple
      onChange={handleImageSelect}
      disabled={existingImages.length + selectedImages.length >= 10}
    />

    <label htmlFor="product-images" className="admin-image-upload-label">
      <Image size={25} />
      <strong>Choose Files</strong>
      <span>Select multiple product images</span>
      <small>Maximum 10 images · 5 MB per image</small>
    </label>
  </div>

  {(existingImages.length > 0 || selectedImages.length > 0) && (
    <div className="admin-image-gallery">
      {existingImages.map((url, index) => (
        <div className="admin-image-item" key={`existing-${index}`}>
          <img src={url} alt={`Existing product ${index + 1}`} />
          {index === 0 && (
            <span className="admin-main-image-label">Existing image</span>
          )}
        </div>
      ))}

      {selectedImages.map((item, index) => (
        <div className="admin-image-item" key={item.preview}>
          <img src={item.preview} alt={`Selected product ${index + 1}`} />

          <button
            type="button"
            className="admin-image-remove"
            onClick={() => removeSelectedImage(index)}
            aria-label="Remove image"
          >
            <X size={16} />
          </button>

          {existingImages.length === 0 && index === 0 && (
            <span className="admin-main-image-label">Main image</span>
          )}
        </div>
      ))}
    </div>
  )}

  <small>
    {existingImages.length + selectedImages.length} / 10 images selected
  </small>
</div>

              {productForm.image && (
                <div className="admin-image-preview">
                  <img
                    src={productForm.image}
                    alt="Product preview"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />
                </div>
              )}

              <div className="admin-form-group">
                <label>Description</label>
                <textarea
                  name="description"
                  value={productForm.description}
                  onChange={handleProductChange}
                  placeholder="Describe the saree..."
                  rows="4"
                />
              </div>

              <div className="admin-form-actions">
                <button
                  type="button"
                  className="admin-cancel-btn"
                  onClick={closeProductForm}
                  disabled={savingProduct}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="admin-primary-btn"
                  disabled={savingProduct}
                >
                  {savingProduct
                    ? "Saving..."
                    : editingId
                    ? "Update Product"
                    : "Save Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CATEGORY MODAL */}

      {showCategoryForm && (
        <div className="admin-modal-overlay">
          <div className="admin-product-modal admin-small-modal">

            <div className="admin-modal-header">
              <div>
                <h2>
                  {editingCategoryId ? "Edit Category" : "Add Category"}
                </h2>
                <p>Manage saree categories</p>
              </div>

              <button
                type="button"
                className="admin-modal-close"
                onClick={closeCategoryForm}
              >
                <X size={22} />
              </button>
            </div>

            <form
              className="admin-product-form"
              onSubmit={handleSaveCategory}
            >
              <div className="admin-form-group">
                <label>Category Name *</label>
                <input
                  type="text"
                  value={categoryForm.name}
                  onChange={(e) =>
                    setCategoryForm({ name: e.target.value })
                  }
                  placeholder="Enter category name"
                  required
                />
              </div>

              <div className="admin-form-actions">
                <button
                  type="button"
                  className="admin-cancel-btn"
                  onClick={closeCategoryForm}
                  disabled={savingCategory}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="admin-primary-btn"
                  disabled={savingCategory}
                >
                  {savingCategory
                    ? "Saving..."
                    : editingCategoryId
                    ? "Update Category"
                    : "Save Category"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* COLLECTION MODAL */}

      {showCollectionForm && (
        <div className="admin-modal-overlay">
          <div className="admin-product-modal admin-small-modal">

            <div className="admin-modal-header">
              <div>
                <h2>
                  {editingCollectionId
                    ? "Edit Collection"
                    : "Add Collection"}
                </h2>
                <p>Manage product collections</p>
              </div>

              <button
                type="button"
                className="admin-modal-close"
                onClick={closeCollectionForm}
              >
                <X size={22} />
              </button>
            </div>

            <form
              className="admin-product-form"
              onSubmit={handleSaveCollection}
            >
              <div className="admin-form-group">
                <label>Collection Name *</label>
                <input
                  type="text"
                  value={collectionForm.name}
                  onChange={(e) =>
                    setCollectionForm((previous) => ({
                      ...previous,
                      name: e.target.value,
                    }))
                  }
                  placeholder="Enter collection name"
                  required
                />
              </div>

              <div className="admin-form-group">
                <label>Description</label>
                <textarea
                  value={collectionForm.description}
                  onChange={(e) =>
                    setCollectionForm((previous) => ({
                      ...previous,
                      description: e.target.value,
                    }))
                  }
                  placeholder="Enter collection description"
                  rows="4"
                />
              </div>

              <div className="admin-form-actions">
                <button
                  type="button"
                  className="admin-cancel-btn"
                  onClick={closeCollectionForm}
                  disabled={savingCollection}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="admin-primary-btn"
                  disabled={savingCollection}
                >
                  {savingCollection
                    ? "Saving..."
                    : editingCollectionId
                    ? "Update Collection"
                    : "Save Collection"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default AdminDashboard;
