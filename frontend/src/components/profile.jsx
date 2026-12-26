
import React, { useEffect, useState } from "react";
import {
  UserRound,
  Mail,
  Phone,
  MapPin,
  Save,
  LogOut,
  ArrowLeft,
  ShieldCheck,
  Package,
  Heart,
  ShoppingBag,
  ChevronRight,
  Calendar,
  CreditCard,
  RefreshCw,
} from "lucide-react";

import Wishlist from "../components/wishlist";
import "./profile.css";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000";

const money = (amount) =>
  "₹" + Number(amount || 0).toLocaleString("en-IN");

const formatDate = (date) => {
  if (!date) return "Date unavailable";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Date unavailable";
  }

  return parsedDate.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

function Profile({
  onBack,
  onLogout,
  products = [],
  onWishlistChange,
}) {
  const [user, setUser] = useState({});
  const [activeTab, setActiveTab] = useState("personal");

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
  });

  const [wishlistItems, setWishlistItems] = useState([]);
  const [orders, setOrders] = useState([]);

  const [loading, setLoading] = useState(true);
  const [wishlistLoading, setWishlistLoading] = useState(false);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const token = sessionStorage.getItem("token");

  // =====================================
  // FETCH PROFILE
  // =====================================

  useEffect(() => {
    const fetchProfile = async () => {
      const storedUser = JSON.parse(
        sessionStorage.getItem("user") || "{}"
      );

      if (!token) {
        setError("Please login to view your profile.");
        setLoading(false);
        return;
      }

      setUser(storedUser);

      try {
        const response = await fetch(
          `${API_URL}/api/auth/profile`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Unable to load profile"
          );
        }

        const profile = data.user || storedUser;

        setUser(profile);

        setFormData({
          name: profile.name || "",
          email: profile.email || "",
          phone: profile.phone || "",
          address: profile.address || "",
        });
      } catch (err) {
        setError(err.message);

        setFormData({
          name: storedUser.name || "",
          email: storedUser.email || "",
          phone: storedUser.phone || "",
          address: storedUser.address || "",
        });
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  // =====================================
  // FETCH ORDERS
  // =====================================

  useEffect(() => {
    if (activeTab !== "orders" || !token) return;

    let isMounted = true;

    const fetchOrders = async () => {
      setOrdersLoading(true);
      setError("");

      try {
        const response = await fetch(
          `${API_URL}/api/orders`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Unable to load your orders"
          );
        }

        if (isMounted) {
          setOrders(data.orders || []);
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message);
        }
      } finally {
        if (isMounted) {
          setOrdersLoading(false);
        }
      }
    };

    fetchOrders();

    return () => {
      isMounted = false;
    };
  }, [activeTab, token]);

  // =====================================
  // FETCH WISHLIST
  // =====================================

  useEffect(() => {
    if (activeTab !== "wishlist" || !token) return;

    let isMounted = true;

    const fetchWishlist = async () => {
      setWishlistLoading(true);
      setError("");

      try {
        const response = await fetch(
          `${API_URL}/api/wishlist`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Unable to load wishlist"
          );
        }

        const formattedItems = (data.items || []).map(
          (item) => {
            const localProduct =
              item.product_source === "local"
                ? products.find(
                    (product) =>
                      Number(product.id) ===
                      Number(item.product_id)
                  )
                : null;

            const databaseFields = Object.fromEntries(
              Object.entries(item).filter(
                ([, value]) => value !== null
              )
            );

            return {
              ...(localProduct || {}),
              ...databaseFields,
              id: Number(item.product_id),
              source: item.product_source,
              oldPrice:
                item.original_price ??
                localProduct?.oldPrice ??
                0,
            };
          }
        );

        if (isMounted) {
          setWishlistItems(formattedItems);
          onWishlistChange?.(formattedItems);
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message);
        }
      } finally {
        if (isMounted) {
          setWishlistLoading(false);
        }
      }
    };

    fetchWishlist();

    return () => {
      isMounted = false;
    };
  }, [activeTab, token, products, onWishlistChange]);

  // =====================================
  // FORM CHANGE
  // =====================================

  const handleChange = (e) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  // =====================================
  // SAVE PROFILE
  // =====================================

  const handleSave = async (e) => {
    e.preventDefault();

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `${API_URL}/api/auth/profile`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(formData),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Profile update failed"
        );
      }

      const updatedUser = data.user || {
        ...user,
        ...formData,
      };

      setUser(updatedUser);

      sessionStorage.setItem(
        "user",
        JSON.stringify(updatedUser)
      );

      setMessage("Profile updated successfully!");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  // =====================================
  // REMOVE WISHLIST ITEM
  // =====================================

  const handleRemoveWishlist = async (product) => {
    const productId = product.id;
    const productSource = product.source || "database";

    try {
      const response = await fetch(
        `${API_URL}/api/wishlist/${productId}?source=${productSource}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to remove product"
        );
      }

      setWishlistItems((prev) =>
        prev.filter(
          (item) =>
            !(
              Number(item.id) === Number(productId) &&
              item.source === productSource
            )
        )
      );

      onWishlistChange?.((prev) =>
        (Array.isArray(prev) ? prev : []).filter(
          (item) =>
            !(
              Number(item.id) === Number(productId) &&
              item.source === productSource
            )
        )
      );

      setMessage("Product removed from wishlist.");
      setError("");
    } catch (err) {
      setError(err.message);
    }
  };

  // =====================================
  // ADD TO CART
  // =====================================

  const handleAddToWishlistCart = () => {
    setError("Cart integration will be connected next.");
  };

  // =====================================
  // LOGOUT
  // =====================================

  const handleLogout = () => {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");
    onLogout?.();
  };

  // =====================================
  // PROFILE NAVIGATION
  // =====================================

  const navigation = [
    {
      heading: "MY ACCOUNT",
      items: [
        {
          id: "personal",
          label: "Personal Information",
          icon: UserRound,
        },
        {
          id: "addresses",
          label: "Manage Addresses",
          icon: MapPin,
        },
      ],
    },
    {
      heading: "MY ACTIVITY",
      items: [
        {
          id: "orders",
          label: "My Orders",
          icon: Package,
        },
        {
          id: "wishlist",
          label: "My Wishlist",
          icon: Heart,
        },
      ],
    },
  ];

  // =====================================
  // LOADING
  // =====================================

  if (loading) {
    return (
      <div className="profile-loading">
        Loading your account...
      </div>
    );
  }

  if (!token) {
    return (
      <div className="profile-loading">
        <div>
          <h3>Please login to continue</h3>

          <button
            className="profile-save"
            onClick={onBack}
          >
            Back to Store
          </button>
        </div>
      </div>
    );
  }

  // =====================================
  // MAIN PROFILE UI
  // =====================================

  return (
    <div className="profile-page">
      <div className="profile-container">

        <button
          className="profile-back"
          onClick={onBack}
        >
          <ArrowLeft size={17} />
          Back to Store
        </button>

        <div className="profile-dashboard">

          {/* LEFT SIDEBAR */}

          <aside className="profile-sidebar">

            <div className="profile-user-summary">
              <div className="profile-avatar">
                <UserRound size={28} />
              </div>

              <div>
                <p>Hello,</p>
                <h3>{user.name || "Customer"}</h3>
              </div>
            </div>

            {navigation.map((section) => (
              <div
                className="profile-nav-section"
                key={section.heading}
              >
                <div className="profile-nav-heading">
                  {section.heading}
                </div>

                {section.items.map((item) => {
                  const Icon = item.icon;

                  return (
                    <button
                      key={item.id}
                      className={`profile-nav-btn ${
                        activeTab === item.id ? "active" : ""
                      }`}
                      onClick={() => {
                        setActiveTab(item.id);
                        setMessage("");
                        setError("");
                      }}
                    >
                      <Icon size={19} />
                      {item.label}
                      <ChevronRight size={15} />
                    </button>
                  );
                })}

                <div className="profile-nav-divider" />
              </div>
            ))}

            <button
              className="profile-nav-btn"
              onClick={handleLogout}
            >
              <LogOut size={19} />
              Logout
            </button>

          </aside>

          {/* RIGHT CONTENT */}

          <main className="profile-content">

            {error && (
              <div className="profile-error">
                {error}
              </div>
            )}

            {message && (
              <div className="profile-success">
                {message}
              </div>
            )}

            {/* PERSONAL INFORMATION */}

            {activeTab === "personal" && (
              <>
                <div className="profile-content-header">
                  <div>
                    <h1>Personal Information</h1>
                    <p>Manage your account details</p>
                  </div>
                </div>

                <div className="profile-photo-section">
                  <div className="profile-photo">
                    <UserRound size={38} />
                  </div>

                  <div>
                    <h3>{user.name || "Customer"}</h3>
                    <p>Profile information</p>
                  </div>
                </div>

                <form onSubmit={handleSave}>
                  <div className="profile-form-grid">

                    <div className="profile-field">
                      <label>
                        <UserRound size={16} />
                        Full Name
                      </label>

                      <input
                        name="name"
                        value={formData.name}
                        onChange={handleChange}
                        required
                      />
                    </div>

                    <div className="profile-field">
                      <label>
                        <Mail size={16} />
                        Email Address
                      </label>

                      <input
                        type="email"
                        name="email"
                        value={formData.email}
                        readOnly
                      />
                    </div>

                    <div className="profile-field">
                      <label>
                        <Phone size={16} />
                        Phone Number
                      </label>

                      <input
                        name="phone"
                        value={formData.phone}
                        onChange={handleChange}
                        placeholder="Enter phone number"
                      />
                    </div>

                    <div className="profile-field">
                      <label>
                        <MapPin size={16} />
                        Address
                      </label>

                      <textarea
                        name="address"
                        value={formData.address}
                        onChange={handleChange}
                        placeholder="Enter your address"
                        rows="3"
                      />
                    </div>

                  </div>

                  <button
                    className="profile-save"
                    type="submit"
                    disabled={saving}
                  >
                    <Save size={17} />
                    {saving ? "SAVING..." : "SAVE CHANGES"}
                  </button>
                </form>

                <div className="profile-security">
                  <ShieldCheck size={17} />
                  Your account information is protected.
                </div>
              </>
            )}

            {/* MY ORDERS */}

            {activeTab === "orders" && (
              <>
                <div className="profile-content-header">
                  <div>
                    <h1>My Orders</h1>
                    <p>
                      View and track your purchases
                    </p>
                  </div>

                  <Package size={26} color="#8A1725" />
                </div>

                {ordersLoading ? (
                  <div className="profile-loading">
                    Loading your orders...
                  </div>
                ) : orders.length === 0 ? (
                  <div className="profile-empty">
                    <ShoppingBag size={48} />

                    <h3>No orders yet</h3>

                    <p>
                      Your saree purchases will appear here
                      once you place an order.
                    </p>

                    <button
                      className="profile-save"
                      onClick={onBack}
                    >
                      Continue Shopping
                    </button>
                  </div>
                ) : (
                  <div className="my-orders-list">
                    {orders.map((order) => (
                      <div
                        className="my-order-card"
                        key={order.id}
                      >
                        <div className="my-order-header">
                          <div>
                            <span className="my-order-label">
                              ORDER ID
                            </span>

                            <strong>
                              SVS{order.id}
                            </strong>
                          </div>

                          <span className="my-order-status">
                            {order.order_status || "PLACED"}
                          </span>
                        </div>

                        <div className="my-order-info">
                          <span>
                            <Calendar size={15} />
                            {formatDate(order.created_at)}
                          </span>

                          <span>
                            <CreditCard size={15} />
                            {order.payment_method || "Cash on Delivery"}
                          </span>
                        </div>

                        <div className="my-order-products">
                          {(order.items || []).map((item) => (
                            <div
                              className="my-order-product"
                              key={item.id}
                            >
                              <div className="my-order-image">
                                {item.product_image ? (
                                  <img
                                    src={item.product_image}
                                    alt={item.product_name}
                                    onError={(e) => {
                                      e.currentTarget.style.display = "none";
                                    }}
                                  />
                                ) : (
                                  <ShoppingBag size={25} />
                                )}
                              </div>

                              <div className="my-order-product-details">
                                <h4>
                                  {item.product_name}
                                </h4>

                                <p>
                                  Qty: {item.quantity}
                                </p>

                                <strong>
                                  {money(
                                    Number(item.price) *
                                    Number(item.quantity)
                                  )}
                                </strong>
                              </div>
                            </div>
                          ))}
                        </div>

                        <div className="my-order-footer">
                          <div>
                            <span>Payment Status</span>
                            <strong>
                              {order.payment_status || "PENDING"}
                            </strong>
                          </div>

                          <div className="my-order-total">
                            <span>Order Total</span>
                            <strong>
                              {money(order.total_amount)}
                            </strong>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}

            {/* MY WISHLIST */}

            {activeTab === "wishlist" && (
              <>
                <div className="profile-content-header">
                  <div>
                    <h1>My Wishlist</h1>
                    <p>
                      Your favourite sarees saved in one place
                    </p>
                  </div>

                  <Heart size={26} color="#8A1725" />
                </div>

                {wishlistLoading ? (
                  <div className="profile-loading">
                    Loading wishlist...
                  </div>
                ) : (
                  <Wishlist
                    items={wishlistItems}
                    onRemove={handleRemoveWishlist}
                    onAddToCart={handleAddToWishlistCart}
                    onContinueShopping={onBack}
                    onProductClick={() => {}}
                  />
                )}
              </>
            )}

            {/* ADDRESSES */}

            {activeTab === "addresses" && (
              <>
                <div className="profile-content-header">
                  <div>
                    <h1>Manage Addresses</h1>
                    <p>Manage your delivery addresses</p>
                  </div>

                  <MapPin size={26} color="#8A1725" />
                </div>

                <div className="profile-empty">
                  <MapPin size={48} />

                  <h3>Manage your addresses</h3>

                  <p>
                    Address management will be connected
                    to your customer account next.
                  </p>
                </div>
              </>
            )}

          </main>
        </div>
      </div>
    </div>
  );
}

export default Profile;
