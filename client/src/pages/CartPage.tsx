import React, { useState, useEffect } from "react";
import { useCart } from "../components/CartContext";
import { Button } from "../components/ui/button";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/components/AuthContext";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { useToast } from "@/hooks/use-toast";
import axiosInstance from "@/utils/axiosConfig";
import { motion, AnimatePresence } from "framer-motion";
import { X, Minus, Plus, Trash2, ShoppingBag, Truck, Lock } from "lucide-react";

// New imports for phone verification and payment processing
import { usePhoneVerification } from "@/hooks/usePhoneVerification";
import { usePaymentProcessing } from "@/hooks/usePaymentProcessing";
import PhoneVerificationModal from "@/components/PhoneVerificationModal";

const CartPage = () => {
  const { cart, removeCart, clearCart, updateQuantity, getCartTotal } = useCart();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  
  // Add phone verification and payment processing hooks
  const phoneVerification = usePhoneVerification();
  const { checkoutLoading, processPayment } = usePaymentProcessing();
  
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<"cod" | "online" | null>(null);
  const [shippingAddress, setShippingAddress] = useState({
    fullName: "",
    address: "",
    city: "",
    state: "",
    pinCode: "",
    phone: ""
  });

  const getProductId = (item: any) => item._id || item.id;

  const totalPrice = getCartTotal();
  
  // ✅ UPDATED: Free delivery for BOTH methods if cart value >= 500
  const getDeliveryCharge = (paymentMethod: "cod" | "online" | null = selectedPaymentMethod) => {
    const FREE_DELIVERY_THRESHOLD = 999;
    
    // Free delivery for both COD and Online if cart value >= 500
    if (totalPrice >= FREE_DELIVERY_THRESHOLD) {
      return 0;
    }
    
    // Delivery charge if cart value < 500
    return 80;
  };

  const DELIVERY_CHARGE = getDeliveryCharge();
  const FREE_DELIVERY_THRESHOLD = 999;
  const freeDeliveryGap = Math.max(0, FREE_DELIVERY_THRESHOLD - totalPrice);
  const isFreeDelivery = totalPrice >= FREE_DELIVERY_THRESHOLD;

  // Phone verification success handler
  useEffect(() => {
    if (phoneVerification.phoneVerified) {
      setShippingAddress(prev => ({
        ...prev,
        phone: phoneVerification.phoneNumber
      }));
      setIsCheckingOut(true);
    }
  }, [phoneVerification.phoneVerified, phoneVerification.phoneNumber]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setShippingAddress(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleQuantityChange = (productId: number | string, newQuantity: number) => {
    if (newQuantity < 1) {
      removeCart(productId);
      toast({
        title: "Item removed",
        description: "Item has been removed from your cart",
        variant: "default"
      });
    } else {
      updateQuantity(productId, newQuantity);
    }
  };

  const handleProductClick = (productId: number | string) => {
    const id = typeof productId === 'string' ? productId : productId.toString();
    navigate(`/product/${id}`);
  };

  // Updated checkout initiation
  const startCheckout = () => {
    if (!user) {
      toast({
        title: "Please login",
        description: "You need to be logged in to checkout",
        variant: "destructive",
      });
      navigate("/login");
      return;
    }
    
    if (cart.length === 0) {
      toast({
        title: "Cart is empty",
        description: "Add items to your cart before checkout",
        variant: "destructive",
      });
      return;
    }
    
    phoneVerification.setShowPhoneVerification(true);
  };

  // ✅ UPDATED: Payment selection handler with dynamic delivery charge
  const handlePaymentSelection = async (paymentMethod: "cod" | "online") => {
    const requiredFields = ["fullName", "address", "city", "state", "pinCode", "phone"];
    const missingFields = requiredFields.filter(
      (field) => !shippingAddress[field].trim()
    );

    if (missingFields.length > 0) {
      toast({
        title: "Missing Information",
        description: "Please fill in all shipping address fields",
        variant: "destructive",
      });
      return;
    }

    if (!phoneVerification.phoneVerified) {
      toast({
        title: "Phone Not Verified",
        description: "Please verify your phone number first",
        variant: "destructive",
      });
      return;
    }

    const orderItems = cart.map(item => ({
      productId: item._id || item.id,
      quantity: item.quantity || 1,
      price: parseFloat(String(item.price).replace(/[^0-9.-]+/g, "")),
      name: item.name || item.Product_name,
      image: item.image || (item.Product_image && item.Product_image[0])
    }));

    // ✅ Calculate delivery charge based on cart total
    const deliveryCharge = getDeliveryCharge(paymentMethod);

    const success = await processPayment(
      orderItems,
      shippingAddress,
      paymentMethod,
      {
        itemsTotal: totalPrice,
        deliveryCharge: deliveryCharge,
        totalAmount: totalPrice + deliveryCharge
      },
      "cart"
    );

    if (success) {
      clearCart();
      setIsCheckingOut(false);
      setSelectedPaymentMethod(null);
      phoneVerification.resetPhoneVerification();
    }
  };

  // ✅ UPDATED: Payment method selection handler
  const handlePaymentMethodSelect = (method: "cod" | "online") => {
    setSelectedPaymentMethod(method);
  };

  const getItemTotal = (item: any) => {
    if (!item || !item.price) return 0;
    const priceString = typeof item.price === 'string' ? item.price : String(item.price);
    const priceNumber = parseFloat(priceString.replace(/[^0-9.-]+/g, ""));
    if (isNaN(priceNumber)) return 0;
    const quantity = item.quantity || 1;
    return priceNumber * quantity;
  };

  const getItemUnitPrice = (item: any) => {
    if (!item || !item.price) return 0;
    const priceString = typeof item.price === 'string' ? item.price : String(item.price);
    const priceNumber = parseFloat(priceString.replace(/[^0-9.-]+/g, ""));
    return isNaN(priceNumber) ? 0 : priceNumber;
  };

  if (cart.length === 0) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-purple-50 to-white px-2 pt-16 pb-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center w-full max-w-xs"
        >
          <div className="bg-white p-4 sm:p-6 rounded-2xl shadow-xl border border-purple-100">
            <div className="mx-auto w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-purple-100 flex items-center justify-center mb-3 sm:mb-4">
              <ShoppingBag className="h-6 w-6 sm:h-8 sm:w-8 text-purple-600" />
            </div>
            <h1 className="text-lg sm:text-xl font-bold mb-2 text-gray-900">Your Cart is Empty</h1>
            <p className="text-gray-600 mb-4 text-xs sm:text-sm">
              Discover our beautiful jewelry collection.
            </p>
            <Button
              onClick={() => navigate("/")}
              className="w-full rounded-full px-4 py-2 sm:py-3 bg-gradient-to-r from-purple-600 to-purple-800 hover:from-purple-700 hover:to-purple-900 text-xs sm:text-sm font-semibold"
            >
              Explore Collection
            </Button>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <>
      <style>{`
        body, html { 
          overflow-x: hidden !important; 
          max-width: 100vw !important;
        }
        * {
          box-sizing: border-box;
        }
        @media (max-width: 375px) {
          .container {
            padding-left: 8px;
            padding-right: 8px;
          }
        }
      `}</style>
      
      <div className="min-h-screen bg-gradient-to-br from-purple-50 to-white pt-16 pb-6 px-2 xs:px-3 overflow-x-hidden">
        <div className="container mx-auto max-w-6xl">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-4 sm:mb-6"
          >
            <h1 className="text-lg sm:text-2xl md:text-3xl font-bold text-gray-900 mb-1 sm:mb-2">
              Your <span className="text-purple-600">Cart</span>
            </h1>
            <p className="text-gray-600 text-xs sm:text-sm">
              {cart.length} {cart.length === 1 ? 'item' : 'items'} ready for checkout
            </p>
          </motion.div>

          {/* ✅ UPDATED: Free delivery progress bar for BOTH payment methods */}
          {!isFreeDelivery && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-gradient-to-r from-yellow-50 to-orange-50 border border-yellow-200 rounded-lg sm:rounded-xl p-2 sm:p-3 mb-3 sm:mb-4"
            >
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-center gap-1 sm:gap-2 text-orange-700 text-xs sm:text-sm">
                  <Truck className="w-3 h-3 sm:w-4 sm:h-4 flex-shrink-0" />
                  <span className="font-semibold text-center">
                    Add ₹{freeDeliveryGap} more for <span className="text-orange-800 font-bold">FREE DELIVERY</span> 
                    <span className="text-orange-600"> (Both COD & Online)</span>
                  </span>
                </div>
                
                {/* Progress bar for both methods */}
                <div className="bg-orange-200 h-2 rounded-full relative overflow-hidden">
                  <div
                    className="bg-gradient-to-r from-orange-400 to-orange-500 h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${Math.min((totalPrice / FREE_DELIVERY_THRESHOLD) * 100, 100)}%`,
                    }}
                  />
                </div>
                <div className="text-[10px] text-orange-600 text-center">
                  {Math.round((totalPrice / FREE_DELIVERY_THRESHOLD) * 100)}% towards free delivery
                  {selectedPaymentMethod && (
                    <span className="font-medium"> ({selectedPaymentMethod === 'online' ? 'Online Payment' : 'COD'})</span>
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {/* ✅ UPDATED: COD delivery charge notice (only when applicable) */}
          {selectedPaymentMethod === "cod" && DELIVERY_CHARGE > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-gradient-to-r from-blue-50 to-blue-100 border border-blue-200 rounded-lg sm:rounded-xl p-2 sm:p-3 mb-3 sm:mb-4"
            >
              <div className="flex items-center justify-center gap-1 sm:gap-2 text-blue-700 text-xs sm:text-sm">
                <Truck className="w-3 h-3 sm:w-4 sm:h-4 flex-shrink-0" />
                <span className="font-semibold text-center">
                  Currently: <span className="text-blue-800 font-bold">₹{DELIVERY_CHARGE} Delivery Charge</span> 
                  <span className="text-blue-600"> (Add ₹{freeDeliveryGap} more for FREE DELIVERY)</span>
                </span>
              </div>
            </motion.div>
          )}

          {/* ✅ UPDATED: Free delivery achieved banner for both */}
          {isFreeDelivery && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-lg sm:rounded-xl p-2 sm:p-3 mb-3 sm:mb-4"
            >
              <div className="flex items-center justify-center gap-1 sm:gap-2 text-green-700 text-xs sm:text-sm">
                <Truck className="w-3 h-3 sm:w-4 sm:h-4 flex-shrink-0" />
                <span className="font-bold text-center">
                  🎉 CONGRATULATIONS! You've got <span className="text-green-800 font-extrabold">FREE DELIVERY</span> 
                  <span className="text-green-600"> (Applicable for both COD & Online)</span>
                </span>
              </div>
            </motion.div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 sm:gap-4">
            {/* Cart Items */}
            <div className="lg:col-span-2">
              <div className="bg-white rounded-lg sm:rounded-xl shadow-xl border border-purple-100 p-2 sm:p-3 md:p-4">
                <div className="space-y-2 sm:space-y-3">
                  {cart.map((item, index) => (
                    <motion.div
                      key={`${getProductId(item)}-${index}`}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1 }}
                      className="flex items-start gap-2 sm:gap-3 p-2 sm:p-3 border border-gray-100 rounded-lg hover:shadow-sm transition-all duration-200"
                    >
                      {/* Product Image */}
                      <div className="w-14 h-14 sm:w-16 sm:h-16 md:w-20 md:h-20 flex-shrink-0">
                        <img 
                          src={item.image} 
                          alt={item.name || item.Product_name} 
                          className="w-full h-full object-cover rounded-md cursor-pointer hover:opacity-80 transition-opacity"
                          onClick={() => handleProductClick(getProductId(item))}
                          onError={(e) => {
                            const target = e.target as HTMLImageElement;
                            target.src = '/placeholder-jewelry.jpg';
                          }}
                        />
                      </div>
                      
                      {/* Product Info */}
                      <div className="flex-grow min-w-0">
                        <div className="space-y-1 sm:space-y-2">
                          {/* Product Name */}
                          <div className="min-w-0">
                            <h3 
                              className="text-xs sm:text-sm md:text-base font-semibold text-gray-900 line-clamp-2 cursor-pointer hover:text-purple-600 transition-colors leading-tight"
                              onClick={() => handleProductClick(getProductId(item))}
                            >
                              {item.name || item.Product_name}
                            </h3>
                          </div>
                          
                          {/* Enhanced Price Display */}
                          <div className="space-y-1">
                            {/* Unit Price */}
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] sm:text-xs text-gray-500">Unit Price:</span>
                              <span className="text-xs sm:text-sm font-medium text-purple-600">
                                ₹{getItemUnitPrice(item).toLocaleString()}
                              </span>
                            </div>
                            
                            {/* Quantity and Total */}
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <span className="text-[10px] sm:text-xs text-gray-500">Qty:</span>
                                <div className="flex items-center border border-gray-200 rounded-md bg-gray-50">
                                  <button
                                    className="w-5 h-5 sm:w-6 sm:h-6 flex items-center justify-center rounded-l-md hover:bg-gray-200 transition-colors"
                                    onClick={() => handleQuantityChange(getProductId(item), (item.quantity || 1) - 1)}
                                    aria-label="Decrease quantity"
                                  >
                                    <Minus className="w-2 h-2 sm:w-2.5 sm:h-2.5" />
                                  </button>
                                  <span className="w-6 sm:w-8 text-center text-xs sm:text-sm font-medium py-0.5">
                                    {item.quantity || 1}
                                  </span>
                                  <button
                                    className="w-5 h-5 sm:w-6 sm:h-6 flex items-center justify-center rounded-r-md hover:bg-gray-200 transition-colors"
                                    onClick={() => handleQuantityChange(getProductId(item), (item.quantity || 1) + 1)}
                                    aria-label="Increase quantity"
                                  >
                                    <Plus className="w-2 h-2 sm:w-2.5 sm:h-2.5" />
                                  </button>
                                </div>
                              </div>
                              
                              {/* Item Total Price - More Prominent */}
                              <div className="flex flex-col items-end">
                                <span className="text-[10px] sm:text-xs text-gray-500">Total:</span>
                                <span className="text-sm sm:text-lg font-bold text-purple-700">
                                  ₹{getItemTotal(item).toLocaleString()}
                                </span>
                              </div>
                            </div>
                          </div>
                          
                          {/* Remove Button */}
                          <div className="flex justify-end pt-1">
                            <button
                              className="flex items-center gap-1 px-2 py-1 text-[10px] sm:text-xs text-red-500 hover:bg-red-50 rounded-md transition-colors"
                              onClick={() => {
                                removeCart(getProductId(item));
                                toast({
                                  title: "Removed",
                                  description: "Item removed from cart",
                                  variant: "default"
                                });
                              }}
                              aria-label="Remove item"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span className="hidden sm:inline">Remove</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
                
                {/* Action Buttons */}
                <div className="mt-3 sm:mt-4 pt-2 sm:pt-3 border-t border-gray-100 space-y-2">
                  <Button 
                    variant="outline" 
                    className="w-full rounded-full px-3 py-2 border-purple-600 text-purple-600 hover:bg-purple-50 text-xs sm:text-sm"
                    onClick={() => navigate("/")}
                  >
                    Continue Shopping
                  </Button>
                  
                  <div className="flex flex-col sm:flex-row gap-2">
                    <Button 
                      variant="destructive" 
                      className="flex-1 rounded-full px-3 py-2 text-xs sm:text-sm"
                      onClick={() => {
                        clearCart();
                        setSelectedPaymentMethod(null);
                        toast({
                          title: "Cart cleared",
                          description: "All items have been removed from your cart",
                          variant: "default"
                        });
                      }}
                    >
                      Clear Cart
                    </Button>
                    <Button 
                      className="flex-1 rounded-full px-3 py-2 bg-gradient-to-r from-purple-600 to-purple-800 hover:from-purple-700 hover:to-purple-900 text-xs sm:text-sm font-semibold"
                      onClick={() => startCheckout()}
                      disabled={cart.length === 0}
                    >
                      Checkout
                    </Button>
                  </div>
                </div>
              </div>
            </div>
            
            {/* ✅ UPDATED: Enhanced Order Summary with payment method selection */}
            <div className="lg:col-span-1">
              <div className="bg-white rounded-lg sm:rounded-xl shadow-xl border border-purple-100 p-3 sm:p-4 sticky top-20">
                <h2 className="text-base sm:text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
                  <ShoppingBag className="w-4 h-4 sm:w-5 sm:h-5" />
                  Order Summary
                </h2>
                
                {/* Payment Method Selection */}
                <div className="mb-4 p-3 bg-gray-50 rounded-lg">
                  <h3 className="text-sm font-semibold text-gray-700 mb-2">Select Payment Method:</h3>
                  <div className="space-y-2">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="paymentMethod"
                        value="online"
                        checked={selectedPaymentMethod === "online"}
                        onChange={() => handlePaymentMethodSelect("online")}
                        className="text-blue-600"
                      />
                      <span className="text-sm">Online Payment (Cards/UPI/Wallets)</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="paymentMethod"
                        value="cod"
                        checked={selectedPaymentMethod === "cod"}
                        onChange={() => handlePaymentMethodSelect("cod")}
                        className="text-green-600"
                      />
                      <span className="text-sm">Cash on Delivery</span>
                    </label>
                  </div>
                </div>
                
                {/* Enhanced Items List */}
                <div className="space-y-1.5 mb-4 max-h-32 sm:max-h-40 overflow-y-auto">
                  {cart.map((item, index) => (
                    <div 
                      key={`summary-${getProductId(item)}-${index}`} 
                      className="flex justify-between items-start text-xs sm:text-sm py-1"
                    >
                      <div className="flex-1 min-w-0 mr-2">
                        <div className="font-medium text-gray-700 truncate leading-tight">
                          {item.name || item.Product_name}
                        </div>
                        <div className="text-[10px] sm:text-xs text-gray-500 mt-0.5">
                          ₹{getItemUnitPrice(item).toLocaleString()} × {item.quantity || 1}
                        </div>
                      </div>
                      <div className="font-semibold text-purple-600 flex-shrink-0">
                        ₹{getItemTotal(item).toLocaleString()}
                      </div>
                    </div>
                  ))}
                </div>
                
                {/* Enhanced Calculation Section */}
                <div className="border-t border-gray-200 pt-3 space-y-2">
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-gray-600">Subtotal ({cart.reduce((sum, item) => sum + (item.quantity || 1), 0)} items)</span>
                    <span className="font-semibold">₹{totalPrice.toLocaleString()}</span>
                  </div>
                  
                  {/* ✅ UPDATED: Dynamic delivery charge display */}
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-gray-600">Delivery Charge</span>
                    <span className={`font-semibold ${DELIVERY_CHARGE > 0 ? (selectedPaymentMethod === 'cod' ? 'text-blue-600' : 'text-orange-600') : 'text-green-600'}`}>
                      {DELIVERY_CHARGE > 0 ? `₹${DELIVERY_CHARGE}` : "FREE"}
                    </span>
                  </div>
                  
                  {/* ✅ UPDATED: Free Delivery Progress for BOTH payment methods */}
                  {!isFreeDelivery && (selectedPaymentMethod === "online" || selectedPaymentMethod === "cod") && (
                    <div className="py-2 px-3 bg-orange-50 rounded-lg border border-orange-100">
                      <div className="flex items-center justify-between text-xs text-orange-700 mb-1">
                        <span className="font-medium">Free Delivery Progress</span>
                        <span className="font-bold">₹{freeDeliveryGap} more</span>
                      </div>
                      <div className="bg-orange-200 h-2 rounded-full relative overflow-hidden">
                        <div
                          className="bg-gradient-to-r from-orange-400 to-orange-500 h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${Math.min((totalPrice / FREE_DELIVERY_THRESHOLD) * 100, 100)}%`,
                          }}
                        />
                      </div>
                      <div className="text-[10px] text-orange-600 mt-1 text-center">
                        {Math.round((totalPrice / FREE_DELIVERY_THRESHOLD) * 100)}% towards free delivery ({selectedPaymentMethod === 'online' ? 'Online' : 'COD'})
                      </div>
                    </div>
                  )}

                  {/* ✅ UPDATED: COD delivery charge info */}
                  {selectedPaymentMethod === "cod" && (
                    <div className="py-2 px-3 bg-blue-50 rounded-lg border border-blue-100">
                      <div className="text-xs text-blue-700 text-center">
                        <span className="font-medium">Cash on Delivery</span><br/>
                        <span className="text-[10px]">
                          {DELIVERY_CHARGE > 0 
                            ? `₹${DELIVERY_CHARGE} delivery charge (Free on ₹999+)` 
                            : "🎉 FREE DELIVERY APPLIED!"
                          }
                        </span>
                      </div>
                    </div>
                  )}

                  {/* ✅ UPDATED: Free delivery achieved notice */}
                  {isFreeDelivery && (
                    <div className="py-2 px-3 bg-gradient-to-r from-green-50 to-emerald-50 rounded-lg border border-green-200">
                      <div className="flex items-center justify-center gap-1 text-green-700 text-xs">
                        <Truck className="w-3 h-3 flex-shrink-0" />
                        <span className="font-bold">FREE DELIVERY APPLIED! (Both COD & Online)</span>
                      </div>
                    </div>
                  )}
                  
                  {/* Total */}
                  <div className="flex justify-between items-center text-base sm:text-lg font-bold pt-2 border-t border-gray-200 bg-purple-50 -mx-3 sm:-mx-4 px-3 sm:px-4 py-2 rounded-b-lg">
                    <span className="text-gray-900">Total Amount</span>
                    <span className="text-purple-700">₹{(totalPrice + DELIVERY_CHARGE).toLocaleString()}</span>
                  </div>
                </div>
                
                {/* Quick Checkout Button */}
                <Button
                  className="w-full mt-4 rounded-full py-2 sm:py-3 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-xs sm:text-sm font-semibold shadow-lg hover:shadow-xl transition-all duration-200"
                  onClick={() => startCheckout()}
                  disabled={cart.length === 0}
                >
                  Proceed to Checkout
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ✅ UPDATED: Enhanced Checkout Modal with payment method info */}
      <AnimatePresence>
        {isCheckingOut && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 z-50 flex items-end sm:items-center justify-center overflow-hidden p-2"
            onClick={() => !checkoutLoading && setIsCheckingOut(false)}
          >
            <motion.div
              initial={{ opacity: 0, y: "100%", scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: "100%", scale: 0.95 }}
              transition={{ type: "spring", damping: 25, stiffness: 500 }}
              className="bg-white w-full max-w-[95vw] sm:max-w-md mx-auto rounded-t-2xl sm:rounded-2xl shadow-2xl border-t border-purple-100 sm:border max-h-[95vh] flex flex-col overflow-hidden"
              onClick={e => e.stopPropagation()}
            >
              {/* Header */}
              <div className="relative flex-shrink-0 bg-gradient-to-r from-purple-600 to-purple-700 text-white px-3 sm:px-4 py-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-base sm:text-lg font-bold">Checkout</h2>
                    <p className="text-xs sm:text-sm text-purple-100 mt-0.5">
                      Total: ₹{(totalPrice + getDeliveryCharge(selectedPaymentMethod)).toLocaleString()}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 rounded-full hover:bg-white/20 text-white flex-shrink-0"
                    onClick={() => !checkoutLoading && setIsCheckingOut(false)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              {/* Scrollable Content */}
              <div className="flex-1 overflow-y-auto px-3 sm:px-4 py-3">
                {/* Compact Order Summary */}
                <div className="bg-purple-50 rounded-lg p-3 mb-4">
                  <h3 className="font-semibold text-gray-900 mb-2 text-sm flex items-center gap-1">
                    <ShoppingBag className="w-3 h-3" />
                    Order Summary ({cart.length} items)
                  </h3>
                  <div className="space-y-1 text-xs">
                    <div className="flex justify-between font-medium border-b border-purple-200 pb-1">
                      <span>Subtotal</span>
                      <span>₹{totalPrice.toLocaleString()}</span>
                    </div>
                    <div className={`flex justify-between ${isFreeDelivery ? 'text-green-600' : 'text-orange-600'}`}>
                      <span>Delivery</span>
                      <span>{getDeliveryCharge(selectedPaymentMethod) > 0 ? `₹${getDeliveryCharge(selectedPaymentMethod)}` : "FREE"}</span>
                    </div>
                    <div className="flex justify-between font-bold text-sm text-purple-700 pt-1">
                      <span>Total Amount</span>
                      <span>₹{(totalPrice + getDeliveryCharge(selectedPaymentMethod)).toLocaleString()}</span>
                    </div>
                  </div>
                  
                  {/* Free Delivery Progress in Modal */}
                  {!isFreeDelivery && (
                    <div className="mt-3 pt-3 border-t border-purple-200">
                      <div className="flex items-center justify-between text-xs text-orange-700 mb-1">
                        <span className="font-medium">Free Delivery Progress</span>
                        <span className="font-bold">₹{freeDeliveryGap} more</span>
                      </div>
                      <div className="bg-orange-200 h-2 rounded-full relative overflow-hidden">
                        <div
                          className="bg-gradient-to-r from-orange-400 to-orange-500 h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${Math.min((totalPrice / FREE_DELIVERY_THRESHOLD) * 100, 100)}%`,
                          }}
                        />
                      </div>
                      <div className="text-[10px] text-orange-600 mt-1 text-center">
                        Add ₹{freeDeliveryGap} for FREE DELIVERY (Both COD & Online)
                      </div>
                    </div>
                  )}
                  
                  {isFreeDelivery && (
                    <div className="mt-3 pt-3 border-t border-green-200">
                      <div className="flex items-center justify-center gap-1 text-green-700 text-xs">
                        <Truck className="w-3 h-3" />
                        <span className="font-bold">🎉 FREE DELIVERY APPLIED!</span>
                      </div>
                    </div>
                  )}
                </div>
                
                {/* Form */}
                <form className="space-y-3">
                  <div className="grid grid-cols-1 gap-3">
                    <div className="space-y-1">
                      <Label htmlFor="fullName" className="text-xs font-medium text-gray-700">
                        Full Name *
                      </Label>
                      <Input
                        id="fullName"
                        name="fullName"
                        placeholder="Enter your full name"
                        value={shippingAddress.fullName}
                        onChange={handleInputChange}
                        required
                        className="h-9 text-sm border-purple-200 focus:border-purple-500 focus:ring-purple-500"
                      />
                    </div>
                    
                    <div className="space-y-1">
                      <Label htmlFor="phone" className="text-xs font-medium text-gray-700">
                        Phone Number *
                      </Label>
                      <Input
                        id="phone"
                        name="phone"
                        type="tel"
                        placeholder="Enter your phone number"
                        value={shippingAddress.phone}
                        onChange={handleInputChange}
                        required
                        className="h-9 text-sm border-purple-200 focus:border-purple-500 focus:ring-purple-500"
                      />
                    </div>
                    
                    <div className="space-y-1">
                      <Label htmlFor="address" className="text-xs font-medium text-gray-700">
                        Address *
                      </Label>
                      <Input
                        id="address"
                        name="address"
                        placeholder="Enter your address"
                        value={shippingAddress.address}
                        onChange={handleInputChange}
                        required
                        className="h-9 text-sm border-purple-200 focus:border-purple-500 focus:ring-purple-500"
                      />
                    </div>
                    
                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <Label htmlFor="city" className="text-xs font-medium text-gray-700">
                          City *
                        </Label>
                        <Input
                          id="city"
                          name="city"
                          placeholder="City"
                          value={shippingAddress.city}
                          onChange={handleInputChange}
                          required
                          className="h-9 text-sm border-purple-200 focus:border-purple-500 focus:ring-purple-500"
                        />
                      </div>
                      
                      <div className="space-y-1">
                        <Label htmlFor="state" className="text-xs font-medium text-gray-700">
                          State *
                        </Label>
                        <Input
                          id="state"
                          name="state"
                          placeholder="State"
                          value={shippingAddress.state}
                          onChange={handleInputChange}
                          required
                          className="h-9 text-sm border-purple-200 focus:border-purple-500 focus:ring-purple-500"
                        />
                      </div>
                    </div>
                    
                    <div className="space-y-1">
                      <Label htmlFor="pinCode" className="text-xs font-medium text-gray-700">
                        PIN Code *
                      </Label>
                      <Input
                        id="pinCode"
                        name="pinCode"
                        placeholder="PIN Code"
                        value={shippingAddress.pinCode}
                        onChange={handleInputChange}
                        required
                        className="h-9 text-sm border-purple-200 focus:border-purple-500 focus:ring-purple-500"
                      />
                    </div>
                  </div>
                </form>
              </div>

              {/* ✅ UPDATED: Fixed Bottom with dynamic pricing */}
              <div className="flex-shrink-0 bg-white border-t border-gray-100 p-3 space-y-2">
                {/* Online Payment Button */}
                <Button
                  onClick={() => handlePaymentSelection('online')}
                  disabled={checkoutLoading}
                  className="w-full h-10 text-sm rounded-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 font-semibold text-white shadow-lg hover:shadow-xl transition-all duration-200"
                >
                  {checkoutLoading ? (
                    <div className="flex items-center justify-center gap-2">
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      Processing...
                    </div>
                  ) : (
                    <div className="flex items-center justify-center gap-2">
                      <Lock className="w-4 h-4" />
                      Pay Online - ₹{(totalPrice + getDeliveryCharge("online")).toLocaleString()}
                      {isFreeDelivery ? (
                        <span className="text-xs bg-green-500 text-white px-1.5 py-0.5 rounded-full">FREE DELIVERY</span>
                      ) : (
                        <>
                          {/* <span className="text-xs bg-orange-500 text-white px-1.5 py-0.5 rounded-full">+₹{DELIVERY_CHARGE}</span>
                          <span className="text-xs text-orange-600 font-medium">Add ₹{freeDeliveryGap} for FREE</span> */}
                        </>
                      )}
                    </div>
                  )}
                </Button>
                
                {/* Cash on Delivery Button */}
                <Button
                  onClick={() => handlePaymentSelection('cod')}
                  disabled={checkoutLoading}
                  variant="outline"
                  className="w-full h-10 text-sm rounded-full border-2 border-green-600 text-green-700 hover:bg-green-600 hover:text-white font-semibold shadow-lg hover:shadow-xl transition-all duration-200"
                >
                  {checkoutLoading ? (
                    <div className="flex items-center justify-center gap-2">
                      <div className="w-4 h-4 border-2 border-green-600 border-t-transparent rounded-full animate-spin"></div>
                      Processing...
                    </div>
                  ) : (
                    <div className="flex items-center justify-center gap-2">
                      <Truck className="w-4 h-4" />
                      Cash on Delivery 
                      {isFreeDelivery ? (
                        <span className="text-xs bg-green-500 text-white px-1.5 py-0.5 rounded-full">FREE DELIVERY</span>
                        
                      ) : (
                        <>
                          {/* <span className="text-xs bg-blue-500 text-white px-1.5 py-0.5 rounded-full">+₹{DELIVERY_CHARGE}</span>
                          <span className="text-xs text-blue-600 font-medium">Add ₹{freeDeliveryGap} for FREE</span> */}

                        </>
                      )}
                    </div>
                  )}
                </Button>

                <div className="text-center text-xs text-gray-500 flex items-center justify-center gap-1">
                  <Lock className="w-3 h-3" />
                  <span>
                    {!isFreeDelivery 
                      ? `Add ₹${freeDeliveryGap} more for FREE DELIVERY (Both COD & Online)` 
                      : "🎉 FREE DELIVERY APPLIED! (Both COD & Online)"
                    }
                  </span>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Phone Verification Modal */}
      <PhoneVerificationModal
        showPhoneVerification={phoneVerification.showPhoneVerification}
        phoneNumber={phoneVerification.phoneNumber}
        setPhoneNumber={phoneVerification.setPhoneNumber}
        otp={phoneVerification.otp}
        setOtp={phoneVerification.setOtp}
        otpInputRefs={phoneVerification.otpInputRefs}
        otpTimer={phoneVerification.otpTimer}
        showOTPInput={phoneVerification.showOTPInput}
        setShowOTPInput={phoneVerification.setShowOTPInput}
        isVerifyingPhone={phoneVerification.isVerifyingPhone}
        isVerifyingOTP={phoneVerification.isVerifyingOTP}
        handlePhoneVerification={phoneVerification.handlePhoneVerification}
        handleOTPVerification={phoneVerification.handleOTPVerification}
        handleResendOTP={phoneVerification.handleResendOTP}
        resetPhoneVerification={phoneVerification.resetPhoneVerification}
      />
    </>
  );
};

export default CartPage;