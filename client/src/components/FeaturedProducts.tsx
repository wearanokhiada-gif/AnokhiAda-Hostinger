import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Heart, Star, ShoppingCart, Eye, Sparkles, Loader2 } from "lucide-react";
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

interface CartProduct {
  id: number;
  _id: string;
  name: string;
  price: string;
  originalPrice: string;
  image: string;
  rating: number;
  isNew: boolean;
  quantity?: number;
}

interface ProductsApiResponse {
  products: ApiProduct[];
  totalProducts?: number;
  hasMore?: boolean;
}

interface FeaturedProductsProps {
  className?: string;
  initialLimit?: number;
  loadMoreCount?: number;
}

// Image Cache
const imageCache = new Map<string, boolean>();

// Fixed Lazy Image Component - Simple and Working
const LazyImage = React.memo(({ 
  src, 
  alt, 
  className 
}: { 
  src: string; 
  alt: string; 
  className?: string;
}) => {
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    if (!src) {
      setHasError(true);
      return;
    }

    // Check cache first
    if (imageCache.has(src)) {
      setIsLoaded(true);
      return;
    }

    // Create new image to preload
    const img = new Image();
    img.src = src;
    
    img.onload = () => {
      imageCache.set(src, true);
      setIsLoaded(true);
    };
    
    img.onerror = () => {
      setHasError(true);
      setIsLoaded(true); // Even on error, mark as loaded
    };

    // Cleanup function
    return () => {
      img.onload = null;
      img.onerror = null;
    };
  }, [src]);

  return (
    <div className="relative w-full h-full overflow-hidden">
      {/* Loading skeleton - shows until image is fully loaded */}
      {!isLoaded && !hasError && (
        <div 
          className={`absolute inset-0 bg-gradient-to-br from-purple-100/50 via-pink-50/40 to-purple-50/60 animate-pulse ${className}`}
          style={{ 
            animationDuration: '1.5s',
            zIndex: 1
          }}
        />
      )}
      
      {/* Error state */}
      {hasError && (
        <div 
          className={`absolute inset-0 ${className} bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center`}
          style={{ zIndex: 2 }}
        >
          <Eye size={24} className="text-gray-400" />
        </div>
      )}
      
      {/* Actual image - ALWAYS rendered */}
      <img
        ref={imgRef}
        src={src}
        alt={alt}
        className={`${className} ${
          isLoaded ? 'opacity-100' : 'opacity-0'
        } transition-opacity duration-300 ease-out`}
        loading="lazy"
        decoding="async"
        onLoad={() => {
          if (!isLoaded) {
            setIsLoaded(true);
            imageCache.set(src, true);
          }
        }}
        onError={() => {
          setHasError(true);
          setIsLoaded(true);
        }}
        width={300}
        height={300}
        style={{ 
          zIndex: 3,
          objectFit: 'cover'
        }}
      />
    </div>
  );
});

LazyImage.displayName = 'LazyImage';

const transformProductForCart = (apiProduct: ApiProduct): CartProduct => {
  const originalPrice = Math.round(apiProduct.Product_price * 1.2);
  return {
    id: parseInt(apiProduct._id.slice(-8), 16),
    _id: apiProduct._id,
    name: apiProduct.Product_name,
    price: `₹${apiProduct.Product_price.toLocaleString()}`,
    originalPrice: `₹${originalPrice.toLocaleString()}`,
    image: apiProduct.Product_image[0] || "",
    rating: apiProduct.Product_rating || 4.5,
    isNew: apiProduct.isNew || false,
    quantity: 1,
  };
};

const currency = (n: number) => `₹${n.toLocaleString()}`;
const calcOriginal = (p: number) => Math.round(p * 1.2);
const calcDiscount = (price: number, originalPrice: number) =>
  Math.max(0, Math.round(((originalPrice - price) / originalPrice) * 100));

const RatingStars = React.memo(({ rating = 4.5 }: { rating?: number }) => {
  const rounded = Math.round(rating);
  return (
    <div className="flex items-center gap-0.5 mb-1">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          size={10}
          fill={i < rounded ? "rgb(251 191 36)" : "none"}
          stroke={i < rounded ? "rgb(251 191 36)" : "rgb(156 163 175)"}
          className="w-3 h-3"
        />
      ))}
      <span className="text-[9px] text-gray-500 ml-1">({rating.toFixed(1)})</span>
    </div>
  );
});
RatingStars.displayName = 'RatingStars';

