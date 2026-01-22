import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Heart, Star, ShoppingCart, Eye } from "lucide-react";
import { useWishlist } from "./WishlistContext";
import { useCart } from "./CartContext";
import { useAuth } from "./AuthContext";
import { useNavigate } from "react-router-dom";
import { toast } from "@/hooks/use-toast";
import axios, { AxiosResponse } from "axios";

const API_URL: string = import.meta.env.VITE_REACT_APP_API_URL || "http://localhost:3000";

interface ApiProduct {
  _id: string;
  Product_name: string;
  Product_price: number;
  Product_image: string[];
  Product_rating?: number;
  isNew?: boolean;
  category?: string;
  Product_category?: any;
  Product_discription?: string;
  Product_available?: boolean;
}

interface ProductsApiResponse {
  data?: ApiProduct[];
  products?: ApiProduct[];
}

// ========== ULTRA OPTIMIZED IMAGE COMPONENT ==========
const OptimizedImage = React.memo(({ 
  src, 
  alt 
}: { 
  src: string; 
  alt: string;
}) => {
  const [loaded, setLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);
  const observerRef = useRef<IntersectionObserver>();

  useEffect(() => {
    const img = imgRef.current;
    if (!img) return;

    // Check if already loaded or in cache
    if (img.complete && img.naturalWidth > 0) {
      setLoaded(true);
      return;
    }

    // Minimal IntersectionObserver
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          const tempImg = new Image();
          tempImg.src = src;
          tempImg.onload = () => setLoaded(true);
          observer.disconnect();
        }
      },
      { threshold: 0.01 }
    );

    observer.observe(img);
    observerRef.current = observer;

    return () => observer.disconnect();
  }, [src]);

  return (
    <>
      {!loaded && (
        <div className="absolute inset-0 bg-gradient-to-br from-purple-100/50 to-pink-100/50" />
      )}
      <img
        ref={imgRef}
        src={loaded ? src : ''}
        alt={alt}
        className={`w-full h-full object-cover ${loaded ? 'opacity-100' : 'opacity-0'} transition-opacity duration-150`}
        loading="lazy"
        decoding="async"
        width={300}
        height={300}
      />
    </>
  );
});
OptimizedImage.displayName = 'OptimizedImage';

// ========== PRE-CALCULATED CONSTANTS ==========
const currency = (n: number) => `₹${n.toLocaleString()}`;
const calcOriginal = (p: number) => Math.round(p * 1.2);
const calcDiscount = (price: number, originalPrice: number) =>
  Math.max(0, Math.round(((originalPrice - price) / originalPrice) * 100));

// ========== MINIMAL RATING STARS ==========
const RatingStars = React.memo(({ rating = 4.5 }: { rating?: number }) => {
  const fullStars = Math.floor(rating);
  return (
    <div className="flex items-center gap-0.5 mb-1">
      {[...Array(5)].map((_, i) => (
        <Star
          key={i}
          size={10}
          fill={i < fullStars ? "#FBBF24" : "none"}
          stroke={i < fullStars ? "#FBBF24" : "#D1D5DB"}
          className="w-3 h-3"
        />
      ))}
      <span className="text-[9px] text-gray-500 ml-1">({rating.toFixed(1)})</span>
    </div>
  );
});
RatingStars.displayName = 'RatingStars';

