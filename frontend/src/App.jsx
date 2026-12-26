
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Menu,
  Search,
  ShoppingBag,
  Heart,
  ChevronDown,
  ArrowRight,
  X,
  MapPin,
  Phone,
  Instagram,
  Sparkles,
  SlidersHorizontal,
  Truck,
  ShieldCheck,
  Gift,
  Check,
  ChevronLeft,
  ChevronRight,
  UserRound,
} from "lucide-react";

import CheckoutPage from "./components/checkout";
import OrderSuccess from "./components/orderSuccess";
import CartDrawer from "./components/cartdrawer";
import Wishlist from "./components/wishlist";
import ProductDetails from "./components/productDetail";
import CollectionSlider from "./components/collectionSliders";
import Login from "../src/components/login";
import Signup from "../src/components/signup";
import Profile from "../src/components/profile";
import AdminDashboard from "./pages/AdminDashboard";

// ==========================================
// COLLECTION ID TO NAME MAPPING
// ==========================================

const collectionNames = {
  1: "New Arrivals",
  2: "Best Sellers",
  3: "Bridal Collection",
  4: "Festival Collection",
  5: "Premium Collection",
  6: "Budget-Friendly Collection",
  7: "Wholesale Collection",
};

const formatCollections = (product) => {
  let values =
    product.collection_names ||
    product.collections ||
    [];

  if (typeof values === "string") {
    try {
      values = JSON.parse(values);
    } catch {
      values = [];
    }
  }

  if (!Array.isArray(values)) return [];

  return values
    .map((item) => {
      if (typeof item === "object" && item !== null) {
        return item.name || collectionNames[item.id] || "";
      }

      return collectionNames[item] || collectionNames[Number(item)] || item;
    })
    .filter(Boolean);
};

// ==========================================
// CATEGORIES
// ==========================================

const categories = [
  "All Sarees",
  "Dharmavaram Pattu Sarees",
  "Kanchipuram Pattu Sarees",
  "Elampillai Pattu Sarees",
  "Soft Silk Sarees",
  "Gadwal Sarees",
  "Fancy & Designer Sarees",
  "Cotton Sarees",
  "Trending Kanchi Cotton Sarees",
  "Mangalagiri Sarees",
  "Banarasi Sarees",
];

const shoppingCollections = [
  {
    name: "New Arrivals",
    description: "Discover our latest saree arrivals.",
  },
  {
    name: "Best Sellers",
    description: "Explore customer favourites.",
  },
  {
    name: "Bridal Collection",
    description: "Elegant drapes for your special day.",
  },
  {
    name: "Festival Collection",
    description: "Celebrate every occasion in style.",
  },
  {
    name: "Premium Collection",
    description: "Exceptional sarees for timeless elegance.",
  },
  {
    name: "Budget-Friendly Collection",
    description: "Beautiful sarees at thoughtful prices.",
  },
  {
    name: "Wholesale Collection",
    description: "Explore sarees for bulk purchases.",
  },
];

// ==========================================
// PRICE FORMATTER
// ==========================================

const money = (n) =>
  "₹" + Number(n || 0).toLocaleString("en-IN");

// ==========================================
// APP
// ==========================================

