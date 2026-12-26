
import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { signOut } from "firebase/auth";

import { auth } from "../../services/firebase";
import api from "../../services/api";
import "./DashboardPage.css";

// Configure this in your frontend environment for production.
const BACKEND_URL = "http://localhost:5000";

// Product image URL
function getImageUrl(imageUrl) {
    if (!imageUrl) return "";

    if (
        imageUrl.startsWith("http://") ||
        imageUrl.startsWith("https://")
    ) {
        return imageUrl;
    }

    return `${BACKEND_URL}${imageUrl.startsWith("/") ? "" : "/"}${imageUrl}`;
}
// Get default product variant and prices
function getProductPrice(product) {
    const variants = product.product_variants || [];

    const selectedVariant =
        variants.find((variant) => variant.is_default) ||
        variants[0];

    if (!selectedVariant) {
        return {
            price: null,
            salePrice: null,
        };
    }

    return {
        price: Number(selectedVariant.price),
        salePrice:
            selectedVariant.sale_price !== null &&
            selectedVariant.sale_price !== undefined &&
            selectedVariant.sale_price !== ""
                ? Number(selectedVariant.sale_price)
                : null,
    };
}

// Format INR price
function formatPrice(price) {
    if (
        price === null ||
        price === undefined ||
        Number.isNaN(price)
    ) {
        return "Price unavailable";
    }

    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2,
    }).format(price);
}