// ========== OPTIMIZED PRODUCT CARD ==========
const TopProductCard = React.memo(({
  product,
  onClick,
  onWishlistToggle,
  onAddToCart,
  inWishlist,
}: {
  product: ApiProduct;
  onClick: (id: string) => void;
  onWishlistToggle: (e: React.MouseEvent, product: ApiProduct) => void;
  onAddToCart: (product: ApiProduct) => void;
  inWishlist: boolean;
}) => {
  // Single useMemo for all calculations
  const productData = useMemo(() => {
    const originalPrice = calcOriginal(product.Product_price);
    const discount = calcDiscount(product.Product_price, originalPrice);
    const category = product.Product_category?.category || product.category || "";
    return { originalPrice, discount, category };
  }, [product]);

  const handleCardClick = useCallback(() => {
    onClick(product._id);
  }, [onClick, product._id]);

  return (
    <div
      className="group bg-gradient-to-br from-white/90 via-purple-50/30 to-pink-50/40 backdrop-blur-md rounded-lg border border-purple-200/40 shadow-sm hover:shadow-md transition-shadow duration-200 overflow-hidden flex flex-col"
      onClick={handleCardClick}
    >
      {/* Image Section */}
      <div className="relative aspect-square overflow-hidden cursor-pointer bg-gradient-to-br from-purple-100/50 to-pink-50/40 rounded-t-lg">
        <OptimizedImage
          src={product.Product_image[0]}
          alt={product.Product_name}
        />

        {/* Badges - Static */}
        <div className="absolute top-2 left-2 flex flex-col gap-1">
          {product.isNew && (
            <div className="bg-gradient-to-r from-purple-600 to-pink-500 text-white text-[9px] font-bold px-2 py-0.5 rounded-full">
              NEW
            </div>
          )}
          {productData.discount > 0 && (
            <div className="bg-gradient-to-r from-rose-500 to-pink-500 text-white text-[9px] font-bold px-2 py-0.5 rounded-full">
              {productData.discount}% OFF
            </div>
          )}
        </div>

        {/* Action Buttons - Only on hover */}
        <div className="absolute top-2 right-2 flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-150">
          <button
            className={`w-7 h-7 rounded-full backdrop-blur-md border flex items-center justify-center ${
              inWishlist
                ? "bg-gradient-to-r from-rose-500 to-pink-500 border-rose-400/50 text-white"
                : "bg-white/80 border-purple-200/50 text-purple-600"
            }`}
            onClick={(e) => {
              e.stopPropagation();
              onWishlistToggle(e, product);
            }}
          >
            <Heart size={12} fill={inWishlist ? "currentColor" : "none"} />
          </button>

          <button
            className="w-7 h-7 rounded-full bg-white/80 backdrop-blur-md border-purple-200/50 text-purple-600 flex items-center justify-center"
            onClick={(e) => {
              e.stopPropagation();
              handleCardClick();
            }}
          >
            <Eye size={12} />
          </button>
        </div>
      </div>

      {/* Content Section */}
      <div className="p-3 flex-grow flex flex-col">
        <div className="mb-2 flex-grow">
          <h3 className="font-bold text-sm text-gray-800 line-clamp-2 leading-tight mb-1 min-h-[2.5rem]">
            {product.Product_name}
          </h3>
          
          {productData.category && (
            <span className="text-xs text-purple-700 bg-gradient-to-r from-purple-100/80 to-pink-100/80 px-2 py-0.5 rounded-full truncate inline-block">
              {productData.category}
            </span>
          )}
        </div>

        <div className="mt-auto">
          <RatingStars rating={product.Product_rating || 4.5} />
          
          <div className="flex items-center gap-1.5 mb-2">
            <span className="text-base font-bold bg-gradient-to-r from-purple-700 to-pink-600 bg-clip-text text-transparent">
              {currency(product.Product_price)}
            </span>
            {productData.discount > 0 && (
              <span className="text-xs text-gray-500 line-through">
                {currency(productData.originalPrice)}
              </span>
            )}
          </div>

          <button
            className="w-full rounded-lg py-2 text-xs font-semibold bg-gradient-to-r from-purple-600 to-pink-500 text-white hover:from-purple-700 hover:to-pink-600 transition-colors duration-150 flex items-center justify-center"
            onClick={(e) => {
              e.stopPropagation();
              onAddToCart(product);
            }}
          >
            <ShoppingCart size={12} className="mr-1" />
            Add to Cart
          </button>
        </div>
      </div>
    </div>
  );
});
TopProductCard.displayName = 'TopProductCard';

// ========== SKELETON CARD ==========
const TopProductSkeleton = () => (
  <div className="bg-gradient-to-br from-white/90 via-purple-50/30 to-pink-50/40 backdrop-blur-md rounded-lg border border-purple-200/40 overflow-hidden flex flex-col">
    <div className="aspect-square bg-gradient-to-br from-purple-100/50 to-pink-50/40 rounded-t-lg" />
    <div className="p-3 flex-grow flex flex-col">
      <div className="mb-2">
        <div className="h-4 bg-gradient-to-r from-gray-200 to-gray-300 rounded mb-2" />
        <div className="h-3 bg-gray-200 rounded w-3/4" />
      </div>
      <div className="mt-auto space-y-2">
        <div className="h-3 bg-gray-200 rounded w-1/2" />
        <div className="h-4 bg-gradient-to-r from-purple-200 to-pink-200 rounded w-3/4" />
        <div className="h-9 bg-gray-200 rounded" />
      </div>
    </div>
  </div>
);