const ProductCard = React.memo(function ProductCard({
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
}) {
  const { originalPrice, discount } = useMemo(() => {
    const original = calcOriginal(product.Product_price);
    const disc = calcDiscount(product.Product_price, original);
    return { originalPrice: original, discount: disc };
  }, [product.Product_price]);
 
  const category = product.Product_category?.category || product.category || "";

  const handleClick = useCallback(() => {
    onClick(product._id);
  }, [onClick, product._id]);

  const handleAddToCart = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    onAddToCart(product);
  }, [onAddToCart, product]);

  const handleWishlistToggle = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    onWishlistToggle(e, product);
  }, [onWishlistToggle, product]);

  return (
    <div
      className="group bg-gradient-to-br from-white/90 via-purple-50/30 to-pink-50/40 backdrop-blur-md rounded-lg sm:rounded-xl lg:rounded-2xl border border-purple-200/40 shadow-sm hover:shadow-md transition-all duration-300 overflow-hidden flex flex-col will-change-transform"
      style={{ transform: "translateZ(0)" }}
    >
      <div
        className="relative aspect-square overflow-hidden cursor-pointer bg-gradient-to-br from-purple-100/50 via-pink-50/40 to-purple-50/60 rounded-t-lg sm:rounded-t-xl lg:rounded-t-2xl"
        onClick={handleClick}
      >
        <LazyImage
          src={product.Product_image[0]}
          alt={product.Product_name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />

        <div className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          <div className="absolute inset-0 bg-gradient-to-t from-purple-900/10 via-transparent to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-br from-purple-500/5 to-pink-500/5" />
        </div>

        <div className="absolute top-2 left-2 flex flex-col gap-1">
          {product.isNew && (
            <div className="bg-gradient-to-r from-purple-600 via-purple-500 to-pink-500 text-white text-[9px] font-bold px-2 py-0.5 rounded-full border border-white/20">
              ✨ New
            </div>
          )}
          {discount > 0 && (
            <div className="bg-gradient-to-r from-rose-500 via-pink-500 to-purple-500 text-white text-[9px] font-bold px-2 py-0.5 rounded-full border border-white/20">
              {discount}% OFF
            </div>
          )}
        </div>

        <div className="absolute top-2 right-2 flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          <button
            className={`w-7 h-7 rounded-full backdrop-blur-md border flex items-center justify-center transition-colors duration-200 ${
              inWishlist
                ? "bg-gradient-to-r from-rose-500 to-pink-500 border-rose-400/50 text-white"
                : "bg-white/80 border-purple-200/50 text-purple-600 hover:bg-gradient-to-r hover:from-rose-500 hover:to-pink-500 hover:text-white"
            }`}
            onClick={handleWishlistToggle}
          >
            <Heart size={12} fill={inWishlist ? "currentColor" : "none"} />
          </button>

          <button
            className="w-7 h-7 rounded-full bg-white/80 backdrop-blur-md border-purple-200/50 text-purple-600 hover:bg-gradient-to-r hover:from-purple-500 hover:to-pink-500 hover:text-white transition-colors duration-200 flex items-center justify-center"
            onClick={(e) => {
              e.stopPropagation();
              handleClick();
            }}
          >
            <Eye size={12} />
          </button>
        </div>
      </div>

      <div className="p-3 flex-grow flex flex-col bg-gradient-to-br from-white/60 to-purple-50/40 backdrop-blur-sm">
        <div className="mb-2">
          <h3
            className="font-bold text-sm text-gray-800 line-clamp-2 leading-tight cursor-pointer hover:text-purple-700 transition-colors mb-1 min-h-[2.5rem]"
            onClick={handleClick}
          >
            {product.Product_name}
          </h3>
          <div className="flex items-center justify-between">
            {category && (
              <span className="text-xs text-purple-700 bg-gradient-to-r from-purple-100/80 to-pink-100/80 px-2 py-0.5 rounded-full border border-purple-200/50 truncate">
                {category}
              </span>
            )}
          </div>
        </div>

        <div className="mt-auto">
          <RatingStars rating={product.Product_rating || 4.5} />
          <div className="flex items-center gap-1.5 mb-2">
            <span className="text-base font-bold bg-gradient-to-r from-purple-700 via-purple-600 to-pink-600 bg-clip-text text-transparent">
              {currency(product.Product_price)}
            </span>
            {discount > 0 && (
              <span className="text-xs text-gray-500 line-through bg-gray-100/50 px-1.5 py-0.5 rounded-full">
                {currency(originalPrice)}
              </span>
            )}
          </div>

          <button
            className="w-full rounded-xl py-2 text-xs font-semibold bg-gradient-to-r from-purple-600 via-purple-500 to-pink-500 text-white hover:from-purple-700 hover:via-purple-600 hover:to-pink-600 transition-all duration-200 border border-purple-400/20 flex items-center justify-center"
            onClick={handleAddToCart}
          >
            <ShoppingCart size={12} className="mr-1" />
            Add to Cart
          </button>
        </div>
      </div>
    </div>
  );
});
ProductCard.displayName = 'ProductCard';

