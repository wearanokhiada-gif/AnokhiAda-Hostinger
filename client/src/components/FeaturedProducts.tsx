import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Heart, Star, ShoppingCart, Eye, Sparkles } from "lucide-react";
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
    <div className="flex items-center gap-1 mb-1 will-change-transform">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          size={10}
          fill={i < rounded ? "rgb(251 191 36)" : "none"}
          stroke={i < rounded ? "rgb(251 191 36)" : "rgb(156 163 175)"}
          className="w-3 h-3 sm:w-3.5 sm:h-3.5"
        />
      ))}
      <span className="text-[8px] sm:text-[9px] md:text-[10px] text-gray-500 ml-1">({rating.toFixed(1)})</span>
    </div>
  );
});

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
  const originalPrice = React.useMemo(() => calcOriginal(product.Product_price), [product.Product_price]);
  const discount = React.useMemo(
    () => calcDiscount(product.Product_price, originalPrice),
    [product.Product_price, originalPrice]
  );

  return (
    <div
      className="group bg-gradient-to-br from-white/90 via-purple-50/30 to-pink-50/40 backdrop-blur-md rounded-lg sm:rounded-xl lg:rounded-2xl border border-purple-200/40 shadow-md transition-transform duration-200 overflow-hidden flex flex-col"
      style={{ transform: "translateZ(0)", contentVisibility: "auto", containIntrinsicSize: "410px" }}
    >
      <div
        className="relative aspect-square overflow-hidden cursor-pointer bg-gradient-to-br from-purple-100/50 via-pink-50/40 to-purple-50/60 rounded-t-lg sm:rounded-t-xl lg:rounded-t-2xl"
        onClick={() => onClick(product._id)}
      >
        <img
          src={product.Product_image[0]}
          alt={product.Product_name}
          className="w-full h-full object-cover transition-transform duration-500"
          loading="lazy"
          decoding="async"
          fetchpriority="low"
          width={600}
          height={600}
        />

        <div className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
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

        <div className="absolute top-2 right-2 flex flex-col gap-1">
          <Button
            variant="secondary"
            size="icon"
            className={`w-7 h-7 rounded-full backdrop-blur-md border transition-colors duration-200 ${
              inWishlist
                ? "bg-gradient-to-r from-rose-500 to-pink-500 border-rose-400/50 text-white"
                : "bg-white/80 border-purple-200/50 text-purple-600 hover:bg-gradient-to-r hover:from-rose-500 hover:to-pink-500 hover:text-white"
            }`}
            onClick={(e) => onWishlistToggle(e, product)}
          >
            <Heart size={12} fill={inWishlist ? "currentColor" : "none"} />
          </Button>

          <Button
            variant="secondary"
            size="icon"
            className="w-7 h-7 rounded-full bg-white/80 backdrop-blur-md border-purple-200/50 text-purple-600 hover:bg-gradient-to-r hover:from-purple-500 hover:to-pink-500 hover:text-white transition-colors duration-200"
            onClick={(e) => {
              e.stopPropagation();
              onClick(product._id);
            }}
          >
            <Eye size={12} />
          </Button>
        </div>
      </div>

      <div className="p-2 sm:p-3 md:p-4 lg:p-3 xl:p-4 flex-grow flex flex-col bg-gradient-to-br from-white/60 to-purple-50/40 backdrop-blur-sm">
        <div className="mb-2">
          <h3
            className="font-bold text-xs sm:text-sm md:text-base lg:text-sm xl:text-base text-gray-800 line-clamp-2 leading-tight cursor-pointer hover:text-purple-700 transition-colors mb-1 min-h-[32px]"
            onClick={() => onClick(product._id)}
          >
            {product.Product_name}
          </h3>
          <div className="flex items-center justify-between">
            {product.category && (
              <span className="text-[9px] text-purple-700 bg-gradient-to-r from-purple-100/80 to-pink-100/80 px-1.5 py-0.5 rounded-full border border-purple-200/50 truncate">
                {product.category}
              </span>
            )}
          </div>
        </div>

        <div className="mt-auto">
          <RatingStars rating={product.Product_rating || 4.5} />
          <div className="flex items-center gap-1.5 mb-2">
            <span className="text-sm sm:text-base md:text-lg lg:text-base xl:text-lg font-bold bg-gradient-to-r from-purple-700 via-purple-600 to-pink-600 bg-clip-text text-transparent">
              {currency(product.Product_price)}
            </span>
            {discount > 0 && (
              <span className="text-[10px] md:text-xs text-gray-500 line-through bg-gray-100/50 px-1.5 py-0.5 rounded-full">
                {currency(originalPrice)}
              </span>
            )}
          </div>

          <Button
            className="w-full rounded-xl py-2 text-[10px] md:text-xs font-semibold bg-gradient-to-r from-purple-600 via-purple-500 to-pink-500 text-white hover:from-purple-700 hover:via-purple-600 hover:to-pink-600 transition-transform duration-200 border border-purple-400/20"
            onClick={() => onAddToCart(product)}
          >
            <ShoppingCart size={12} className="mr-1" />
            Add to Cart
          </Button>
        </div>
      </div>
    </div>
  );
});