function App() {
  const API_URL =
    import.meta.env.VITE_API_URL || "http://localhost:5000";

  // HOMEPAGE STATES

  const [category, setCategory] = useState("All Sarees");
  const [collection, setCollection] = useState("All Collections");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("featured");

  // CART AND WISHLIST STATES

  const [cart, setCart] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [wishlistLoading, setWishlistLoading] = useState(false);
  const [drawer, setDrawer] = useState("");

  // PRODUCT AND UI STATES

  const [selected, setSelected] = useState(null);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [notice, setNotice] = useState("");

  // CHECKOUT STATES

  const [page, setPage] = useState("home");
  const [placedOrder, setPlacedOrder] = useState(null);
  const [placingOrder, setPlacingOrder] = useState(false);

  // COLLECTION SLIDER

  const collectionSliderRef = useRef(null);
  const [activeCollectionSlide, setActiveCollectionSlide] = useState(0);

  // USER STATE

  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem("user")) || null;
    } catch {
      return null;
    }
  });

  // ==========================================
  // DATABASE PRODUCTS
  // ==========================================

  const [dbProducts, setDbProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(true);

  const fetchProducts = async () => {
    try {
      setProductsLoading(true);

      const response = await fetch(`${API_URL}/api/products`);
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to load products");
      }

      const formattedProducts = (data.products || []).map((product) => {
        const categoryName = product.category || "";

        const images = Array.isArray(product.images)
          ? product.images
              .map((item) =>
                typeof item === "string" ? item : item.url
              )
              .filter(Boolean)
          : [];

        const mainImage = product.image || images[0] || "";

        return {
          id: Number(product.id),
          name: product.name || "",
          category: categoryName,
          collections: formatCollections(product),

          price: Number(product.price || 0),
          oldPrice: Number(
            product.original_price || product.price || 0
          ),

          color: product.color || "Traditional",
          tag: product.tag || "",
          tone: product.tone || "cream",
          fabric: product.fabric || "",
          work: product.work || "",

          image: mainImage,
          images: images.length > 0
            ? images
            : mainImage
              ? [mainImage]
              : [],

          stock: Number(product.stock || 0),
          description: product.description || "",
          source: "local",
        };
      });

      setDbProducts(formattedProducts);
    } catch (error) {
      console.error("Customer products loading error:", error);
      showNotice("Unable to load products");
    } finally {
      setProductsLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  // ==========================================
  // NOTIFICATION
  // ==========================================

  const showNotice = (message) => {
    setNotice(message);

    window.clearTimeout(showNotice.timer);

    showNotice.timer = window.setTimeout(() => {
      setNotice("");
    }, 2500);
  };

  // ==========================================
  // LOAD WISHLIST FROM DATABASE
  // ==========================================

  const loadWishlist = async () => {
    const token = sessionStorage.getItem("token");

    if (!token) {
      setWishlist([]);
      return;
    }

    try {
      setWishlistLoading(true);

      const response = await fetch(`${API_URL}/api/wishlist`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load wishlist");
      }

      const formattedItems = (data.items || []).map((item) => {
        const localProduct =
          item.product_source === "local"
            ? dbProducts.find(
                (product) =>
                  Number(product.id) === Number(item.product_id)
              )
            : null;

        const databaseFields = Object.fromEntries(
          Object.entries(item).filter(([, value]) => value !== null)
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
      });

      setWishlist(formattedItems);
    } catch (error) {
      console.error("Wishlist loading error:", error);
      showNotice("Unable to load wishlist");
    } finally {
      setWishlistLoading(false);
    }
  };

  // Load wishlist after refreshing an already logged-in session.

  useEffect(() => {
    if (user && sessionStorage.getItem("token")) {
      loadWishlist();
    }
  }, []);

  // ==========================================
  // LOGIN / SIGNUP
  // ==========================================

  const handleAuthSuccess = async (userData) => {
    setUser(userData);

    if (userData.role === "admin") {
      setPage("admin");
      showNotice("Welcome to Admin Dashboard!");
      return;
    }

    await loadWishlist();

    setPage("home");
    showNotice(`Welcome, ${userData.name}!`);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  const handleLogout = () => {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");

    setUser(null);
    setWishlist([]);
    setPage("home");
    setDrawer("");

    showNotice("Logged out successfully");
  };

  // ==========================================
  // COLLECTION SLIDER
  // ==========================================

  useEffect(() => {
    const slider = collectionSliderRef.current;

    if (!slider) return;

    const interval = setInterval(() => {
      const nextIndex =
        (activeCollectionSlide + 1) % shoppingCollections.length;

      const card = slider.children[nextIndex];

      if (card) {
        slider.scrollTo({
          left: card.offsetLeft - slider.offsetLeft,
          behavior: "smooth",
        });
      }

      setActiveCollectionSlide(nextIndex);
    }, 3000);

    return () => clearInterval(interval);
  }, [activeCollectionSlide]);

  // ==========================================
  // FILTER AND SEARCH PRODUCTS
  // ==========================================

  const visibleProducts = useMemo(() => {
    let list = dbProducts.filter((p) => {
      const matchesCategory =
        category === "All Sarees" ||
        p.category?.toLowerCase() === category.toLowerCase();

      const matchesCollection =
        collection === "All Collections" ||
        (p.collections || []).includes(collection);

      const searchText = query.trim().toLowerCase();

      const matchesSearch =
        !searchText ||
        [p.name, p.color, p.category, p.fabric, p.work].some(
          (value) =>
            String(value || "").toLowerCase().includes(searchText)
        );

      return matchesCategory && matchesCollection && matchesSearch;
    });

    if (sort === "low") {
      list = [...list].sort((a, b) => a.price - b.price);
    }

    if (sort === "high") {
      list = [...list].sort((a, b) => b.price - a.price);
    }

    return list;
  }, [dbProducts, category, collection, query, sort]);

  const handleViewCollection = (collectionName) => {
    setCollection(collectionName);
    setCategory("All Sarees");

    setTimeout(() => {
      document.getElementById("product-grid")?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 100);
  };

  // ==========================================
  // CART COUNT AND TOTAL
  // ==========================================

  const cartCount = cart.reduce(
    (n, item) => n + item.qty,
    0
  );

  const cartTotal = cart.reduce(
    (n, item) => n + item.price * item.qty,
    0
  );

  // ==========================================
  // OPEN PRODUCT DETAILS
  // ==========================================

  const openProduct = (product) => {
    setDrawer("");
    setSelected(product);
    setPage("product-details");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // ==========================================
  // ADD PRODUCT TO CART
  // ==========================================

  const addToCart = (product) => {
    setCart((old) =>
      old.some((item) => item.id === product.id)
        ? old.map((item) =>
            item.id === product.id
              ? { ...item, qty: item.qty + 1 }
              : item
          )
        : [...old, { ...product, qty: 1 }]
    );

    setSelected(null);
    setPage("home");
    setDrawer("cart");

    showNotice("Added to your bag");
  };

  // ==========================================
  // CHANGE CART QUANTITY
  // ==========================================

  const changeQty = (id, amount) => {
    setCart((old) =>
      old.map((item) =>
        item.id === id
          ? { ...item, qty: Math.max(1, item.qty + amount) }
          : item
      )
    );
  };

  // ==========================================
  // REMOVE PRODUCT FROM CART
  // ==========================================

  const removeCart = (id) => {
    setCart((old) => old.filter((item) => item.id !== id));

    showNotice("Item removed from bag");
  };

  // ==========================================
  // ADD OR REMOVE WISHLIST PRODUCT
  // ==========================================

  const toggleWish = async (product) => {
    const token = sessionStorage.getItem("token");

    if (!token) {
      showNotice("Please login to use wishlist");
      setPage("login");
      return;
    }

    const productId = Number(
      typeof product === "object" ? product.id : product
    );

    const productSource =
      typeof product === "object"
        ? product.source || "local"
        : "local";

    if (!Number.isInteger(productId) || productId <= 0) {
      showNotice("Invalid product");
      return;
    }

    const alreadyAdded = wishlist.some(
      (item) =>
        Number(item.id) === productId &&
        item.source === productSource
    );

    try {
      const response = await fetch(
        alreadyAdded
          ? `${API_URL}/api/wishlist/${productId}?source=${productSource}`
          : `${API_URL}/api/wishlist`,
        {
          method: alreadyAdded ? "DELETE" : "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          ...(alreadyAdded
            ? {}
            : {
                body: JSON.stringify({
                  productId,
                  productSource,
                }),
              }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Wishlist update failed");
      }

      if (alreadyAdded) {
        setWishlist((old) =>
          old.filter(
            (item) =>
              !(
                Number(item.id) === productId &&
                item.source === productSource
              )
          )
        );
      } else {
        const localProduct =
          productSource === "local"
            ? dbProducts.find(
                (item) => Number(item.id) === productId
              )
            : null;

        setWishlist((old) => [
          ...old,
          {
            ...(localProduct || {}),
            ...(typeof product === "object" ? product : {}),
            id: productId,
            source: productSource,
          },
        ]);
      }

      showNotice(
        alreadyAdded
          ? "Removed from wishlist"
          : "Added to wishlist"
      );
    } catch (error) {
      console.error("Wishlist update error:", error);
      showNotice(error.message || "Unable to update wishlist");
    }
  };

  // ==========================================
  // ADD WISHLIST PRODUCT TO CART
  // ==========================================

  const handleWishlistAddToCart = async (product) => {
    addToCart(product);
  };

  // ==========================================
  // PLACE ORDER
  // ==========================================

  const handlePlaceOrder = async (orderDetails) => {
    if (cart.length === 0) {
      showNotice("Your shopping bag is empty");
      setPage("home");
      return;
    }

    const token = sessionStorage.getItem("token");

    if (!token) {
      showNotice("Please login before placing your order");
      setPage("login");
      return;
    }

    try {
      setPlacingOrder(true);

      const response = await fetch(`${API_URL}/api/orders`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          customer: orderDetails.customer,
          items: cart.map((item) => ({
            ...item,
            quantity: item.qty,
          })),
          payment: "Cash on Delivery",
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to place order");
      }

      const order = {
        ...orderDetails,
        id: data.order.orderNumber,
        databaseId: data.order.id,
        items: cart.map((item) => ({
          ...item,
          quantity: item.qty,
        })),
        total: data.order.total,
        paymentMethod: "Cash on Delivery",
        createdAt: new Date().toLocaleString("en-IN"),
      };

      setPlacedOrder(order);
      setCart([]);
      setDrawer("");
      setPage("success");

      showNotice("Order placed successfully!");
    } catch (error) {
      console.error("Place order error:", error);
      showNotice(error.message || "Unable to place order. Please try again.");
    } finally {
      setPlacingOrder(false);
    }
  };

  // ==========================================
  // CONTINUE SHOPPING AFTER ORDER
  // ==========================================

  const handleContinueShopping = () => {
    setPlacedOrder(null);
    setSelected(null);
    setPage("home");
  };

  // ==========================================
  // CART DRAWER ACTIONS
  // ==========================================

  const handleCartDrawerAction = (value) => {
    if (value === "open-cart") {
      setDrawer("cart");
      return;
    }

    if (value === "open-wishlist") {
      setDrawer("");
      setPage("wishlist");
      return;
    }

    if (typeof value === "object" && value !== null) {
      addToCart(value);
    }
  };

  // ==========================================
  // REMOVE ITEM FROM CURRENT DRAWER
  // ==========================================

  const handleDrawerRemove = (id) => {
    if (drawer === "wishlist") {
      toggleWish(id);
    } else {
      removeCart(id);
    }
  };

  // ==========================================
  // MOBILE MENU
  // ==========================================

  const closeMobileMenu = () => setMobileMenu(false);

  // ==========================================
  // OPEN COLLECTIONS
  // ==========================================

  const openCollections = () => {
    setDrawer("");

    document.getElementById("collections")?.scrollIntoView({
      behavior: "smooth",
    });
  };

  // ==========================================
  // LOGIN PAGE
  // ==========================================

  if (page === "login") {
    return (
      <Login
        onLoginSuccess={handleAuthSuccess}
        onSignupClick={() => setPage("signup")}
        onBack={() => setPage("home")}
      />
    );
  }

  // ==========================================
  // SIGNUP PAGE
  // ==========================================

  if (page === "signup") {
    return (
      <Signup
        onSignupSuccess={handleAuthSuccess}
        onLoginClick={() => setPage("login")}
        onBack={() => setPage("home")}
      />
    );
  }

  // ==========================================
  // PRODUCT DETAILS PAGE
  // ==========================================

  if (page === "product-details" && selected) {
    return (
      <ProductDetails
        product={selected}
        onBack={() => {
          setSelected(null);
          setPage("home");
        }}
        onAddToCart={addToCart}
        isWishlisted={wishlist.some(
          (item) =>
            Number(item.id) === Number(selected.id) &&
            item.source === "local"
        )}
        onToggleWish={() =>
          toggleWish({ ...selected, source: "local" })
        }
      />
    );
  }

  // ==========================================
  // PROFILE PAGE
  // ==========================================

  if (page === "profile") {
    return (
      <Profile
        products={dbProducts}
        onWishlistChange={setWishlist}
        onBack={() => setPage("home")}
        onLogout={handleLogout}
      />
    );
  }

  // ==========================================
  // ADMIN DASHBOARD
  // ==========================================

  if (page === "admin") {
    if (!user || user.role !== "admin") {
      return (
        <Login
          onLoginSuccess={handleAuthSuccess}
          onSignupClick={() => setPage("signup")}
          onBack={() => setPage("home")}
        />
      );
    }

    return <AdminDashboard />;
  }

  // ==========================================
  // SEPARATE WISHLIST PAGE
  // ==========================================

  if (page === "wishlist") {
    const wishlistProducts = wishlist
      .filter((item) => item.source === "local")
      .map((item) => {
        const product = dbProducts.find(
          (p) => Number(p.id) === Number(item.id)
        );

        return product
          ? { ...product, source: item.source }
          : item;
      });

    return (
      <Wishlist
        items={wishlistProducts}
        onRemove={(product) =>
          toggleWish({
            ...product,
            source: product.source || "local",
          })
        }
        onAddToCart={handleWishlistAddToCart}
        onContinueShopping={() => setPage("home")}
        onProductClick={openProduct}
      />
    );
  }

  // ==========================================
  // CHECKOUT PAGE
  // ==========================================

  if (page === "checkout") {
    return (
      <CheckoutPage
        cart={cart.map((item) => ({
          ...item,
          quantity: item.qty,
        }))}
        total={cartTotal}
        onPlaceOrder={handlePlaceOrder}
        placingOrder={placingOrder}
        onBack={() => setPage("home")}
      />
    );
  }

  // ==========================================
  // ORDER SUCCESS PAGE
  // ==========================================

  if (page === "success" && placedOrder) {
    return (
      <OrderSuccess
        order={placedOrder}
        onContinue={handleContinueShopping}
      />
    );
  }

  // ==========================================
  // HOME PAGE
  // ==========================================

  return (
    <div className="site-shell">

      {/* HEADER */}

      <header className="header">

        <button
          className="icon-btn mobile-toggle"
          onClick={() => setMobileMenu(!mobileMenu)}
          aria-label="Menu"
        >
          {mobileMenu ? <X /> : <Menu />}
        </button>

        <a
          className="brand"
          href="#home"
          aria-label="Sri Vakulamatha Silks home"
          onClick={() => {
            setPage("home");
            setSelected(null);
          }}
        >
          <img
            className="header-logo"
            src="/logo_2.png"
            alt="Sri Vakulamatha Silks emblem"
          />

          <span className="brand-wordmark">
            <strong>Sri Vakulamatha Silks</strong>
            <small>TRADITION • ELEGANCE • HERITAGE</small>
          </span>
        </a>

        <nav className={mobileMenu ? "nav open" : "nav"}>
          <a href="#home" onClick={closeMobileMenu}>Home</a>
          <a href="#collections" onClick={closeMobileMenu}>Collections</a>
          <a href="#story" onClick={closeMobileMenu}>Our Story</a>
          <a href="#contact" onClick={closeMobileMenu}>Contact</a>
        </nav>

        <div className="header-actions">

          <label className="search-box">
            <Search size={17} />

            <input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);

                document.getElementById("product-grid")?.scrollIntoView({
                  behavior: "smooth",
                });
              }}
              placeholder="Search sarees..."
              aria-label="Search sarees"
            />

            {query && (
              <button
                type="button"
                className="icon-btn"
                onClick={() => setQuery("")}
                aria-label="Clear search"
              >
                <X size={15} />
              </button>
            )}
          </label>

          {/* HEADER ACCOUNT */}

          <button
            className="icon-btn"
            aria-label={user ? "My Profile" : "Login"}
            title={user ? "My Profile" : "Login"}
            onClick={() => {
              setDrawer("");
              setMobileMenu(false);

              if (user?.role === "admin") {
                setPage("admin");
              } else if (user) {
                setPage("profile");
              } else {
                setPage("login");
              }

              window.scrollTo({
                top: 0,
                behavior: "smooth",
              });
            }}
          >
            <UserRound />
          </button>

          {/* HEADER WISHLIST */}

          <button
            className="icon-btn"
            aria-label="Wishlist"
            onClick={() => {
              setDrawer("");
              setPage("wishlist");
            }}
          >
            <Heart />
            <span className="count">{wishlist.length}</span>
          </button>

          {/* HEADER CART */}

          <button
            className="icon-btn bag-btn"
            aria-label="Shopping bag"
            onClick={() => setDrawer("cart")}
          >
            <ShoppingBag />
            <span className="count">{cartCount}</span>
          </button>

        </div>
      </header>

      {/* FOUNDER BANNER */}

      <div className="founder-banner">
        <span>FOUNDER</span>
        <strong>Daggubati Venkateswarlu</strong>
        <small>Sri Vakulamatha Silks</small>
      </div>

      <main>

        {/* HERO */}

        <section className="hero" id="home">

          <div className="hero-pattern"></div>

          <div className="hero-copy">

            <p className="eyebrow gold">
              ✦ YOUR TRADITION, OUR PASSION ✦
            </p>

            <h1>
              Weaving <em>tradition</em>
              <br />
              into every moment.
            </h1>

            <p className="hero-desc">
              Discover sarees that celebrate heritage,
              craftsmanship and the beauty of every occasion.
            </p>

            <div className="hero-buttons">

              <a className="btn btn-gold" href="#collections">
                Explore collection <ArrowRight size={17} />
              </a>

              <a className="text-link" href="#story">
                Our story <ArrowRight size={15} />
              </a>

            </div>

            <div className="hero-note">
              <span className="note-line"></span>
              <span>Traditional & designer saree collections</span>
            </div>

          </div>

          <div className="hero-art">

            <div className="hero-frame">

              <img
                src="/saree_1.jpg"
                alt="Traditional silk saree from Sri Vakulamatha Silks"
              />

              <div className="frame-caption">
                <span>THE HERITAGE EDIT</span>
                <b>Timeless silk. Modern grace.</b>
              </div>

            </div>

            <div className="round-stamp">
              <span>HANDPICKED</span>
              <b>✦</b>
              <span>WITH LOVE</span>
            </div>

          </div>

          <div className="hero-bottom">
            SRI VAKULAMATHA SILKS
            <span>✦</span>
            DARSI, ANDHRA PRADESH
          </div>

        </section>

        {/* TRUST STRIP */}

        <section className="trust-strip">

          <div>
            <Sparkles />
            <span>
              <b>Curated collections</b>
              <small>Handpicked for every occasion</small>
            </span>
          </div>

          <div>
            <ShieldCheck />
            <span>
              <b>Quality you can trust</b>
              <small>Thoughtful selection</small>
            </span>
          </div>

          <div>
            <Truck />
            <span>
              <b>Careful delivery</b>
              <small>From our store to your home</small>
            </span>
          </div>

          <div>
            <Gift />
            <span>
              <b>Gift-worthy elegance</b>
              <small>Make every moment special</small>
            </span>
          </div>

        </section>

        {/* MAIN SAREE CATEGORIES AND PRODUCTS */}

        <section
          className="section collection-section"
          id="categories"
        >
          <div className="shop-category-heading">
            <p className="eyebrow">EXPLORE OUR WEAVES</p>
            <h2>Shop by <em>Category</em></h2>
          </div>

          <div className="category-pills">
            {categories.map((c) => (
              <button
                key={c}
                className={category === c ? "pill active" : "pill"}
                onClick={() => {
                  setCategory(c);
                  setCollection("All Collections");
                }}
              >
                {c}
              </button>
            ))}
          </div>

          {/* PRODUCT TOOLBAR */}

          <div className="product-toolbar">

            <span>
              {productsLoading
                ? "Loading sarees..."
                : `${visibleProducts.length} beautiful drapes`}
            </span>

            <label>
              <SlidersHorizontal size={15} />

              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                aria-label="Sort products"
              >
                <option value="featured">Featured</option>
                <option value="low">Price: low to high</option>
                <option value="high">Price: high to low</option>
              </select>

              <ChevronDown size={14} />
            </label>

          </div>

          {/* PRODUCT GRID */}

          <div className="product-grid" id="product-grid">

            {productsLoading ? (
              <div className="empty-state">
                <p>Loading sarees...</p>
              </div>
            ) : (
              visibleProducts.map((p) => {
                const isWishlisted = wishlist.some(
                  (item) =>
                    Number(item.id) === Number(p.id) &&
                    item.source === "local"
                );

                return (
                  <article className="product-card" key={p.id}>

                    <div
                      className={"product-image " + (p.tone || "cream")}
                      onClick={() => openProduct(p)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          openProduct(p);
                        }
                      }}
                    >
                      {p.image && (
                        <img
                          src={p.image}
                          alt={p.name}
                          loading="lazy"
                        />
                      )}

                      {p.tag && (
                        <span className="product-tag">{p.tag}</span>
                      )}

                      <button
                        type="button"
                        className={
                          isWishlisted
                            ? "wishlist-btn active"
                            : "wishlist-btn"
                        }
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleWish({ ...p, source: "local" });
                        }}
                        aria-label={
                          isWishlisted
                            ? "Remove from wishlist"
                            : "Add to wishlist"
                        }
                      >
                        <Heart
                          size={17}
                          fill={isWishlisted ? "currentColor" : "none"}
                        />
                      </button>

                      <button
                        className="quick-view"
                        onClick={(e) => {
                          e.stopPropagation();
                          openProduct(p);
                        }}
                      >
                        View details <ArrowRight size={14} />
                      </button>
                    </div>

                    <div className="product-info">

                      <div className="product-meta">
                        {p.category} <span>✦</span> {p.color}
                      </div>

                      <h3
                        onClick={() => openProduct(p)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") openProduct(p);
                        }}
                      >
                        {p.name}
                      </h3>

                      <div className="price-row">
                        <b>{money(p.price)}</b>
                        <del>{money(p.oldPrice)}</del>
                        {p.oldPrice > p.price && (
                          <span>
                            {Math.round((1 - p.price / p.oldPrice) * 100)}% off
                          </span>
                        )}
                      </div>

                    </div>

                  </article>
                );
              })
            )}

          </div>

          {!productsLoading && visibleProducts.length === 0 && (
            <div className="empty-state">
              <Search size={30} />
              <h3>No sarees found</h3>
              <p>Try another search or category.</p>

              <button
                className="btn btn-maroon"
                onClick={() => {
                  setQuery("");
                  setCategory("All Sarees");
                  setCollection("All Collections");
                }}
              >
                View all sarees
              </button>
            </div>
          )}

        </section>

        {/* SHOPPING COLLECTIONS */}

        <section
          className="section collection-section"
          id="collections"
        >
          <div className="section-heading">
            <div>
              <p className="eyebrow">A WORLD OF WEAVES</p>
              <h2>
                Shop our <em>collections</em>
              </h2>
              <p className="muted">
                Find the perfect drape for every celebration
                and everyday moment.
              </p>
            </div>

            <div className="heading-side">
              EST. WITH DEVOTION <span>✦</span>
            </div>
          </div>

          <div className="shopping-collection-carousel">
            <button
              className="collection-nav-arrow left"
              onClick={() => {
                collectionSliderRef.current?.scrollBy({
                  left: -260,
                  behavior: "smooth",
                });
              }}
              aria-label="Previous collections"
            >
              <ChevronLeft />
            </button>

            <div
              className="shopping-collection-slider"
              ref={collectionSliderRef}
            >
              {shoppingCollections.map((item) => (
                <button
                  key={item.name}
                  className={
                    collection === item.name
                      ? "shopping-collection-card active"
                      : "shopping-collection-card"
                  }
                  onClick={() => {
                    setCollection(item.name);
                    setCategory("All Sarees");

                    setTimeout(() => {
                      document.getElementById("product-grid")?.scrollIntoView({
                        behavior: "smooth",
                        block: "start",
                      });
                    }, 100);
                  }}
                >
                  <span className="collection-star">✦</span>
                  <strong>{item.name}</strong>
                  <small>{item.description}</small>
                  <span className="collection-arrow">Explore →</span>
                </button>
              ))}
            </div>

            <button
              className="collection-nav-arrow right"
              onClick={() => {
                collectionSliderRef.current?.scrollBy({
                  left: 260,
                  behavior: "smooth",
                });
              }}
              aria-label="Next collections"
            >
              <ChevronRight />
            </button>
          </div>
        </section>

        {/* HERITAGE */}

        <section className="heritage" id="story">

          <div className="heritage-image">

            <img
              src="/saree_10.webp"
              alt="Traditional saree craftsmanship at Sri Vakulamatha Silks"
              loading="lazy"
            />

          </div>

          <div className="heritage-copy">

            <p className="eyebrow gold">ROOTED IN TRADITION</p>

            <h2>
              A saree is more
              <br />
              than an outfit. <em>It's a legacy.</em>
            </h2>

            <p>
              At Sri Vakulamatha Silks, we bring together
              traditional charm and designer elegance.
              From festive celebrations to everyday grace,
              find a drape that feels like it was chosen just for you.
            </p>

            <a href="#collections" className="btn btn-outline">
              Discover our sarees <ArrowRight size={16} />
            </a>

            <div className="founder-info">
              <h3>Daggubati Venkateswarlu</h3>
              <p className="brand-signature">Sri Vakulamatha Silks</p>
            </div>

          </div>

        </section>

        {/* QUOTE */}

        <section className="quote-band">
          <span>“</span>
          <p>Every thread tells a story. Every drape makes a memory.</p>
          <small>SRI VAKULAMATHA SILKS</small>
        </section>

        {/* CONTACT */}

        <section className="contact-section" id="contact">

          <div>
            <p className="eyebrow">COME SAY HELLO</p>
            <h2>Visit our <em>store</em></h2>

            <p className="muted">
              We would love to help you find your perfect saree.
            </p>
          </div>

          <div className="contact-card">

            <div>
              <MapPin />

              <span>
                <b>Visit us</b>
                <small>
                  Darsi, Kurichedu Road,
                  <br />
                  Coffee Break Backside,Venchar.
                </small>
              </span>
            </div>

            <div>
              <Phone />

              <span>
                <b>Call us</b>
                <small>9398114679</small>
              </span>
            </div>

            <a
              className="btn btn-maroon"
              href="https://chat.whatsapp.com/Blf4kIaRrsg4MfhVkKwSLt?s=sw&p=i&iam=2"
              target="_blank"
              rel="noreferrer"
            >
              Chat on WhatsApp <ArrowRight size={16} />
            </a>

          </div>

        </section>

      </main>

      {/* FOOTER */}

      <footer className="footer">
        <div className="footer-main">

          <div className="footer-brand">
            <img
              className="footer-logo"
              src="/logo_2.png"
              alt="Sri Vakulamatha Silks"
              loading="lazy"
            />

            <p>
              Discover timeless elegance with Sri Vakulamatha Silks —
              where every saree tells your story.
            </p>
          </div>

          <div className="footer-column">
            <h4>Shop</h4>
            <a href="#collections">All Sarees</a>
            <a href="#collections">New Arrivals</a>
            <a href="#collections">Best Sellers</a>
            <a
              href="#wishlist"
              onClick={(e) => {
                e.preventDefault();
                setDrawer("");
                setPage("wishlist");
              }}
            >
              Wishlist
            </a>
          </div>

          <div className="footer-column">
            <h4>Support</h4>
            <a href="#story">About Us</a>
            <a href="#contact">Contact</a>
            <a href="#faqs">FAQs</a>
          </div>

          <div className="footer-column">
            <h4>Categories</h4>
            <a href="#collections">Dharmavaram Pattu</a>
            <a href="#collections">Kanchipuram Pattu</a>
            <a href="#collections">Soft Silk</a>
            <a href="#collections">Gadwal Sarees</a>
            <a href="#collections">Banarasi Sarees</a>
            <a href="#collections">Cotton Sarees</a>
          </div>

          <div className="footer-social">
            <h4>Follow Us</h4>

            <div className="footer-social-icons">
              <a href="#" aria-label="Facebook">f</a>

              <a href="#" aria-label="Instagram">
                <Instagram />
              </a>

              <a href="#" aria-label="LinkedIn">in</a>
            </div>
          </div>

        </div>

        <div className="footer-copyright">
          © 2026 Sri Vakulamatha Silks · Darsi. All rights reserved.
        </div>
      </footer>

      {/* NOTIFICATION */}

      {notice && (
        <div className="toast">
          <Check size={17} />
          {notice}
        </div>
      )}

      {/* CART DRAWER */}

      <CartDrawer
        drawer={drawer}
        cart={cart.map((item) => ({
          ...item,
          quantity: item.qty,
        }))}
        wishlist={wishlist
          .filter((item) => item.source === "local")
          .map((item) => {
            const product = dbProducts.find(
              (p) => Number(p.id) === Number(item.id)
            );

            return product
              ? { ...product, source: item.source }
              : item;
          })}
        products={dbProducts}
        cartTotal={cartTotal}
        onClose={() => setDrawer("")}
        onChangeQty={changeQty}
        onRemoveCart={handleDrawerRemove}
        onCheckout={() => {
          if (cart.length === 0) {
            showNotice("Your shopping bag is empty");
            return;
          }

          setDrawer("");
          setPage("checkout");
        }}
        onAddToCart={handleCartDrawerAction}
        onProductClick={openProduct}
        onRemoveWishlist={(id) => toggleWish(id)}
      />

    </div>
  );
}

export default App;