// Skeleton Loader Component
const SkeletonCard = () => (
  <div className="group bg-gradient-to-br from-white/90 via-purple-50/30 to-pink-50/40 backdrop-blur-md rounded-lg sm:rounded-xl lg:rounded-2xl border border-purple-200/40 shadow-sm overflow-hidden flex flex-col">
    <div className="aspect-square bg-gradient-to-br from-purple-100/50 via-pink-50/40 to-purple-50/60 rounded-t-lg sm:rounded-t-xl lg:rounded-t-2xl animate-pulse" />
    <div className="p-3 flex-grow flex flex-col bg-gradient-to-br from-white/60 to-purple-50/40 backdrop-blur-sm">
      <div className="mb-2">
        <div className="h-4 bg-gradient-to-r from-gray-200 to-gray-300 rounded mb-2" />
        <div className="h-3 bg-gray-200 rounded w-3/4" />
      </div>
      <div className="mt-auto space-y-2">
        <div className="h-3 bg-gray-200 rounded w-1/2" />
        <div className="h-4 bg-gradient-to-r from-purple-200 to-pink-200 rounded w-3/4" />
        <div className="h-9 bg-gray-200 rounded mt-2" />
      </div>
    </div>
  </div>
);

const FeaturedProducts: React.FC<FeaturedProductsProps> = ({
  className = "",
  initialLimit = 12,
  loadMoreCount = 12,
}) => {
  const [products, setProducts] = useState<ApiProduct[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadingMore, setLoadingMore] = useState<boolean>(false);
  const [hasMore, setHasMore] = useState<boolean>(true);
  const [page, setPage] = useState<number>(0);
  const [totalProducts, setTotalProducts] = useState<number>(0);
  
  const { toggleWishlist, isInWishlist } = useWishlist();
  const { addToCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const abortControllerRef = useRef<AbortController | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Optimized fetch with caching
  const fetchProducts = useCallback(async (pageNum: number, isLoadMore: boolean = false) => {
    try {
      if (!isLoadMore) {
        setLoading(true);
      } else {
        setLoadingMore(true);
      }

      // Cancel previous request
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }

      abortControllerRef.current = new AbortController();

      const skip = pageNum * initialLimit;
      const res: AxiosResponse<ProductsApiResponse> = await axios.get(
        `${API_URL}/api/getproducts`,
        {
          params: { 
            limit: isLoadMore ? loadMoreCount : initialLimit, 
            skip,
            fields: '_id,Product_name,Product_price,Product_image,Product_rating,isNew,Product_category,Product_available'
          },
          signal: abortControllerRef.current.signal,
          timeout: 5000,
        }
      );

      const incoming = res.data.products || [];

      setProducts(prev => {
        if (isLoadMore) {
          const combined = [...prev, ...incoming];
          // Remove duplicates
          const uniqueIds = new Set(combined.map(p => p._id));
          return Array.from(uniqueIds).map(id => 
            combined.find(p => p._id === id)!
          );
        }
        return incoming;
      });

      if (typeof res.data.totalProducts === "number") {
        setTotalProducts(res.data.totalProducts);
      }

      setHasMore(incoming.length === (isLoadMore ? loadMoreCount : initialLimit));
      
      if (isLoadMore) {
        setPage(prev => prev + 1);
      }

    } catch (err: any) {
      if (axios.isCancel(err)) {
        return; // Request was cancelled
      }
      console.error("Error loading products:", err);
      if (!isLoadMore) {
        toast({
          title: "Error",
          description: "Failed to load products. Please try again.",
          variant: "destructive",
        });
      }
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [initialLimit, loadMoreCount]);

  // Initial load
  useEffect(() => {
    fetchProducts(0, false);
    
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [fetchProducts]);

  // Handle load more with intersection observer
  useEffect(() => {
    if (!hasMore || loadingMore) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          handleLoadMore();
        }
      },
      { rootMargin: '200px' }
    );

    const loadMoreTrigger = document.getElementById('load-more-trigger');
    if (loadMoreTrigger) {
      observer.observe(loadMoreTrigger);
    }

    return () => {
      if (loadMoreTrigger) {
        observer.unobserve(loadMoreTrigger);
      }
    };
  }, [hasMore, loadingMore]);

  const handleLoadMore = useCallback(() => {
    if (!hasMore || loadingMore) return;
    fetchProducts(page + 1, true);
  }, [fetchProducts, hasMore, loadingMore, page]);

  const handleWishlistToggle = useCallback(
    (e: React.MouseEvent, product: ApiProduct): void => {
      e.stopPropagation();
      if (!user) return navigate("/login");
      const wasInWishlist = isInWishlist(product._id);

      toggleWishlist({
        _id: product._id,
        Product_name: product.Product_name,
        Product_price: product.Product_price,
        Product_image: product.Product_image,
        Product_rating: product.Product_rating,
        isNew: product.isNew,
        category: product.Product_category?.category || product.category || "",
        description: product.Product_discription || "",
      });

      toast({
        title: wasInWishlist ? "Removed from wishlist" : "Added to wishlist",
        description: `${product.Product_name} ${wasInWishlist ? 'removed from' : 'added to'} your wishlist`,
        duration: 1500,
      });
    },
    [isInWishlist, navigate, toggleWishlist, user]
  );

  const handleAddToCart = useCallback(
    (product: ApiProduct): void => {
      if (!user) return navigate("/login");
      const cartProduct = transformProductForCart(product);
      addToCart(cartProduct);
      toast({
        title: "Added to cart",
        description: `${product.Product_name} has been added to your cart`,
        duration: 1500,
      });
    },
    [addToCart, navigate, user]
  );

  const handleProductClick = useCallback(
    (productId: string): void => {
      navigate(`/product/${productId}`);
    },
    [navigate]
  );

  const visibleProducts = useMemo(
    () => products.filter((p) => p.Product_available !== false),
    [products]
  );

  if (loading && products.length === 0) {
    return (
      <section className={`py-8 sm:py-12 ${className}`}>
        <div className="container mx-auto px-4">
          <div className="text-center mb-8">
            <div className="h-8 bg-gradient-to-r from-purple-200 to-pink-200 rounded-full max-w-xs mx-auto mb-4" />
            <div className="h-4 bg-purple-100 rounded max-w-md mx-auto" />
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {Array.from({ length: initialLimit }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (!visibleProducts.length && !loading) {
    return (
      <section className={`py-8 sm:py-12 ${className}`}>
        <div className="container mx-auto px-4 text-center">
          <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-3xl p-12 max-w-md mx-auto">
            <Sparkles className="w-16 h-16 text-purple-400 mx-auto mb-4" />
            <h3 className="text-2xl font-bold text-gray-800 mb-2">No Products Available</h3>
            <p className="text-base text-gray-600">Check back soon for our latest collections!</p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section 
      ref={containerRef}
      className={`py-8 sm:py-12 bg-gradient-to-br from-purple-100/60 via-purple-50/40 to-pink-100/50 ${className}`}
    >
      <div className="container mx-auto px-4">
        <div className="text-center mb-8">
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold bg-gradient-to-r from-purple-600 via-pink-600 to-purple-800 bg-clip-text text-transparent mb-2">
            New Arrivals
          </h2>
          {totalProducts > 0 && (
            <p className="text-sm text-purple-600">
              Showing {visibleProducts.length} of {totalProducts} products
            </p>
          )}
        </div>

        {/* Products Grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {visibleProducts.map((product) => (
            <ProductCard
              key={product._id}
              product={product}
              onClick={handleProductClick}
              onWishlistToggle={handleWishlistToggle}
              onAddToCart={handleAddToCart}
              inWishlist={isInWishlist(product._id)}
            />
          ))}
          
          {/* Skeleton for loading more */}
          {loadingMore && Array.from({ length: loadMoreCount }).map((_, i) => (
            <SkeletonCard key={`skeleton-${i}`} />
          ))}
        </div>

        {/* Load More Trigger (for auto-load) */}
        <div id="load-more-trigger" className="h-10" />

        {/* Manual Load More Button */}
        {hasMore && !loadingMore && (
          <div className="text-center mt-10">
            <Button
              variant="outline"
              size="lg"
              className="rounded-full px-12 py-6 border-2 border-purple-200 bg-white/50 backdrop-blur-sm text-purple-700 font-semibold hover:bg-gradient-to-r hover:from-purple-500 hover:to-pink-500 hover:text-white transition-transform duration-200"
              onClick={handleLoadMore}
            >
              <Sparkles className="w-5 h-5 mr-2" />
              Load More Products
            </Button>
          </div>
        )}

        {/* Loading More Indicator */}
        {loadingMore && (
          <div className="text-center mt-10">
            <div className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-purple-100 to-pink-100">
              <Loader2 className="w-5 h-5 animate-spin text-purple-600" />
              <span className="text-purple-700 font-medium">Loading more products...</span>
            </div>
          </div>
        )}

        {/* End of Results */}
        {!hasMore && products.length > initialLimit && (
          <div className="text-center mt-10">
            <div className="inline-flex items-center gap-2 bg-gradient-to-r from-purple-100 to-pink-100 text-purple-700 px-6 py-3 rounded-full text-sm font-semibold">
              <Sparkles className="w-4 h-4" />
              You've seen all our amazing products!
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export default React.memo(FeaturedProducts);