// ========== MAIN COMPONENT ==========
const TopProduct: React.FC = () => {
  const [products, setProducts] = useState<ApiProduct[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const abortControllerRef = useRef<AbortController | null>(null);

  const { toggleWishlist, isInWishlist } = useWishlist();
  const { addToCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  // ========== OPTIMIZED FETCH ==========
  const fetchProducts = useCallback(async () => {
    setLoading(true);
    
    try {
      // Cancel previous request
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }

      abortControllerRef.current = new AbortController();

      const res: AxiosResponse<ProductsApiResponse> = await axios.get(
        `${API_URL}/api/get_top_product`,
        {
          signal: abortControllerRef.current.signal,
          timeout: 2000, // Fast timeout
        }
      );

      // Handle both response formats
      const incoming = res.data.data || res.data.products || [];
      setProducts(incoming);
      
    } catch (err: any) {
      if (axios.isCancel(err)) return; // Silent cancellation
      
      console.error("Error loading top products:", err);
      // Silent error - don't show toast for better UX
    } finally {
      setLoading(false);
    }
  }, []);

  // ========== INITIAL LOAD ==========
  useEffect(() => {
    fetchProducts();
    
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [fetchProducts]);

  // ========== EVENT HANDLERS ==========
  const handleWishlistToggle = useCallback((e: React.MouseEvent, product: ApiProduct) => {
    e.stopPropagation();
    
    if (!user) {
      navigate("/login");
      return;
    }

    const wasInWishlist = isInWishlist(product._id);
    
    // Minimal data for wishlist
    toggleWishlist({
      _id: product._id,
      Product_name: product.Product_name,
      Product_price: product.Product_price,
      Product_image: product.Product_image,
    });

    toast({
      title: wasInWishlist ? "Removed" : "Added",
      description: product.Product_name,
      duration: 1500,
    });
  }, [user, navigate, isInWishlist, toggleWishlist]);

  const handleAddToCart = useCallback((product: ApiProduct) => {
    if (!user) {
      navigate("/login");
      return;
    }

    const cartProduct = {
      id: parseInt(product._id.slice(-8), 16),
      _id: product._id,
      name: product.Product_name,
      price: `₹${product.Product_price.toLocaleString()}`,
      originalPrice: `₹${calcOriginal(product.Product_price).toLocaleString()}`,
      image: product.Product_image[0] || "",
      rating: product.Product_rating || 4.5,
      isNew: product.isNew || false,
      quantity: 1,
    };

    addToCart(cartProduct);
    
    toast({
      title: "Added to Cart",
      description: product.Product_name,
      duration: 1500,
    });
  }, [user, navigate, addToCart]);

  const handleProductClick = useCallback((id: string) => {
    navigate(`/product/${id}`);
  }, [navigate]);

  // ========== VISIBLE PRODUCTS ==========
  const visibleProducts = useMemo(() => 
    products.filter(p => p.Product_available !== false),
    [products]
  );

  // ========== LOADING STATE ==========
  if (loading) {
    return (
      <section className="py-8 sm:py-12">
        <div className="container mx-auto px-4">
          <div className="text-center mb-8">
            <div className="h-8 bg-gradient-to-r from-purple-200 to-pink-200 rounded-full max-w-xs mx-auto mb-4" />
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
            {Array.from({ length: 10 }).map((_, i) => (
              <TopProductSkeleton key={i} />
            ))}
          </div>
        </div>
      </section>
    );
  }

  // ========== EMPTY STATE ==========
  if (!visibleProducts.length) return null;

  // ========== MAIN RENDER ==========
  return (
    <section className="py-8 sm:py-12 bg-gradient-to-br from-purple-100/60 via-purple-50/40 to-pink-100/50">
      <div className="container mx-auto px-4">
        <div className="text-center mb-8">
          <h2 className="text-3xl font-extrabold bg-gradient-to-r from-purple-600 via-pink-500 to-purple-700 bg-clip-text text-transparent">
            🔥 Trending Top Products
          </h2>
        </div>
        
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
          {visibleProducts.map(product => (
            <TopProductCard
              key={product._id}
              product={product}
              onClick={handleProductClick}
              onWishlistToggle={handleWishlistToggle}
              onAddToCart={handleAddToCart}
              inWishlist={isInWishlist(product._id)}
            />
          ))}
        </div>
      </div>
    </section>
  );
};

export default React.memo(TopProduct);