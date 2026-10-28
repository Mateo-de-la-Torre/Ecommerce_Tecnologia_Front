import { useContext, useEffect, useMemo, useState } from "react";
import { CartContext } from "./CartContext";
import { toast } from "react-toastify";
import { AuthenticationContext } from "../Services/Auth/auth.context";
import { canPurchase } from "../Utils/auth";

const GUEST_CART_KEY = "techprecise_cart_guest";
const getCartKey = (user) =>
    user ? `techprecise_cart_${user.id}` : GUEST_CART_KEY;

const loadCart = (key) => {
    try {
        const stored = localStorage.getItem(key);
        return stored ? JSON.parse(stored) : [];
    } catch {
        return [];
    }
};

const mergeCarts = (userItems, guestItems) =>
    guestItems.reduce((merged, guestItem) => {
        const existing = merged.find((item) => item.id === guestItem.id);
        if (!existing) return [...merged, guestItem];
        return merged.map((item) =>
            item.id === guestItem.id
                ? { ...item, quantity: item.quantity + guestItem.quantity }
                : item,
        );
    }, userItems);

const getMaxQuantity = (product) =>
    product.stock === null || product.stock === undefined
        ? Infinity
        : Number(product.stock);

const syncCart = (items, products) => {
    const removed = [];
    const adjusted = [];

    if (!products.length) return { items, removed, adjusted };

    const syncedItems = items.flatMap((item) => {
        const product = products.find((p) => p.id === item.id);

        if (!product || !product.active || getMaxQuantity(product) <= 0) {
            removed.push(item.name);
            return [];
        }

        const quantity = Math.min(item.quantity, getMaxQuantity(product));
        if (quantity !== item.quantity) adjusted.push(product.name);

        return [{ ...item, ...product, quantity }];
    });

    return { items: syncedItems, removed, adjusted };
};

export const CartProvider = ({ children, products = [] }) => {
    const { user } = useContext(AuthenticationContext);
    const cartKey = getCartKey(user);

    const [cart, setCart] = useState(() => ({
        key: cartKey,
        items: loadCart(cartKey),
    }));

    if (cart.key !== cartKey) {
        const items =
            cart.key === GUEST_CART_KEY && canPurchase(user)
                ? mergeCarts(loadCart(cartKey), cart.items)
                : loadCart(cartKey);
        setCart({ key: cartKey, items });
    }

    const storedItems = cart.items;
    const setStoredItems = (items) => setCart({ key: cart.key, items });

    //si CartItem se modifique, ejecuta este code para pasarlo a texto plano y poder guardarlo en localStorage
    useEffect(() => {
        localStorage.setItem(cart.key, JSON.stringify(cart.items));
        if (cart.key !== GUEST_CART_KEY && canPurchase(user))
            localStorage.removeItem(GUEST_CART_KEY);
    }, [cart, user]);

    const {
        items: cartItems,
        removed,
        adjusted,
    } = useMemo(() => syncCart(storedItems, products), [storedItems, products]);

    const addToCart = (product) => {
        if (!canPurchase(user)) {
            toast.warning("Las cuentas de administración no pueden comprar.");
            return;
        }

        const existing = cartItems.find((item) => item.id === product.id);
        const currentQuantity = existing ? existing.quantity : 0;

        if (currentQuantity + 1 > getMaxQuantity(product)) {
            toast.warning(
                `No hay más stock de ${product.name} (disponible: ${product.stock})`,
            );
            return;
        }

        if (existing) {
            toast.info(`Se agregó un item más del producto: ${product.name}`);
            setStoredItems(
                cartItems.map((item) =>
                    item.id === product.id
                        ? { ...item, quantity: item.quantity + 1 }
                        : item,
                ),
            );
        } else {
            toast.success(`${product.name} agregado al carrito`);
            setStoredItems([...cartItems, { ...product, quantity: 1 }]);
        }
    };

    //elimina por completo un producto del carrito
    const removeFromCart = (productId) => {
        setStoredItems(cartItems.filter((item) => item.id !== productId));
    };

    //si 0 >= cantidad puede eliminar un prodcuto x id
    const updateQuantity = (productId, quantity) => {
        if (quantity <= 0) {
            removeFromCart(productId);
            return;
        }

        const item = cartItems.find((i) => i.id === productId);
        if (item && quantity > getMaxQuantity(item)) {
            toast.warning(
                `No hay más stock de ${item.name} (disponible: ${item.stock})`,
            );
            return;
        }

        //setea nueva cantidad de items meintras item.id === proudctId
        setStoredItems(
            cartItems.map((item) =>
                item.id === productId ? { ...item, quantity } : item,
            ),
        );
    };

    const clearCart = () => setStoredItems([]);

    const itemCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
    const totalPrice = cartItems.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0,
    );

    const value = {
        cartItems,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        itemCount,
        totalPrice,
        getMaxQuantity,
        cartNotices: { removed, adjusted },
    };

    return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

