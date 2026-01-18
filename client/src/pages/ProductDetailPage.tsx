import React, { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import axiosInstance from "@/utils/axiosConfig";
import {
  Heart,
  ChevronRight,
  X,
  Truck,
  Shield,
  RotateCcw,
  ZoomIn,
  Check,
  ShoppingCart,
  Award,
  Minus,
  Plus,
  Star,
  ChevronLeft,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { useCart } from "@/components/CartContext";
import { useWishlist } from "@/components/WishlistContext";
import { useAuth } from "@/components/AuthContext";
import { toast } from "@/hooks/use-toast";
import { motion } from "framer-motion";

interface Product {
  _id: string;
  Product_name: string;
  Product_discription: string;
  Product_price: number;
  Product_image: string[];
  Product_category: {
    category: string;
    slug: string;
  };
  Product_available?: boolean;
}

const ProductDetailPage: React.FC = () => {
  const { productId } = useParams<{ productId: string }>();
  const navigate = useNavigate();

  const [product, setProduct] = useState<Product | null>(null);
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [quantity, setQuantity] = useState<number>(1);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("description");
  const [showImageModal, setShowImageModal] = useState(false);

  const { addToCart } = useCart();
  const { toggleWishlist, isInWishlist } = useWishlist();
  const { user } = useAuth();

  // Transform product shape to match wishlist format
  const transformProductForWishlist = (prod: Product) => ({
    _id: prod._id,
    Product_name: prod.Product_name,
    Product_price: prod.Product_price,
    Product_image: prod.Product_image,
    category: prod.Product_category?.category,
    description: prod.Product_discription,
    Product_available: prod.Product_available,
  });

  // Transform product for cart
  const transformProductForCart = (prod: Product, qty: number = 1) => {
    return {
      id: parseInt(prod._id.slice(-8), 16),
      _id: prod._id,
      name: prod.Product_name,
      Product_name: prod.Product_name,
      price: `₹${prod.Product_price}`,
      Product_price: prod.Product_price,
      originalPrice: `₹${Math.round(prod.Product_price * 1.3)}`,
      image: prod.Product_image[0] || "",
      Product_image: prod.Product_image,
      isNew: false,
      quantity: qty,
      Product_available: prod.Product_available,
    };
  };

  // Wishlist toggle handler
  const handleWishlistToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!product) return;

    if (user) {
      const wasInWishlist = isInWishlist(product._id);
      const transformedProduct = transformProductForWishlist(product);
      toggleWishlist(transformedProduct);

      toast({
        title: wasInWishlist ? "Removed from wishlist" : "Added to wishlist",
        description: wasInWishlist
          ? `${product.Product_name} removed from your wishlist`
          : `${product.Product_name} added to your wishlist`,
        duration: 2000,
      });
    } else {
      navigate("/login");
    }
  };

  // Buy-now handler
  const handleBuyNow = () => {
    if (!product) return;

    const cartProduct = transformProductForCart(product, quantity);
    addToCart(cartProduct);

    toast({
      title: "Added to cart",
      description: `${quantity} × ${product.Product_name} added to your cart`,
      duration: 2000,
    });

    navigate("/cart");
  };

  // Fetch product and related products
  useEffect(() => {
    const fetchProduct = async () => {
      try {
        // ✅ Use axiosInstance with proper query parameter format
        const res = await axiosInstance.get(`/api/getproductbyid?id=${productId.trim()}`);
        
        
        if (res.data?.product) {
          setProduct(res.data.product);
          setSelectedImage(res.data.product.Product_image[0]);

        // Fetch related products from the same category
        try {
           const relatedRes = await axiosInstance.get(
              `/api/getproducts?category=${res.data.product.Product_category.slug}&limit=8`
            );
            
            
            // ✅ Handle both 'products' and 'product' fields in response
            const productsArray = relatedRes.data.products || relatedRes.data.product || [];
          // Filter out current product from related products
          const filtered = relatedRes.data.products?.filter(
            (p: Product) => p._id !== res.data.product._id
          ) || [];
          setRelatedProducts(filtered.slice(0, 6));
          } catch (relatedError) {
            console.error("Failed to load related products:", relatedError);
            setRelatedProducts([]); // Set empty array on error
          }
        } else {
          console.warn('⚠️ No product data in response:', res.data);
          setProduct(null);
        }
      } catch (error) {
        console.error("❌ Failed to load product:", error);
        setProduct(null);
        
        // ✅ Show user-friendly error toast
        toast({
          title: "Error loading product",
          description: "Failed to load product details. Please try again.",
          duration: 3000,
        });
      } finally {
        setLoading(false);
      }
    };

    fetchProduct();
  }, [productId, toast]);


  useEffect(() => {
  window.scrollTo({
    top: 0,
    behavior: 'smooth'
  });
}, [productId]);

  const originalPrice = product ? Math.round(product.Product_price * 1.3) : 0;
  const discount = product
    ? Math.round(((originalPrice - product.Product_price) / originalPrice) * 100)
    : 0;

  // Related Product Card Component
  const RelatedProductCard = ({ product: relatedProduct }: { product: Product }) => (
    <motion.div
      whileHover={{ y: -5 }}
      className="flex-shrink-0 w-40 xs:w-44 sm:w-48 md:w-52 cursor-pointer"
      onClick={() => navigate(`/product/${relatedProduct._id}`)}
    >
      <Card className="h-full border-0 shadow-md hover:shadow-xl transition-all duration-300 overflow-hidden bg-white">
        <div className="relative aspect-square overflow-hidden">
          <img
            src={relatedProduct.Product_image[0] || "/fallback.jpg"}
            alt={relatedProduct.Product_name}
            className="w-full h-full object-cover transition-transform duration-300 hover:scale-110"
            onError={(e) => (e.currentTarget.src = "/fallback.jpg")}
          />
          <Button
            variant="ghost"
            size="icon"
            className="absolute top-2 right-2 w-8 h-8 rounded-full bg-white/90 hover:bg-white shadow-md"
            onClick={(e) => {
              e.stopPropagation();
              if (user) {
                toggleWishlist(transformProductForWishlist(relatedProduct));
              } else {
                navigate("/login");
              }
            }}
          >
            <Heart
              size={14}
              className={`${
                isInWishlist(relatedProduct._id)
                  ? "fill-pink-500 text-pink-500"
                  : "text-gray-400"
              }`}
            />
          </Button>
        </div>
        <CardContent className="p-3 sm:p-4">
          <h3 className="font-semibold text-sm sm:text-base text-gray-900 line-clamp-2 mb-2 leading-tight">
            {relatedProduct.Product_name}
          </h3>
          
          <div className="flex items-center justify-between">
            <div className="flex flex-col">
              <span className="font-bold text-purple-600 text-sm sm:text-base">
                ₹{relatedProduct.Product_price.toLocaleString()}
              </span>
              <span className="text-xs text-gray-400 line-through">
                ₹{Math.round(relatedProduct.Product_price * 1.3).toLocaleString()}
              </span>
            </div>
            <Badge className="bg-green-100 text-green-800 text-xs px-2 py-1">
              {Math.round(((Math.round(relatedProduct.Product_price * 1.3) - relatedProduct.Product_price) / Math.round(relatedProduct.Product_price * 1.3)) * 100)}% OFF
            </Badge>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );

    if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 to-pink-50">
        <div className="text-center space-y-4 px-4">
          <div className="animate-spin rounded-full h-12 w-12 sm:h-16 sm:w-16 border-4 border-purple-100 border-t-purple-400 mx-auto"></div>
          <p className="text-purple-600 font-medium text-base sm:text-lg">
            Loading product details...
          </p>
        </div>
      </div>
    );
  }

  // ✅ Enhanced not found state
  if (!product) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 to-pink-50 p-4">
        <Card className="p-6 sm:p-8 text-center max-w-md w-full shadow-2xl border-0 bg-white">
          <CardContent className="space-y-6">
            <div className="w-16 h-16 sm:w-20 sm:h-20 mx-auto bg-pink-50 rounded-full flex items-center justify-center">
              <X className="text-pink-400 w-8 h-8 sm:w-10 sm:h-10" />
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-gray-900">
              Product Not Found
            </h2>
            <p className="text-gray-600 text-sm sm:text-base">
              The product you're looking for doesn't exist or has been removed.
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <Button
                onClick={() => navigate("/")}
                className="flex-1 bg-gradient-to-r from-purple-400 to-pink-400 hover:from-purple-500 hover:to-pink-500 text-white border-0"
              >
                Browse Products
              </Button>
              <Button
                variant="outline"
                onClick={() => navigate(-1)}
                className="flex-1 border-purple-200 text-purple-600 hover:bg-purple-50"
              >
                Go Back
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <>
      {/* ✅ Add responsive CSS for ultra-small screens */}
      <style>{`
        @media (max-width: 360px) {
          .container {
            padding-left: 8px;
            padding-right: 8px;
          }
        }
        
        .xs\\:w-44 {
          @media (min-width: 380px) {
            width: 11rem;
          }
        }
        
        .line-clamp-2 {
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
        
        .line-clamp-3 {
          display: -webkit-box;
          -webkit-line-clamp: 3;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
      `}</style>

      <div className="min-h-screen bg-gradient-to-br from-purple-50 to-pink-50">
        {/* Image Zoom Modal - Enhanced for mobile */}
        {showImageModal && (
          <div
            className="fixed inset-0 bg-black/95 z-50 flex items-center justify-center p-2 sm:p-4 backdrop-blur-sm"
            onClick={() => setShowImageModal(false)}
          >
            <div
              className="relative w-full max-w-5xl max-h-full"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={() => setShowImageModal(false)}
                className="absolute -top-10 sm:-top-16 right-0 text-white hover:text-gray-300 transition-colors bg-black/50 backdrop-blur-sm rounded-full p-2 sm:p-3 z-10"
              >
                <X size={20} className="sm:w-6 sm:h-6" />
              </button>

              <div className="relative bg-white rounded-lg sm:rounded-2xl overflow-hidden shadow-2xl">
                <img
                  src={selectedImage!}
                  alt="Product zoom view"
                  className="w-full max-h-[80vh] sm:max-h-[85vh] object-contain"
                  onError={(e) => (e.currentTarget.src = "/fallback.jpg")}
                />
              </div>

              <div className="flex justify-center mt-3 sm:mt-6 space-x-2 sm:space-x-3 max-w-full overflow-x-auto px-2">
                {product.Product_image.map((img, idx) => (
                  <button
                    key={idx}
                    onClick={() => setSelectedImage(img)}
                    className={`flex-shrink-0 w-12 h-12 sm:w-20 sm:h-20 rounded-lg sm:rounded-xl overflow-hidden border-2 sm:border-3 transition-all ${
                      selectedImage === img
                        ? "border-purple-400 ring-2 sm:ring-4 ring-purple-300/50"
                        : "border-white/50 hover:border-purple-300"
                    }`}
                  >
                    <img
                      src={img}
                      alt={`View ${idx + 1}`}
                      className="w-full h-full object-cover"
                      onError={(e) => (e.currentTarget.src = "/fallback.jpg")}
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        <div className="max-w-7xl mx-auto px-2 sm:px-4 lg:px-8 py-3 sm:py-8">
          {/* ✅ Enhanced mobile breadcrumb */}
          <nav className="flex items-center space-x-1 text-xs sm:text-sm text-purple-400 mb-3 sm:mb-8 overflow-x-auto pb-1">
            <Link
              to="/"
              className="hover:text-purple-600 transition-colors font-medium whitespace-nowrap"
            >
              Home
            </Link>
            <ChevronRight size={12} className="sm:w-4 sm:h-4 flex-shrink-0" />
            <Link
              to={`/category/${product.Product_category.slug}`}
              className="hover:text-purple-600 transition-colors font-medium whitespace-nowrap"
            >
              {product.Product_category.category}
            </Link>
            <ChevronRight size={12} className="sm:w-4 sm:h-4 flex-shrink-0" />
            <span className="text-gray-900 font-medium truncate">
              {product.Product_name}
            </span>
          </nav>

          {/* ✅ Enhanced mobile-first layout */}
          <div className="space-y-4 sm:space-y-6 lg:grid lg:grid-cols-2 lg:gap-8 xl:gap-12 lg:space-y-0">
            {/* Images Section - Enhanced for mobile */}
            <div className="space-y-3 sm:space-y-4">
              <Card className="overflow-hidden border-0 shadow-lg sm:shadow-xl bg-white">
                <div className="relative group aspect-square">
                  <img
                    src={selectedImage || "/fallback.jpg"}
                    alt={product.Product_name}
                    className="w-full h-full object-cover"
                    onError={(e) => (e.currentTarget.src = "/fallback.jpg")}
                  />

                  {/* Enhanced zoom overlay */}
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/5 transition-all duration-300 flex items-center justify-center">
                    <button
                      onClick={() => setShowImageModal(true)}
                      className="opacity-70 sm:opacity-0 group-hover:opacity-100 bg-white/95 hover:bg-white p-2.5 sm:p-3 rounded-full shadow-lg transition-all duration-300 transform scale-90 group-hover:scale-100"
                    >
                      <ZoomIn size={18} className="sm:w-5 sm:h-5 text-purple-500" />
                    </button>
                  </div>

                  {/* Enhanced status badges */}
                  <div className="absolute top-2.5 sm:top-4 left-2.5 sm:left-4 flex flex-col gap-1.5 sm:gap-2">
                    {discount > 0 && (
                      <Badge className="bg-gradient-to-r from-pink-500 to-rose-500 text-white font-semibold px-2 py-1 sm:px-3 sm:py-1.5 shadow-lg text-xs sm:text-sm">
                        {discount}% OFF
                      </Badge>
                    )}
                    <Badge
                      className={`font-semibold px-2 py-1 sm:px-3 sm:py-1.5 shadow-lg text-xs sm:text-sm ${
                        product.Product_available
                          ? "bg-gradient-to-r from-green-500 to-emerald-500 text-white"
                          : "bg-gradient-to-r from-gray-400 to-gray-500 text-white"
                      }`}
                    >
                      <div className="flex items-center gap-1">
                        {product.Product_available ? (
                          <>
                            <Check size={12} className="sm:w-3 sm:h-3" />
                            <span className="hidden xs:inline">In Stock</span>
                            <span className="xs:hidden">Available</span>
                          </>
                        ) : (
                          <span>Out of Stock</span>
                        )}
                      </div>
                    </Badge>
                  </div>
                </div>
              </Card>

              {/* ✅ Enhanced thumbnail gallery */}
              <div className="grid grid-cols-4 gap-1.5 sm:gap-2 md:gap-3">
                {product.Product_image.map((img, idx) => (
                  <Card
                    key={idx}
                    className={`overflow-hidden cursor-pointer border-2 transition-all duration-300 hover:scale-105 ${
                      selectedImage === img
                        ? "border-purple-400 ring-2 ring-purple-200 shadow-lg"
                        : "border-purple-100 hover:border-purple-300 hover:shadow-md"
                    }`}
                    onClick={() => setSelectedImage(img)}
                  >
                    <div className="aspect-square">
                      <img
                        src={img}
                        alt={`View ${idx + 1}`}
                        className="w-full h-full object-cover"
                        onError={(e) => (e.currentTarget.src = "/fallback.jpg")}
                      />
                    </div>
                  </Card>
                ))}
              </div>
            </div>

            {/* ✅ Enhanced product info section */}
            <div className="space-y-4 sm:space-y-6">
              <Card className="p-3 sm:p-4 lg:p-6 border-0 shadow-lg sm:shadow-xl bg-white">
                <CardContent className="p-0 space-y-3 sm:space-y-4">
                  {/* Header - Enhanced mobile layout */}
                  <div className="flex justify-between items-start gap-2 sm:gap-4">
                    <div className="flex-1 min-w-0">
                      <Badge
                        variant="outline"
                        className="mb-2 text-purple-600 border-purple-200 bg-purple-50 text-xs sm:text-sm"
                      >
                        {product.Product_category.category}
                      </Badge>
                      <h1 className="text-lg sm:text-xl lg:text-2xl xl:text-3xl font-bold text-gray-900 leading-tight">
                        {product.Product_name}
                      </h1>
                    </div>

                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={handleWishlistToggle}
                      className={`flex-shrink-0 w-9 h-9 sm:w-11 sm:h-11 rounded-full transition-all duration-200 ${
                        product && isInWishlist(product._id)
                          ? "text-pink-500 bg-pink-100 hover:bg-pink-200"
                          : "text-gray-400 hover:text-pink-500 hover:bg-pink-100"
                      }`}
                    >
                      <Heart
                        size={16}
                        className={`sm:w-5 sm:h-5 transition-all duration-200 ${
                          product && isInWishlist(product._id) ? "fill-current" : ""
                        }`}
                      />
                    </Button>
                  </div>

                  {/* ✅ Enhanced price section */}
                  <div className="space-y-2 py-3 sm:py-4 px-3 sm:px-4 bg-gradient-to-r from-purple-50 to-pink-50 rounded-lg sm:rounded-xl border border-purple-100">
                    <div className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-3">
                      <span className="text-xl sm:text-2xl lg:text-3xl font-bold text-purple-600">
                        ₹{product.Product_price.toLocaleString()}
                      </span>
                      {discount > 0 && (
                        <div className="flex items-center gap-2">
                          <span className="text-base sm:text-lg text-gray-400 line-through">
                            ₹{originalPrice.toLocaleString()}
                          </span>
                          <Badge className="bg-green-100 text-green-800 font-semibold text-xs">
                            Save ₹{(originalPrice - product.Product_price).toLocaleString()}
                          </Badge>
                        </div>
                      )}
                    </div>
                    <p className="text-xs text-gray-600">
                      Inclusive of all taxes • Free delivery 
                    </p>
                  </div>

                  {/* ✅ Enhanced quantity & actions */}
                  <div className="space-y-3 sm:space-y-4 pt-1 sm:pt-2">
                    <div className="flex flex-col xs:flex-row xs:items-center gap-2 sm:gap-3">
                      <label className="text-gray-700 font-medium text-sm">Quantity:</label>
                      <div className="flex items-center border-2 border-purple-200 rounded-lg overflow-hidden w-fit">
                        <button
                          onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                          className="px-3 py-2 bg-purple-50 hover:bg-purple-100 text-purple-700 transition-colors font-medium disabled:opacity-50"
                          disabled={quantity <= 1}
                        >
                          <Minus size={14} />
                        </button>
                        <span className="px-4 sm:px-5 py-2 bg-white border-x-2 border-purple-200 font-semibold min-w-[45px] text-center">
                          {quantity}
                        </span>
                        <button
                          onClick={() => setQuantity((q) => Math.min(10, q + 1))}
                          className="px-3 py-2 bg-purple-50 hover:bg-purple-100 text-purple-700 transition-colors font-medium disabled:opacity-50"
                          disabled={quantity >= 10}
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                    </div>

                    <Button
                      onClick={handleBuyNow}
                      disabled={!product.Product_available}
                      className="w-full h-11 sm:h-12 text-sm sm:text-base font-semibold bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 shadow-lg hover:shadow-xl transition-all duration-300 border-0 disabled:opacity-50"
                    >
                      {product.Product_available ? (
                        <>
                          <ShoppingCart className="mr-2" size={16} />
                          Buy Now - ₹{(product.Product_price * quantity).toLocaleString()}
                        </>
                      ) : (
                        "Currently Unavailable"
                      )}
                    </Button>
                  </div>

                  {/* ✅ Enhanced description preview */}
                  <div className="pt-3 sm:pt-4 border-t border-purple-100">
                    <p className="text-sm text-gray-700 leading-relaxed line-clamp-3">
                      {product.Product_discription}
                    </p>
                  </div>
                </CardContent>
              </Card>

              {/* ✅ Enhanced trust indicators */}
              <Card className="p-3 sm:p-4 border-0 shadow-lg bg-white">
                <CardContent className="p-0">
                  <h3 className="text-sm sm:text-base font-semibold text-gray-900 mb-3 flex items-center gap-2">
                    <Award size={16} className="text-purple-500" />
                    Why Choose Us
                  </h3>
                  <div className="grid grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-2 sm:gap-3">
                    {[
                      {
                        title: "Free Shipping",
                        icon: <Truck size={14} />,
                        desc: "Free delivery ",
                        color: "text-blue-500 bg-blue-50",
                      },
                      {
                        title: "Quality Guarantee",
                        icon: <Award size={14} />,
                        desc: "1 year manufacturer warranty",
                        color: "text-green-500 bg-green-50",
                      },
                      {
                        title: "Easy Returns",
                        icon: <RotateCcw size={14} />,
                        desc: "Hassle-free 7-day return policy",
                        color: "text-purple-500 bg-purple-50",
                      },
                      {
                        title: "Secure Payment",
                        icon: <Shield size={14} />,
                        desc: "100% secure payment processing",
                        color: "text-pink-500 bg-pink-50",
                      },
                    ].map((feature, idx) => (
                      <div
                        key={idx}
                        className="flex items-start gap-2 sm:gap-3 p-2 sm:p-3 rounded-lg hover:bg-purple-50/50 transition-colors"
                      >
                        <div className={`p-1.5 sm:p-2 rounded-lg ${feature.color}`}>
                          {feature.icon}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-gray-900 text-xs sm:text-sm">
                            {feature.title}
                          </p>
                          <p className="text-xs text-gray-600 leading-tight">
                            {feature.desc}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* ✅ Enhanced product details tabs (removed care guide) */}
          <Card className="mt-6 sm:mt-12 border-0 shadow-lg sm:shadow-xl bg-white overflow-hidden">
            <div className="border-b border-purple-100">
              <div className="flex overflow-x-auto">
                {[
                  { key: "description", label: "Description" },
                  { key: "specifications", label: "Details" },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    onClick={() => setActiveTab(tab.key)}
                    className={`px-4 sm:px-6 lg:px-8 py-3 sm:py-4 font-semibold text-sm whitespace-nowrap transition-all duration-300 relative ${
                      activeTab === tab.key
                        ? "text-purple-600 bg-purple-50 border-b-2 sm:border-b-3 border-purple-500"
                        : "text-gray-600 hover:text-purple-600 hover:bg-purple-50/50"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <CardContent className="p-3 sm:p-4 lg:p-6">
              {activeTab === "description" && (
                <div className="prose prose-gray max-w-none">
                  <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-3">
                    Product Description
                  </h3>
                  <div className="text-sm sm:text-base text-gray-700 leading-relaxed whitespace-pre-line">
                    {product.Product_discription}
                  </div>
                  <div className="mt-4 sm:mt-6 p-3 sm:p-4 bg-purple-50 rounded-lg border-l-4 border-purple-400">
                    <p className="text-purple-800 text-sm">
                      <strong>Quality Guarantee:</strong> This product comes with our quality
                      guarantee and customer satisfaction promise.
                    </p>
                  </div>
                </div>
              )}

              {activeTab === "specifications" && (
                <div>
                  <h3 className="text-base sm:text-lg font-semibold text-gray-900 mb-4">
                    Product Details
                  </h3>
                  <div className="space-y-4 sm:space-y-6">
                    <div className="space-y-2 sm:space-y-3">
                      {[
                        { label: "Category", value: product.Product_category.category },
                        {
                          label: "Price",
                          value: `₹${product.Product_price.toLocaleString()}`,
                          highlight: true,
                        },
                        {
                          label: "Availability",
                          value: product.Product_available ? "In Stock" : "Out of Stock",
                          status: product.Product_available ? "success" : "error",
                        },
                        { label: "Warranty", value: "1 Year Manufacturer" },
                        { label: "Return Policy", value: "7 Days Easy Return" },
                        { label: "Shipping", value: "Free above ₹500" },
                      ].map((spec, idx) => (
                        <div
                          key={idx}
                          className="flex justify-between items-center py-2 border-b border-purple-100"
                        >
                          <span className="font-medium text-gray-600 text-sm">
                            {spec.label}:
                          </span>
                          <span
                            className={`font-semibold text-sm ${
                              spec.highlight
                                ? "text-purple-600"
                                : spec.status === "success"
                                ? "text-green-600"
                                : spec.status === "error"
                                ? "text-red-600"
                                : "text-gray-900"
                            }`}
                          >
                            {spec.value}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* ✅ You May Also Like Section */}
          {relatedProducts.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="mt-8 sm:mt-16"
            >
              <div className="mb-4 sm:mb-6 px-1">
                <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-900 mb-2">
                  You May Also Like
                </h2>
                <p className="text-sm sm:text-base text-gray-600">
                  Discover more products from the same category
                </p>
              </div>

              <div className="relative">
                <div className="flex gap-3 sm:gap-4 overflow-x-auto pb-4 px-1 scrollbar-hide">
                  {relatedProducts.map((relatedProduct) => (
                    <RelatedProductCard key={relatedProduct._id} product={relatedProduct} />
                  ))}
                </div>

                {/* Gradient fade effect */}
                <div className="absolute right-0 top-0 bottom-4 w-8 sm:w-12 bg-gradient-to-l from-purple-50 to-transparent pointer-events-none"></div>
              </div>

              <div className="text-center mt-4 sm:mt-6">
                <Button
                  variant="outline"
                  onClick={() => navigate(`/category/${product.Product_category.slug}`)}
                  className="border-purple-200 text-purple-600 hover:bg-purple-50"
                >
                  View All {product.Product_category.category} Products
                  <ChevronRight size={16} className="ml-2" />
                </Button>
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </>
  );
};

export default ProductDetailPage;

