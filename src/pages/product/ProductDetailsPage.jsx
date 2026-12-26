
import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import api from "../../services/api";
import { addGuestCartItem } from "../../services/guestCart";
import "./ProductDetailsPage.css";

const BACKEND_URL = "http://localhost:5000";

function getImageUrl(url) {
    if (!url) return "";

    if (url.startsWith("http://") || url.startsWith("https://")) {
        return url;
    }

    return `${BACKEND_URL}${url.startsWith("/") ? "" : "/"}${url}`;
}

function formatPrice(price) {
    if (price === null || price === undefined || price === "") {
        return "Price unavailable";
    }

    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2,
    }).format(Number(price));
}

function ProductDetailsPage() {
    const { slug } = useParams();

    const [product, setProduct] = useState(null);
    const [selectedImage, setSelectedImage] = useState("");
    const [selectedVariant, setSelectedVariant] = useState(null);
    const [quantity, setQuantity] = useState(1);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [cartLoading, setCartLoading] = useState(false);
    const [cartMessage, setCartMessage] = useState("");
    const [cartError, setCartError] = useState("");

    // Fetch product
    useEffect(() => {
        let active = true;

        const fetchProduct = async () => {
            try {
                setLoading(true);
                setError("");

                setProduct(null);
                setSelectedImage("");
                setSelectedVariant(null);
                setQuantity(1);

                const response = await api.get("/public/products");

                if (!active) return;

                const items = response.data?.data?.items || [];

                const foundProduct = items.find(
                    (item) => item.slug === slug
                );

                if (!foundProduct) {
                    setProduct(null);
                    setError("Product not found.");
                    return;
                }

                setProduct(foundProduct);

                const images = foundProduct.product_images || [];

                const primaryImage =
                    images.find((image) => image.is_primary) || images[0];

                setSelectedImage(primaryImage?.image_url || "");

                const variants = foundProduct.product_variants || [];

                const defaultVariant =
                    variants.find((variant) => variant.is_default) ||
                    variants[0] ||
                    null;

                setSelectedVariant(defaultVariant);
                setQuantity(1);

            } catch (err) {
                if (!active) return;

                console.error("Product details error:", err);

                setError(
                    err.response?.data?.message ||
                    "Unable to load product details."
                );
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        };

        fetchProduct();

        return () => {
            active = false;
        };
    }, [slug]);

    // Selected variant stock
    const stock = Number(
        selectedVariant?.inventory?.available_stock ?? 0
    );

    // Price calculation
    const price = selectedVariant
        ? Number(selectedVariant.price)
        : null;

    const salePrice =
        selectedVariant?.sale_price !== null &&
            selectedVariant?.sale_price !== undefined &&
            selectedVariant?.sale_price !== ""
            ? Number(selectedVariant.sale_price)
            : null;

    const displayPrice = salePrice ?? price;

    // Quantity decrease
    const decreaseQuantity = () => {
        setQuantity((prev) => Math.max(1, prev - 1));
        setCartMessage("");
        setCartError("");
    };

    // Quantity increase
    const increaseQuantity = () => {
        setQuantity((prev) => Math.min(stock, prev + 1));
        setCartMessage("");
        setCartError("");
    };

    // Manual quantity change
    const handleQuantityInput = (value) => {
        if (value === "") {
            setQuantity("");
            setCartMessage("");
            setCartError("");
            return;
        }

        const parsedValue = Number(value);

        if (!Number.isInteger(parsedValue)) return;

        setQuantity(Math.max(1, Math.min(stock, parsedValue)));
        setCartMessage("");
        setCartError("");
    };

    // Variant selection
    const handleVariantChange = (variant) => {
        setSelectedVariant(variant);
        setQuantity(1);
        setCartMessage("");
        setCartError("");
    };

    // Add product to cart
    const handleAddToCart = async () => {
        setCartMessage("");
        setCartError("");

        if (!selectedVariant) {
            setCartError("Please select a product variant.");
            return;
        }

        if (stock <= 0) {
            setCartError("This product is currently out of stock.");
            return;
        }

        const finalQuantity = Number(quantity);

        if (
            !Number.isInteger(finalQuantity) ||
            finalQuantity < 1 ||
            finalQuantity > stock
        ) {
            setCartError(
                `Please select a quantity between 1 and ${stock}.`
            );
            return;
        }

        const token = localStorage.getItem(
            "customer_access_token"
        );

        // GUEST USER: Save product in localStorage
        if (!token) {
            try {
                setCartLoading(true);

                addGuestCartItem(
                    product,
                    selectedVariant,
                    finalQuantity
                );

                setCartMessage(
                    `${finalQuantity} item(s) added to your shopping bag!`
                );

            } catch (err) {
                console.error("Guest cart error:", err);

                setCartError(
                    err.message || "Unable to add product to cart."
                );
            } finally {
                setCartLoading(false);
            }

            return;
        }

        // LOGGED-IN CUSTOMER: Save through backend API
        try {
            setCartLoading(true);

            const response = await api.post("/cart/items", {
                product_variant_id: Number(selectedVariant.id),
                quantity: finalQuantity,
            });

            if (response.data?.success) {
                setCartMessage(
                    `${finalQuantity} item(s) added to your cart successfully!`
                );
            } else {
                setCartError(
                    response.data?.message ||
                    "Unable to add product to cart."
                );
            }

        } catch (err) {
            console.error("Add to Cart Error:", err);

            if (err.response?.status === 401) {
                setCartError(
                    "Your login session has expired. Please login again."
                );
            } else {
                setCartError(
                    err.response?.data?.message ||
                    "Unable to add product to cart. Please try again."
                );
            }
        } finally {
            setCartLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="product-details-state">
                <p>Loading product details...</p>
            </div>
        );
    }

    if (error || !product) {
        return (
            <div className="product-details-state">
                <h2>{error || "Product not found"}</h2>
                <Link to="/dashboard">Back to Home</Link>
            </div>
        );
    }

    const images = product.product_images || [];

    return (
        <div className="product-details-page">

            {/* Header */}
            <header className="details-header">

                <Link to="/dashboard" className="details-logo">
                    NIPARVA
                    <span>THE WORLD OF LUXURY</span>
                </Link>

                <div className="details-header-actions">

                    <Link to="/dashboard" className="back-home">
                        ← Continue Shopping
                    </Link>

                    <Link to="/cart" className="details-cart-link">
                        <span className="details-cart-icon">🛒</span>
                        <span>Cart</span>
                    </Link>

                </div>
            </header>

            {/* Breadcrumb */}
            <div className="product-breadcrumb">
                <Link to="/dashboard">Home</Link>
                <span>/</span>

                <span>
                    {product.categories?.name || "Collection"}
                </span>

                <span>/</span>

                <strong>{product.name}</strong>
            </div>

            {/* Product Details */}
            <main className="product-details-container">

                {/* Product Images */}
                <section className="product-gallery">

                    <div className="product-main-image">
                        {selectedImage ? (
                            <img
                                src={getImageUrl(selectedImage)}
                                alt={product.name}
                            />
                        ) : (
                            <div className="details-image-placeholder">
                                NIPARVA
                            </div>
                        )}
                    </div>

                    {images.length > 1 && (
                        <div className="product-thumbnail-list">

                            {images.map((image) => (
                                <button
                                    key={image.id}
                                    type="button"
                                    className={
                                        selectedImage === image.image_url
                                            ? "product-thumbnail active"
                                            : "product-thumbnail"
                                    }
                                    onClick={() => setSelectedImage(image.image_url)}
                                >
                                    <img
                                        src={getImageUrl(image.image_url)}
                                        alt={image.alt_text || product.name}
                                    />
                                </button>
                            ))}

                        </div>
                    )}

                </section>

                {/* Product Information */}
                <section className="product-details-info">

                    <span className="details-category">
                        {product.categories?.name || "NIPARVA COLLECTION"}
                    </span>

                    <h1>{product.name}</h1>

                    {product.brands?.name && (
                        <p className="details-brand">
                            By {product.brands.name}
                        </p>
                    )}

                    {/* Pricing */}
                    <div className="details-pricing">

                        {salePrice !== null && salePrice < price && (
                            <span className="details-original-price">
                                {formatPrice(price)}
                            </span>
                        )}

                        <span className="details-current-price">
                            {formatPrice(displayPrice)}
                        </span>

                    </div>

                    <div className="details-divider" />

                    {/* Description */}
                    <p className="details-description">
                        {product.description ||
                            product.short_description ||
                            "Discover the NIPARVA luxury experience."}
                    </p>

                    {/* Variants */}
                    {product.product_variants?.length > 0 && (
                        <div className="variant-section">

                            <label>Select Variant</label>

                            <div className="variant-options">

                                {product.product_variants.map((variant) => (
                                    <button
                                        type="button"
                                        key={variant.id}
                                        className={
                                            selectedVariant?.id === variant.id
                                                ? "variant-option active"
                                                : "variant-option"
                                        }
                                        onClick={() => handleVariantChange(variant)}
                                    >
                                        {variant.variant_name}
                                    </button>
                                ))}

                            </div>

                        </div>
                    )}

                    {/* Stock */}
                    <div className="details-stock">

                        {stock > 0 ? (
                            <span className="in-stock">
                                ● In Stock
                            </span>
                        ) : (
                            <span className="out-of-stock">
                                ● Out of Stock
                            </span>
                        )}

                    </div>

                    {/* Quantity Selector */}
                    <div className="details-quantity-section">

                        <div className="details-quantity-heading">
                            <label>Quantity</label>

                            {stock <= 0 && (
                                <span className="details-quantity-stock out-of-stock">
                                    Currently unavailable
                                </span>
                            )}
                        </div>

                        <div className="details-quantity-control">

                            <button
                                type="button"
                                onClick={decreaseQuantity}
                                disabled={Number(quantity) <= 1 || stock <= 0}
                                aria-label="Decrease quantity"
                            >
                                −
                            </button>

                            <input
                                type="number"
                                min="1"
                                max={stock}
                                value={quantity}
                                onChange={(e) =>
                                    handleQuantityInput(e.target.value)
                                }
                                onBlur={() => {
                                    if (!quantity || Number(quantity) < 1) {
                                        setQuantity(1);
                                    }
                                }}
                                disabled={stock <= 0}
                                aria-label="Product quantity"
                            />

                            <button
                                type="button"
                                onClick={increaseQuantity}
                                disabled={
                                    Number(quantity) >= stock || stock <= 0
                                }
                                aria-label="Increase quantity"
                            >
                                +
                            </button>

                        </div>

                    </div>

                    {/* Selected Quantity Total */}
                    {selectedVariant && stock > 0 && (
                        <div className="details-quantity-total">
                            <span>Subtotal</span>
                            <strong>
                                {formatPrice(
                                    displayPrice * (Number(quantity) || 0)
                                )}
                            </strong>
                        </div>
                    )}

                    {/* Add to Cart */}
                    <button
                        type="button"
                        className="details-add-cart"
                        onClick={handleAddToCart}
                        disabled={
                            !selectedVariant ||
                            stock <= 0 ||
                            cartLoading
                        }
                    >
                        {cartLoading
                            ? "ADDING..."
                            : `ADD ${Number(quantity) || 1} TO CART`}
                    </button>

                    {/* Cart Feedback */}
                    {cartMessage && (
                        <div className="cart-success-message" role="status">
                            <span>✓</span>
                            <span>{cartMessage}</span>

                            <Link to="/cart">
                                View Cart →
                            </Link>
                        </div>
                    )}

                    {cartError && (
                        <p className="cart-error-message" role="alert">
                            {cartError}
                        </p>
                    )}

                    <p className="details-note">
                        A timeless ritual for naturally beautiful skin.
                    </p>

                </section>

            </main>

            {/* Brand Experience */}
            <section className="product-extra-info">

                <span>THE NIPARVA EXPERIENCE</span>

                <h2>Beauty in Every Detail.</h2>

                <p>
                    Thoughtfully selected essentials for your everyday
                    skincare ritual.
                </p>

            </section>

            {/* Footer */}
            <footer className="details-footer">

                <strong>NIPARVA</strong>

                <p>THE WORLD OF LUXURY</p>

                <span>
                    © {new Date().getFullYear()} NIPARVA. All rights reserved.
                </span>

            </footer>

        </div>
    );
}

export default ProductDetailsPage;