const FeaturedProducts: React.FC<FeaturedProductsProps> = ({
  className = "",
  initialLimit = 10,
  loadMoreCount = 10,
}) => {
  const [products, setProducts] = useState<ApiProduct[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadingMore, setLoadingMore] = useState<boolean>(false);
  const [hasMore, setHasMore] = useState<boolean>(true);
  const [totalProducts, setTotalProducts] = useState<number>(0);

  const { toggleWishlist, isInWishlist } = useWishlist();
  const { addToCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  const fetchProducts = useCallback(
    async (limit: number, skip: number = 0, append: boolean = false): Promise<void> => {
      try {
        append ? setLoadingMore(true) : setLoading(true);
        const res: AxiosResponse<ProductsApiResponse> = await axios.get(
          `${API_URL}/api/getproducts?limit=${limit}&skip=${skip}`,
          { timeout: 10000 }
        );
        const incoming = res.data.products || [];

        setProducts((prev) => {
          const map = new Map(prev.map((p) => [p._id, p]));
          for (const p of incoming) map.set(p._id, p);
          return append ? Array.from(map.values()) : incoming;
        });

        if (typeof res.data.totalProducts === "number") {
          setTotalProducts(res.data.totalProducts);
          const estimated = (append ? products.length : 0) + incoming.length;
          setHasMore(estimated < res.data.totalProducts);
        } else {
          const hasMoreProducts = incoming.length === limit;
          setHasMore(hasMoreProducts);
          setTotalProducts((append ? products.length : 0) + incoming.length + (hasMoreProducts ? 1 : 0));
        }
      } catch (err) {
        console.error("Error loading products:", err);
        toast({
          title: "Error",
          description: "Failed to load products. Please try again.",
          variant: "destructive",
        });
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  useEffect(() => {
    fetchProducts(initialLimit, 0, false);
  }, [initialLimit, fetchProducts]);

  const handleLoadMore = useCallback((): void => {
    fetchProducts(loadMoreCount, products.length, true);
  }, [fetchProducts, loadMoreCount, products.length]);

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
        description: wasInWishlist
          ? `${product.Product_name} removed from your wishlist`
          : `${product.Product_name} added to your wishlist`,
        duration: 1600,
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
        duration: 2000,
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
    () => products.filter((p) => p.Product_available),
    [products]
  );

  const remainingProducts = Math.max(0, totalProducts - products.length);
  const productsToLoad = hasMore
    ? remainingProducts > 0
      ? Math.min(loadMoreCount, remainingProducts)
      : loadMoreCount
    : 0;

  if (loading) {
    return (
      <section className={`py-8 sm:py-16 ${className}`}>
        <div className="container mx-auto px-3 sm:px-4 lg:px-6">
          <div className="text-center mb-8 sm:mb-12">
            <div className="h-6 sm:h-8 bg-gradient-to-r from-purple-200 to-pink-200 rounded-full animate-pulse mx-auto mb-4 max-w-xs"></div>
            <div className="h-3 sm:h-4 bg-purple-100 rounded animate-pulse mx-auto max-w-md"></div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {Array.from({ length: 10 }).map((_, index) => (
              <div key={index} className="bg-white rounded-xl p-3 shadow-lg animate-pulse">
                <div className="aspect-square bg-gradient-to-br from-purple-100 to-pink-100 rounded-xl mb-3"></div>
                <div className="h-3 bg-purple-100 rounded mb-2"></div>
                <div className="h-4 bg-gradient-to-r from-purple-200 to-pink-200 rounded mb-3"></div>
                <div className="h-8 bg-purple-100 rounded-lg"></div>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (!visibleProducts.length) {
    return (
      <section className={`py-8 sm:py-16 ${className}`}>
        <div className="container mx-auto px-3 sm:px-4 lg:px-6 text-center">
          <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-3xl p-12">
            <Sparkles className="w-16 h-16 text-purple-400 mx-auto mb-4" />
            <h3 className="text-2xl font-bold text-gray-800 mb-2">No Products Available</h3>
            <p className="text-base text-gray-600">Check back soon for our latest collections!</p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className={`py-8 sm:py-12 bg-gradient-to-br from-purple-100/60 via-purple-50/40 to-pink-100/50 ${className}`}>
      <div className="container mx-auto px-3 sm:px-4 lg:px-6">
        <div className="text-center mb-6 sm:mb-8">
          <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold bg-gradient-to-r from-purple-600 via-pink-600 to-purple-800 bg-clip-text text-transparent mb-3 sm:mb-4 leading-tight px-2">
            New Arrivals
          </h2>
          {totalProducts > 0 && (
            <p className="text-xs sm:text-sm text-purple-600 px-2">
              Showing {visibleProducts.length} {totalProducts > products.length ? `of ${totalProducts}` : ""} products
            </p>
          )}
        </div>

        {/* Responsive grid: 2 on mobile, 3 md, 4 lg, 5 xl */}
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
        </div>

        {hasMore && (
          <div className="text-center px-3 mt-10">
            <Button
              variant="outline"
              size="lg"
              className="rounded-full px-12 py-6 border-2 border-purple-200 bg-white/50 backdrop-blur-sm text-purple-700 font-semibold hover:bg-gradient-to-r hover:from-purple-500 hover:to-pink-500 hover:text-white transition-transform duration-200 disabled:opacity-50"
              onClick={handleLoadMore}
              disabled={loadingMore}
            >
              {loadingMore ? (
                <>
                  <div className="w-5 h-5 border-2 border-purple-300 border-t-purple-600 rounded-full animate-spin mr-2" />
                  Loading...
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5 mr-2" />
                  View {Math.max(0, Math.min(loadMoreCount, Math.max(0, totalProducts - products.length)))} More Product
                  {Math.max(0, Math.min(loadMoreCount, Math.max(0, totalProducts - products.length))) !== 1 ? "s" : ""}
                </>
              )}
            </Button>
          </div>
        )}

        {!hasMore && products.length > initialLimit && (
          <div className="text-center px-3 mt-6">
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

export default FeaturedProducts;
