
import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../../services/api";
import "./CartPage.css";

const BACKEND_URL = "http://localhost:5000";

function getImageUrl(url) {
    if (!url) return "";

    if (url.startsWith("http://") || url.startsWith("https://")) {
        return url;
    }

    return `${BACKEND_URL}${url.startsWith("/") ? "" : "/"}${url}`;
}

function formatPrice(price) {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2,
    }).format(Number(price) || 0);
}

function CartPage() {
    const navigate = useNavigate();

    const [cart, setCart] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [updatingItem, setUpdatingItem] = useState(null);
    const [removingItem, setRemovingItem] = useState(null);

    // Fetch cart without forcing full-page loader on every update
    const fetchCart = useCallback(async (showLoader = true) => {
        try {
            if (showLoader) {
                setLoading(true);
            }

            setError("");

            const token = localStorage.getItem("customer_access_token");

            if (!token) {
                navigate("/login", {
                    state: { from: "/cart" },
                    replace: true,
                });
                return;
            }

            const response = await api.get("/cart");

            if (response.data?.success) {
                setCart(response.data.data);
            } else {
                setError(
                    response.data?.message ||
                    "Unable to load your shopping cart."
                );
            }
        } catch (err) {
            console.error("Cart fetch error:", err);

            if (err.response?.status === 401) {
                setError("Your session has expired. Please login again.");
            } else {
                setError(
                    err.response?.data?.message ||
                    "Unable to load your shopping cart."
                );
            }
        } finally {
            if (showLoader) {
                setLoading(false);
            }
        }
    }, [navigate]);

    useEffect(() => {
        fetchCart();
    }, [fetchCart]);

    // Increase / decrease quantity
    const handleQuantityChange = async (item, change) => {
        if (updatingItem !== null || removingItem !== null) return;

        const currentQuantity = Number(item.quantity);
        const newQuantity = currentQuantity + change;

        if (newQuantity < 1) return;

        const variant = item.product_variants;

        const availableStock = Number(
            variant?.inventory?.available_stock ?? 0
        );

        if (newQuantity > availableStock) {
            setError("Requested quantity exceeds available stock.");
            return;
        }

        try {
            setUpdatingItem(item.id);
            setError("");

            const response = await api.patch(
                `/cart/items/${item.id}`,
                {
                    quantity: newQuantity,
                }
            );

            if (response.data?.success) {
                // Update only cart data; don't show full-page loader
                await fetchCart(false);
            } else {
                setError(
                    response.data?.message ||
                    "Unable to update quantity."
                );
            }
        } catch (err) {
            console.error("Quantity update error:", err);

            setError(
                err.response?.data?.message ||
                "Unable to update product quantity."
            );
        } finally {
            setUpdatingItem(null);
        }
    };

    // Remove cart item
    const handleRemoveItem = async (itemId) => {
        if (updatingItem !== null || removingItem !== null) return;

        try {
            setRemovingItem(itemId);
            setError("");

            const response = await api.delete(
                `/cart/items/${itemId}`
            );

            if (response.data?.success) {
                // Refresh cart data without full-page loading
                await fetchCart(false);
            } else {
                setError(
                    response.data?.message ||
                    "Unable to remove product."
                );
            }
        } catch (err) {
            console.error("Remove cart item error:", err);

            setError(
                err.response?.data?.message ||
                "Unable to remove product from cart."
            );
        } finally {
            setRemovingItem(null);
        }
    };

    const cartItems = cart?.cart_items || [];

    // Calculate subtotal
    const subtotal = cartItems.reduce((total, item) => {
        const variant = item.product_variants;

        const price = Number(
            variant?.sale_price ?? variant?.price ?? 0
        );

        const quantity = Number(item.quantity || 0);

        return total + price * quantity;
    }, 0);

    const totalItems = cartItems.reduce(
        (total, item) => total + Number(item.quantity || 0),
        0
    );

    // Initial loading only
    if (loading) {
        return (
            <div className="cart-state">
                <div className="cart-loader"></div>
                <p>Preparing your shopping bag...</p>
            </div>
        );
    }

    return (
        <div className="cart-page">

            {/* Header */}
            <header className="cart-header">
                <Link to="/dashboard" className="cart-logo">
                    NIPARVA
                    <span>THE WORLD OF LUXURY</span>
                </Link>

                <Link to="/dashboard" className="cart-continue-link">
                    ← Continue Shopping
                </Link>
            </header>

            {/* Breadcrumb */}
            <div className="cart-breadcrumb">
                <Link to="/dashboard">Home</Link>
                <span>/</span>
                <strong>Shopping Bag</strong>
            </div>

            <main className="cart-container">

                {/* Heading */}
                <div className="cart-heading">
                    <div>
                        <span className="cart-eyebrow">
                            YOUR SELECTION
                        </span>

                        <h1>Shopping Bag</h1>
                    </div>

                    <span className="cart-item-count">
                        {totalItems} {totalItems === 1 ? "ITEM" : "ITEMS"}
                    </span>
                </div>

                {/* Error */}
                {error && (
                    <div className="cart-error-message" role="alert">
                        {error}
                    </div>
                )}

                {/* Empty Cart */}
                {cartItems.length === 0 ? (

                    <section className="cart-empty">

                        <div className="cart-empty-icon">
                            ♡
                        </div>

                        <h2>Your Shopping Bag is Empty</h2>

                        <p>
                            Discover thoughtfully selected essentials
                            for your everyday skincare ritual.
                        </p>

                        <Link
                            to="/dashboard"
                            className="cart-shop-button"
                        >
                            EXPLORE COLLECTION
                        </Link>

                    </section>

                ) : (

                    <div className="cart-layout">

                        {/* Cart Products */}
                        <section className="cart-products">

                            <div className="cart-section-title">
                                <h2>Your Items</h2>
                                <span>{totalItems} items</span>
                            </div>

                            {cartItems.map((item) => {
                                const variant = item.product_variants;
                                const product = variant?.products;

                                const images = product?.product_images || [];

                                const primaryImage =
                                    images.find((image) => image.is_primary) ||
                                    images[0];

                                const imageUrl = getImageUrl(
                                    primaryImage?.image_url
                                );

                                const quantity = Number(item.quantity);

                                const price = Number(variant?.price || 0);

                                const salePrice = Number(
                                    variant?.sale_price ?? variant?.price ?? 0
                                );

                                const lineTotal = salePrice * quantity;

                                const availableStock = Number(
                                    variant?.inventory?.available_stock ?? 0
                                );

                                const isUpdating = updatingItem === item.id;
                                const isRemoving = removingItem === item.id;

                                return (
                                    <article
                                        className="cart-product-card"
                                        key={item.id}
                                    >

                                        {/* Product Image */}
                                        <Link
                                            to={`/product/${encodeURIComponent(
                                                product?.slug || ""
                                            )}`}
                                            className="cart-product-image"
                                        >
                                            {imageUrl ? (
                                                <img
                                                    src={imageUrl}
                                                    alt={product?.name || "Product"}
                                                />
                                            ) : (
                                                <div className="cart-image-placeholder">
                                                    NIPARVA
                                                </div>
                                            )}
                                        </Link>

                                        {/* Product Details */}
                                        <div className="cart-product-details">

                                            <span className="cart-product-category">
                                                {product?.categories?.name ||
                                                    "NIPARVA COLLECTION"}
                                            </span>

                                            <h3>
                                                {product?.name || "Product"}
                                            </h3>

                                            {product?.brands?.name && (
                                                <p className="cart-product-brand">
                                                    By {product.brands.name}
                                                </p>
                                            )}

                                            <p className="cart-product-variant">
                                                {variant?.variant_name}
                                            </p>

                                            {/* Price */}
                                            <div className="cart-product-prices">

                                                {variant?.sale_price !== null &&
                                                    variant?.sale_price !== undefined &&
                                                    Number(variant.sale_price) < price && (
                                                        <span className="cart-old-price">
                                                            {formatPrice(price)}
                                                        </span>
                                                    )}

                                                <span className="cart-current-price">
                                                    {formatPrice(salePrice)}
                                                </span>

                                            </div>

                                            {/* Quantity and Remove */}
                                            <div className="cart-product-actions">

                                                <div className="cart-quantity-control">

                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleQuantityChange(item, -1)
                                                        }
                                                        disabled={
                                                            isUpdating ||
                                                            isRemoving ||
                                                            quantity <= 1
                                                        }
                                                        aria-label="Decrease quantity"
                                                    >
                                                        −
                                                    </button>

                                                    <span>
                                                        {isUpdating ? "..." : quantity}
                                                    </span>

                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleQuantityChange(item, 1)
                                                        }
                                                        disabled={
                                                            isUpdating ||
                                                            isRemoving ||
                                                            quantity >= availableStock
                                                        }
                                                        aria-label="Increase quantity"
                                                    >
                                                        +
                                                    </button>

                                                </div>

                                                <button
                                                    type="button"
                                                    className="cart-remove-button"
                                                    onClick={() =>
                                                        handleRemoveItem(item.id)
                                                    }
                                                    disabled={isUpdating || isRemoving}
                                                >
                                                    {isRemoving
                                                        ? "REMOVING..."
                                                        : "REMOVE"}
                                                </button>

                                            </div>

                                        </div>

                                        {/* Line Total */}
                                        <div className="cart-line-total">
                                            {formatPrice(lineTotal)}
                                        </div>

                                    </article>
                                );
                            })}

                            <Link
                                to="/dashboard"
                                className="cart-back-shopping"
                            >
                                ← Continue Shopping
                            </Link>

                        </section>

                        {/* Order Summary */}
                        <aside className="cart-summary">

                            <span className="cart-summary-eyebrow">
                                ORDER OVERVIEW
                            </span>

                            <h2>Order Summary</h2>

                            <div className="cart-summary-row">
                                <span>Items ({totalItems})</span>
                                <span>{formatPrice(subtotal)}</span>
                            </div>

                            <div className="cart-summary-row">
                                <span>Shipping</span>
                                <span className="cart-shipping-label">
                                    Calculated at checkout
                                </span>
                            </div>

                            <div className="cart-summary-divider" />

                            <div className="cart-summary-total">
                                <span>Subtotal</span>
                                <strong>{formatPrice(subtotal)}</strong>
                            </div>

                            <p className="cart-summary-note">
                                Shipping charges and applicable taxes
                                will be calculated at checkout.
                            </p>

                            <button
                                type="button"
                                className="cart-checkout-button"
                                onClick={() => navigate("/checkout")}
                            >
                                PROCEED TO CHECKOUT
                            </button>

                            <div className="cart-secure-note">
                                <span>◇</span>
                                Secure shopping experience
                            </div>

                        </aside>

                    </div>
                )}

            </main>

            {/* Footer */}
            <footer className="cart-footer">
                <strong>NIPARVA</strong>
                <p>THE WORLD OF LUXURY</p>
                <span>
                    © {new Date().getFullYear()} NIPARVA.
                    All rights reserved.
                </span>
            </footer>

        </div>
    );
}

export default CartPage;
