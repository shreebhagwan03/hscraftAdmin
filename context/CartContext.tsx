'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { sounds } from '@/lib/audio';
import { compressImageToDataUrl } from '@/lib/photo-utils';

export interface CartItem {
    id: string;
    title: string;
    category?: string;
    variant: string;
    size?: string;
    price: number;
    image: string;
    quantity: number;
}

export interface CoinTransaction {
    id: string;
    type: 'earned' | 'sent' | 'received' | 'redeemed';
    amount: number;
    description: string;
    recipientOrSender?: string;
    note?: string;
    date: string;
}

interface CartContextType {
    cart: CartItem[];
    wishlist: string[];
    coins: number;
    coinTransactions: CoinTransaction[];
    isOpen: boolean;
    isCheckoutModalOpen: boolean;
    isMuted: boolean;
    addToCart: (product: Omit<CartItem, 'quantity'> & { quantity?: number }) => void;
    removeFromCart: (id: string) => void;
    updateQuantity: (id: string, delta: number) => void;
    clearCart: () => void;
    toggleCart: () => void;
    openCart: () => void;
    closeCart: () => void;
    openCheckoutModal: () => void;
    closeCheckoutModal: () => void;
    toggleWishlist: (id: string) => void;
    isWishlisted: (id: string) => boolean;
    toggleAudio: () => void;
    addCoins: (amount: number, description: string) => void;
    sendCoins: (recipient: string, recipientName: string, amount: number, note?: string) => boolean;
    redeemCoins: (amount: number) => boolean;
    totalCount: number;
    totalPrice: number;
    wishlistCount: number;
    // Global Custom Photo Sync across all customizable products (Frames, Clocks, etc.)
    customPhoto: string | null;
    photoZoom: number;
    photoPan: { x: number; y: number };
    setGlobalCustomPhoto: (dataUrl: string | null) => void;
    uploadGlobalPhotoFile: (file: File) => Promise<void>;
    setPhotoZoom: React.Dispatch<React.SetStateAction<number>>;
    setPhotoPan: React.Dispatch<React.SetStateAction<{ x: number; y: number }>>;
    resetPhotoTransform: () => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [cart, setCart] = useState<CartItem[]>([]);
    const [wishlist, setWishlist] = useState<string[]>([]);
    const [coins, setCoins] = useState<number>(0);
    const [coinTransactions, setCoinTransactions] = useState<CoinTransaction[]>([]);
    const [isOpen, setIsOpen] = useState(false);
    const [isCheckoutModalOpen, setIsCheckoutModalOpen] = useState(false);
    const [isMuted, setIsMuted] = useState(false);
    const [customPhoto, setCustomPhoto] = useState<string | null>(null);
    const [photoZoom, setPhotoZoom] = useState<number>(1);
    const [photoPan, setPhotoPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

    // Initial load from localStorage
    useEffect(() => {
        try {
            const savedCart = localStorage.getItem('hscraft_cart_3d');
            if (savedCart) {
                setCart(JSON.parse(savedCart));
            }

            const savedWishlist = localStorage.getItem('hscraft_wishlist_3d');
            if (savedWishlist) {
                setWishlist(JSON.parse(savedWishlist));
            }

            const savedCoins = localStorage.getItem('hscraft_coins_balance');
            if (savedCoins !== null) {
                setCoins(Number(savedCoins));
            }

            const savedTxs = localStorage.getItem('hscraft_coin_transactions');
            if (savedTxs) {
                setCoinTransactions(JSON.parse(savedTxs));
            }

            const savedPhoto = localStorage.getItem('hscraft_custom_photo_v1');
            if (savedPhoto) {
                setCustomPhoto(savedPhoto);
            }

            const savedTransform = localStorage.getItem('hscraft_photo_transform_v1');
            if (savedTransform) {
                const parsed = JSON.parse(savedTransform);
                if (typeof parsed.zoom === 'number') setPhotoZoom(parsed.zoom);
                if (parsed.pan && typeof parsed.pan.x === 'number' && typeof parsed.pan.y === 'number') {
                    setPhotoPan(parsed.pan);
                }
            }
        } catch {
            // Ignore storage errors
        }
    }, []);

    // Save to localStorage
    useEffect(() => {
        try {
            localStorage.setItem('hscraft_cart_3d', JSON.stringify(cart));
        } catch {}
    }, [cart]);

    useEffect(() => {
        try {
            localStorage.setItem('hscraft_wishlist_3d', JSON.stringify(wishlist));
        } catch {}
    }, [wishlist]);

    useEffect(() => {
        try {
            localStorage.setItem('hscraft_coins_balance', String(coins));
        } catch {}
    }, [coins]);

    useEffect(() => {
        try {
            localStorage.setItem('hscraft_coin_transactions', JSON.stringify(coinTransactions));
        } catch {}
    }, [coinTransactions]);

    useEffect(() => {
        try {
            if (customPhoto) {
                localStorage.setItem('hscraft_custom_photo_v1', customPhoto);
            } else {
                localStorage.removeItem('hscraft_custom_photo_v1');
            }
        } catch {}
    }, [customPhoto]);

    useEffect(() => {
        try {
            localStorage.setItem(
                'hscraft_photo_transform_v1',
                JSON.stringify({ zoom: photoZoom, pan: photoPan })
            );
        } catch {}
    }, [photoZoom, photoPan]);

    const setGlobalCustomPhoto = (dataUrl: string | null) => {
        setCustomPhoto(dataUrl);
        setPhotoZoom(1);
        setPhotoPan({ x: 0, y: 0 });
    };

    const uploadGlobalPhotoFile = async (file: File) => {
        const compressed = await compressImageToDataUrl(file);
        setGlobalCustomPhoto(compressed);
    };

    const resetPhotoTransform = () => {
        setPhotoZoom(1);
        setPhotoPan({ x: 0, y: 0 });
    };

    const addCoins = (amount: number, description: string) => {
        if (amount <= 0) return;
        setCoins(prev => prev + amount);
        const newTx: CoinTransaction = {
            id: `tx-${Date.now()}`,
            type: 'earned',
            amount,
            description,
            date: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
        };
        setCoinTransactions(prev => [newTx, ...prev]);
    };

    const sendCoins = (recipient: string, recipientName: string, amount: number, note?: string): boolean => {
        if (amount <= 0 || coins < amount) return false;
        sounds.playPop(520);
        setCoins(prev => prev - amount);
        const newTx: CoinTransaction = {
            id: `tx-${Date.now()}`,
            type: 'sent',
            amount,
            description: `Gifted to ${recipientName || recipient}`,
            recipientOrSender: recipient,
            note: note || 'Enjoy this HSCraft Gift Coin balance for your celebration!',
            date: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
        };
        setCoinTransactions(prev => [newTx, ...prev]);
        return true;
    };

    const redeemCoins = (amount: number): boolean => {
        if (amount <= 0 || coins < amount) return false;
        sounds.playPop(480);
        setCoins(prev => prev - amount);
        const newTx: CoinTransaction = {
            id: `tx-${Date.now()}`,
            type: 'redeemed',
            amount,
            description: 'Redeemed on Order Checkout Discount',
            date: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
        };
        setCoinTransactions(prev => [newTx, ...prev]);
        return true;
    };

    const addToCart = (product: Omit<CartItem, 'quantity'> & { quantity?: number }) => {
        sounds.playChime();
        // Automatically award 10% cashback in HSCraft Gift Coins as customer shops!
        const earnedReward = Math.max(50, Math.round(product.price * 0.1));
        addCoins(earnedReward, `Earned 10% Cashback on ${product.title}`);

        setCart(prev => {
            const existing = prev.find(item => item.id === product.id && item.variant === product.variant && item.size === product.size);
            if (existing) {
                return prev.map(item =>
                    item === existing
                        ? { ...item, quantity: item.quantity + (product.quantity || 1) }
                        : item
                );
            }
            return [...prev, { ...product, quantity: product.quantity || 1 }];
        });
        setIsOpen(true);
    };

    const removeFromCart = (id: string) => {
        sounds.playPop(320);
        setCart(prev => prev.filter(item => item.id !== id));
    };

    const updateQuantity = (id: string, delta: number) => {
        sounds.playPop(480);
        setCart(prev =>
            prev
                .map(item => {
                    if (item.id === id) {
                        const newQ = item.quantity + delta;
                        return newQ > 0 ? { ...item, quantity: newQ } : null;
                    }
                    return item;
                })
                .filter(Boolean) as CartItem[]
        );
    };

    const clearCart = () => {
        setCart([]);
    };

    const toggleCart = () => {
        sounds.playPop(400);
        setIsOpen(prev => !prev);
    };

    const openCart = () => setIsOpen(true);
    const closeCart = () => setIsOpen(false);

    const openCheckoutModal = () => {
        setIsOpen(false);
        setIsCheckoutModalOpen(true);
    };

    const closeCheckoutModal = () => {
        sounds.playPop(450);
        setIsCheckoutModalOpen(false);
    };

    const toggleWishlist = (id: string) => {
        sounds.playPop(520);
        setWishlist(prev =>
            prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
        );
    };

    const isWishlisted = (id: string) => wishlist.includes(id);

    const toggleAudio = () => {
        const muted = sounds.toggleMute();
        setIsMuted(muted);
    };

    const totalCount = cart.reduce((sum, item) => sum + item.quantity, 0);
    const totalPrice = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const wishlistCount = wishlist.length;

    return (
        <CartContext.Provider
            value={{
                cart,
                wishlist,
                coins,
                coinTransactions,
                isOpen,
                isCheckoutModalOpen,
                isMuted,
                addToCart,
                removeFromCart,
                updateQuantity,
                clearCart,
                toggleCart,
                openCart,
                closeCart,
                openCheckoutModal,
                closeCheckoutModal,
                toggleWishlist,
                isWishlisted,
                toggleAudio,
                addCoins,
                sendCoins,
                redeemCoins,
                totalCount,
                totalPrice,
                wishlistCount,
                customPhoto,
                photoZoom,
                photoPan,
                setGlobalCustomPhoto,
                uploadGlobalPhotoFile,
                setPhotoZoom,
                setPhotoPan,
                resetPhotoTransform,
            }}
        >
            {children}
        </CartContext.Provider>
    );
};

export const useCart = () => {
    const context = useContext(CartContext);
    if (!context) {
        throw new Error('useCart must be used within a CartProvider');
    }
    return context;
};