function DashboardPage() {
    const navigate = useNavigate();

    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [logoutLoading, setLogoutLoading] = useState(false);
    const [menuOpen, setMenuOpen] = useState(false);

    const isAuthenticated = Boolean(
        localStorage.getItem("customer_access_token")
    );

    // Fetch public products
    const fetchProducts = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const response = await api.get("/public/products");

            const productData =
                response.data?.data?.items || [];

            setProducts(
                Array.isArray(productData) ? productData : []
            );
        } catch (err) {
            console.error("Product loading error:", err);

            setError(
                err.response?.data?.message ||
                "Unable to load products. Please try again."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchProducts();
    }, [fetchProducts]);

    // Close mobile menu
    const closeMenu = () => {
        setMenuOpen(false);
    };

    // Scroll to products
    const handleBrowseProducts = () => {
        closeMenu();

        document.getElementById("bestsellers")?.scrollIntoView({
            behavior: "smooth",
            block: "start",
        });
    };

    // Customer logout
    const handleLogout = async () => {
        if (logoutLoading) return;

        try {
            setLogoutLoading(true);

            if (auth.currentUser) {
                await signOut(auth);
            }
        } catch (err) {
            console.error("Firebase logout error:", err);
        } finally {
            localStorage.removeItem("customer_access_token");
            localStorage.removeItem("customer_refresh_token");
            localStorage.removeItem("customer_user");

            navigate("/login", { replace: true });
        }
    };

    // Product category name
    const getCategoryName = (product) => {
        const category = product.categories;

        if (typeof category === "string") {
            return category;
        }

        return category?.name || "NIPARVA COLLECTION";
    };

    return (
        <div className="dashboard-page">

            {/* Announcement Bar */}
            <div className="announcement-bar">
                Complimentary shipping on all orders
            </div>

            {/* Header */}
            <header className="site-header">

                {/* Mobile Menu */}
                <button
                    className={`menu-button ${menuOpen ? "active" : ""}`}
                    type="button"
                    aria-label={menuOpen ? "Close menu" : "Open menu"}
                    aria-expanded={menuOpen}
                    onClick={() => setMenuOpen((previous) => !previous)}
                >
                    {menuOpen ? "✕" : "☰"}
                </button>

                {/* Brand Logo */}
                <Link
                    to="/dashboard"
                    className="brand-logo"
                    onClick={closeMenu}
                >
                    NIPARVA
                    <span>THE WORLD OF LUXURY</span>
                </Link>

                {/* Navigation */}
                <nav
                    className={`header-nav ${menuOpen ? "menu-open" : ""}`}
                >
                    <a href="#home" onClick={closeMenu}>
                        HOME
                    </a>

                    <a href="#collections" onClick={closeMenu}>
                        COLLECTIONS
                    </a>

                    <a href="#bestsellers" onClick={closeMenu}>
                        BEST SELLERS
                    </a>

                    <a href="#about" onClick={closeMenu}>
                        OUR STORY
                    </a>
                </nav>

                {/* Header Actions */}
                <div className="header-actions">

                    <button
                        type="button"
                        className="header-search-button"
                        aria-label="Browse products"
                        onClick={handleBrowseProducts}
                    >
                        ⌕
                    </button>

                    <Link
                        to="/cart"
                        className="header-cart-link"
                        aria-label="Shopping Cart"
                    >
                        ♧
                        <span className="header-cart-text">
                            CART
                        </span>
                    </Link>

                    {isAuthenticated ? (
                        <button
                            type="button"
                            className="logout-button"
                            onClick={handleLogout}
                            disabled={logoutLoading}
                        >
                            {logoutLoading
                                ? "LOGGING OUT..."
                                : "LOGOUT"}
                        </button>
                    ) : (
                        <button
                            type="button"
                            className="login-button"
                            onClick={() => navigate("/login")}
                        >
                            SIGN IN
                        </button>
                    )}

                </div>
            </header>

            <main>

                {/* Hero Section */}
                <section className="hero-section" id="home">

                    <div className="hero-content">

                        <span className="hero-eyebrow">
                            THE ART OF BEAUTIFUL SKIN
                        </span>

                        <h1>
                            Reveal Your
                            <br />
                            Natural <em>Radiance.</em>
                        </h1>

                        <p>
                            Discover the luxury of thoughtful skincare.
                            A timeless ritual for naturally beautiful skin.
                        </p>

                        <a
                            href="#collections"
                            className="hero-button"
                        >
                            DISCOVER COLLECTION
                            <span> → </span>
                        </a>

                    </div>

                    <div
                        className="hero-image"
                        role="img"
                        aria-label="Luxury skincare collection"
                    >
                        <div className="hero-image-overlay">
                            <span>BEAUTY IN EVERY DETAIL</span>
                        </div>
                    </div>

                </section>

                {/* Brand Message */}
                <section className="brand-message" id="about">

                    <span>THE NIPARVA PHILOSOPHY</span>

                    <h2>
                        Where Nature Meets
                        <em> Elegance.</em>
                    </h2>

                    <p>
                        A beautiful skincare experience begins with
                        the right balance of care, quality and luxury.
                    </p>

                </section>

                {/* Collections */}
                <section
                    className="collections-section"
                    id="collections"
                >

                    <div className="section-heading">
                        <span>EXPLORE NIPARVA</span>
                        <h2>Our Collections</h2>
                        <p>
                            Discover a collection crafted for your
                            everyday beauty ritual.
                        </p>
                    </div>

                    <div className="collection-grid">

                        <a
                            href="#bestsellers"
                            className="collection-card collection-one"
                        >
                            <span>01</span>
                            <h3>Face Care</h3>
                            <p>Discover more →</p>
                        </a>

                        <a
                            href="#bestsellers"
                            className="collection-card collection-two"
                        >
                            <span>02</span>
                            <h3>Body Care</h3>
                            <p>Discover more →</p>
                        </a>

                        <a
                            href="#bestsellers"
                            className="collection-card collection-three"
                        >
                            <span>03</span>
                            <h3>Skin Essentials</h3>
                            <p>Discover more →</p>
                        </a>

                    </div>

                </section>

                {/* Dynamic Products */}
                <section
                    className="bestsellers-section"
                    id="bestsellers"
                >

                    <span>CURATED WITH CARE</span>

                    <h2>Discover Our Products</h2>

                    <p className="products-section-description">
                        Thoughtfully selected essentials for your
                        everyday beauty ritual.
                    </p>

                    {/* Loading */}
                    {loading && (
                        <div
                            className="products-loading"
                            aria-live="polite"
                        >
                            <div className="products-loader"></div>
                            <p>Discovering our collections...</p>
                        </div>
                    )}

                    {/* Error */}
                    {!loading && error && (
                        <div className="products-error">
                            <p>{error}</p>

                            <button
                                type="button"
                                onClick={fetchProducts}
                            >
                                TRY AGAIN
                            </button>
                        </div>
                    )}

                    {/* Empty State */}
                    {!loading &&
                        !error &&
                        products.length === 0 && (
                            <div className="products-empty">
                                <p>
                                    Our collection is being prepared.
                                    Please visit again soon.
                                </p>
                            </div>
                        )}

                    {/* Product Grid */}
                    {!loading &&
                        !error &&
                        products.length > 0 && (

                            <div className="product-grid">

                                {products.map((product) => {
                                    const primaryImage =
                                        product.product_images?.find(
                                            (image) => image.is_primary
                                        ) ||
                                        product.product_images?.[0];

                                    const imageUrl = getImageUrl(
                                        primaryImage?.image_url
                                    );

                                    const {
                                        price,
                                        salePrice,
                                    } = getProductPrice(product);

                                    const displayPrice =
                                        salePrice !== null
                                            ? salePrice
                                            : price;

                                    const variantCount =
                                        product.product_variants?.length || 0;

                                    return (
                                        <Link
                                            to={`/product/${encodeURIComponent(
                                                product.slug
                                            )}`}
                                            className="product-card"
                                            key={product.id}
                                            aria-label={`View ${product.name} product details`}
                                        >

                                            {/* Product Image */}
                                            <div className="product-image-wrapper">

                                                {imageUrl ? (
                                                    <img
                                                        src={imageUrl}
                                                        alt={
                                                            primaryImage?.alt_text ||
                                                            product.name
                                                        }
                                                        className="product-image"
                                                        loading="lazy"
                                                    />
                                                ) : (
                                                    <div className="product-image-placeholder">
                                                        NIPARVA
                                                    </div>
                                                )}

                                                {salePrice !== null && (
                                                    <span className="product-sale-badge">
                                                        SPECIAL PRICE
                                                    </span>
                                                )}

                                                <span className="product-view-overlay">
                                                    VIEW PRODUCT →
                                                </span>

                                            </div>

                                            {/* Product Information */}
                                            <div className="product-info">

                                                <span className="product-category">
                                                    {getCategoryName(product)}
                                                </span>

                                                <h3>{product.name}</h3>

                                                {product.short_description && (
                                                    <p className="product-description">
                                                        {product.short_description}
                                                    </p>
                                                )}

                                                {/* Pricing */}
                                                <div className="product-pricing">

                                                    {salePrice !== null && (
                                                        <span className="product-original-price">
                                                            {formatPrice(price)}
                                                        </span>
                                                    )}

                                                    <span className="product-current-price">
                                                        {formatPrice(displayPrice)}
                                                    </span>

                                                </div>

                                                <span className="product-variant">
                                                    {variantCount}{" "}
                                                    {variantCount === 1
                                                        ? "Variant"
                                                        : "Variants"}
                                                </span>

                                                <span className="product-card-link">
                                                    EXPLORE PRODUCT →
                                                </span>

                                            </div>

                                        </Link>
                                    );
                                })}

                            </div>
                        )}

                </section>

            </main>

            {/* Footer */}
            <footer className="site-footer">

                <Link
                    to="/dashboard"
                    className="footer-logo"
                >
                    NIPARVA
                </Link>

                <p>THE WORLD OF LUXURY</p>

                <div className="footer-links">
                    <a href="#home">Home</a>
                    <a href="#collections">Collections</a>
                    <a href="#bestsellers">Products</a>
                    <Link to="/cart">Shopping Bag</Link>
                </div>

                <span>
                    © {new Date().getFullYear()} NIPARVA.
                    All rights reserved.
                </span>

            </footer>

        </div>
    );
}

export default DashboardPage;
