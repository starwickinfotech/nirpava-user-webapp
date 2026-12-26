
const GUEST_CART_KEY = "niparva_guest_cart";

function readGuestCart() {
    try {
        const stored = localStorage.getItem(GUEST_CART_KEY);
        return stored ? JSON.parse(stored) : [];
    } catch (error) {
        console.error("Guest cart read error:", error);
        return [];
    }
}

function saveGuestCart(items) {
    localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
    return items;
}

export function getGuestCart() {
    return readGuestCart();
}

export function getGuestCartCount() {
    return readGuestCart().reduce(
        (total, item) => total + Number(item.quantity || 0),
        0
    );
}

export function addGuestCartItem(product, variant, quantity = 1) {
    if (!product || !variant) {
        throw new Error("Product and variant are required.");
    }

    const availableStock = Number(
        variant.inventory?.available_stock ?? 0
    );

    if (availableStock <= 0) {
        throw new Error("This product is currently out of stock.");
    }

    const requestedQuantity = Number(quantity);

    if (
        !Number.isInteger(requestedQuantity) ||
        requestedQuantity < 1
    ) {
        throw new Error("Invalid product quantity.");
    }

    const items = readGuestCart();

    const existingIndex = items.findIndex(
        (item) =>
            String(item.product_variant_id) === String(variant.id)
    );

    if (existingIndex >= 0) {
        const updatedQuantity =
            Number(items[existingIndex].quantity) + requestedQuantity;

        if (updatedQuantity > availableStock) {
            throw new Error("Requested quantity exceeds available stock.");
        }

        items[existingIndex].quantity = updatedQuantity;
    } else {
        if (requestedQuantity > availableStock) {
            throw new Error("Requested quantity exceeds available stock.");
        }

        items.push({
            id: `guest-${variant.id}`,
            cart_id: "guest",
            product_variant_id: String(variant.id),
            quantity: requestedQuantity,

            product_variants: {
                ...variant,
                products: product,
            },
        });
    }

    saveGuestCart(items);

    return items;
}

export function updateGuestCartItem(itemId, quantity) {
    const items = readGuestCart();

    const itemIndex = items.findIndex(
        (item) => String(item.id) === String(itemId)
    );

    if (itemIndex === -1) {
        throw new Error("Cart item not found.");
    }

    const newQuantity = Number(quantity);

    if (!Number.isInteger(newQuantity) || newQuantity < 1) {
        throw new Error("Invalid product quantity.");
    }

    const availableStock = Number(
        items[itemIndex].product_variants?.inventory?.available_stock ?? 0
    );

    if (newQuantity > availableStock) {
        throw new Error("Requested quantity exceeds available stock.");
    }

    items[itemIndex].quantity = newQuantity;

    saveGuestCart(items);

    return items;
}

export function removeGuestCartItem(itemId) {
    const items = readGuestCart().filter(
        (item) => String(item.id) !== String(itemId)
    );

    saveGuestCart(items);

    return items;
}

export function clearGuestCart() {
    localStorage.removeItem(GUEST_CART_KEY);
}
