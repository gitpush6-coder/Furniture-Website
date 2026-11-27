import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShoppingBag,
  ArrowRight,
  ArrowLeft,
  Truck,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Banknote,
  Lock,
  User,
  MapPin,
  Sparkles,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { usePwa } from '../context/PwaContext';
import { OfflineConnectionCard } from '../components/pwa/OfflineConnectionCard';
import { formatPrice } from '../utils/formatters';
import {
  generateOrderId,
  createFirestoreOrder,
  validateIndianMobile,
  validateIndianPinCode,
  validateEmail,
  INDIAN_STATES,
} from '../services/orderService';

export const CheckoutPage = () => {
  const navigate = useNavigate();
  const { cartItems, cartSubtotal, cartCount, freeDeliveryThreshold, clearCart } = useCart();
  const { addToast } = useToast();
  const { currentUser } = useAuth();
  const { isOnline, setActiveOperation } = usePwa();

  const [formData, setFormData] = useState({
    fullName: '',
    mobile: '',
    email: '',
    flatHouse: '',
    streetArea: '',
    landmark: '',
    city: '',
    state: '',
    pinCode: '',
    instructions: '',
  });

  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isSubmittingRef = useRef(false);
  const activeOrderIdRef = useRef(null);

  useEffect(() => {
    document.title = 'Checkout — Cash on Delivery | AP Furniture';
  }, []);

  useEffect(() => {
    setActiveOperation('checkout_submit', isSubmitting);
    return () => setActiveOperation('checkout_submit', false);
  }, [isSubmitting, setActiveOperation]);

  // Reset idempotency orderId if cart contents change
  useEffect(() => {
    activeOrderIdRef.current = null;
  }, [cartItems]);

  useEffect(() => {
    if (currentUser) {
      setFormData((prev) => ({
        ...prev,
        fullName: prev.fullName || currentUser.displayName || '',
        email: prev.email || currentUser.email || '',
      }));
    }
  }, [currentUser]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    // Clear field-specific error as user types
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  const validateForm = () => {
    const errs = {};

    // Customer Information
    if (!formData.fullName.trim()) {
      errs.fullName = 'Full name is required';
    }

    if (!formData.mobile.trim()) {
      errs.mobile = 'Mobile number is required';
    } else if (!validateIndianMobile(formData.mobile)) {
      errs.mobile = 'Enter a valid 10-digit Indian mobile number';
    }

    if (formData.email.trim() && !validateEmail(formData.email)) {
      errs.email = 'Enter a valid email address';
    }

    // Delivery Address
    if (!formData.flatHouse.trim()) {
      errs.flatHouse = 'House / Flat / Floor is required';
    }

    if (!formData.streetArea.trim()) {
      errs.streetArea = 'Street / Area / Locality is required';
    }

    if (!formData.city.trim()) {
      errs.city = 'City is required';
    }

    if (!formData.state.trim()) {
      errs.state = 'Please select a state';
    }

    if (!formData.pinCode.trim()) {
      errs.pinCode = 'PIN code is required';
    } else if (!validateIndianPinCode(formData.pinCode)) {
      errs.pinCode = 'Enter a valid 6-digit Indian PIN code';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();

    // Prevent duplicate submission synchronously
    if (isSubmittingRef.current || isSubmitting) return;

    // Strictly block offline order placement
    if (!isOnline || navigator.onLine === false) {
      addToast({
        title: 'Internet Connection Required',
        message: 'Cash on Delivery orders can only be placed while connected to the internet.',
        type: 'error',
      });
      return;
    }

    // Require authenticated user
    if (!currentUser?.uid) {
      addToast({
        title: 'Sign In Required',
        message: 'Please sign in to place your Cash on Delivery order.',
        type: 'error',
      });
      navigate('/login', { state: { from: { pathname: '/checkout', search: '' } }, replace: true });
      return;
    }

    // Empty cart protection
    if (cartItems.length === 0) {
      addToast({
        title: 'Bag is Empty',
        message: 'Add furniture pieces before completing checkout.',
        type: 'error',
      });
      return;
    }

    if (!validateForm()) {
      addToast({
        title: 'Check Missing Fields',
        message: 'Please resolve the highlighted fields in the form.',
        type: 'error',
      });
      return;
    }

    isSubmittingRef.current = true;
    setIsSubmitting(true);
    setErrors((prev) => ({ ...prev, general: undefined }));

    try {
      // Reuse the same generated orderId across retries for the same cart snapshot for idempotency
      if (!activeOrderIdRef.current) {
        activeOrderIdRef.current = generateOrderId();
      }
      const orderId = activeOrderIdRef.current;

      const orderData = {
        orderId,
        customerUid: currentUser.uid,
        customerName: formData.fullName.trim(),
        customerMobile: formData.mobile.trim(),
        customerEmail: formData.email.trim(),
        customer: {
          fullName: formData.fullName.trim(),
          mobile: formData.mobile.trim(),
          ...(formData.email.trim() ? { email: formData.email.trim() } : {}),
        },
        address: {
          flatHouse: formData.flatHouse.trim(),
          streetArea: formData.streetArea.trim(),
          city: formData.city.trim(),
          state: formData.state.trim(),
          pinCode: formData.pinCode.trim(),
          ...(formData.landmark.trim() ? { landmark: formData.landmark.trim() } : {}),
          ...(formData.instructions.trim()
            ? { instructions: formData.instructions.trim() }
            : {}),
        },
        items: cartItems.map((item) => ({
          productId: item.id,
          id: item.id,
          cartLineId: item.cartLineId || item.id,
          name: item.name,
          selectedColor: item.selectedColor || '',
          selectedMaterial: item.selectedMaterial || '',
          image: item.image || '',
          unitPrice: item.price,
          quantity: item.quantity,
          lineSubtotal: item.price * item.quantity,
          sku: item.sku || item.id.toUpperCase(),
        })),
        subtotal: cartSubtotal,
        delivery: cartSubtotal >= freeDeliveryThreshold ? 'FREE' : 'Calculated at delivery',
        estimatedTotal: cartSubtotal,
        paymentMethod: 'COD',
        orderStatus: 'Pending',
        paymentStatus: 'Pending',
      };

      const result = await createFirestoreOrder(currentUser.uid, orderData);

      if (result.success) {
        // Clear cart ONLY after Cloud Firestore confirms order persistence
        activeOrderIdRef.current = null;
        clearCart();
        addToast({
          title: 'Order Placed Successfully',
          message: `Order #${orderId} has been confirmed via Cash on Delivery.`,
          type: 'cart',
        });
        navigate(`/order-confirmation/${orderId}`, { replace: true });
      } else {
        isSubmittingRef.current = false;
        setIsSubmitting(false);
        setErrors((prev) => ({
          ...prev,
          general:
            result.error ||
            'Could not save your order to Cloud Firestore. Please try again.',
        }));
      }
    } catch (err) {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
      setErrors((prev) => ({
        ...prev,
        general:
          err?.message ||
          'An unexpected error occurred while placing your order. Please try again.',
      }));
    }
  };

  return (
    <main className="min-h-screen bg-[#FAF9F6] py-8 sm:py-12">
      <div className="container-custom">
        {/* Breadcrumb Navigation */}
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-2 text-xs sm:text-sm text-brandText-muted mb-6"
        >
          <Link to="/" className="hover:text-primary transition-colors">
            Home
          </Link>
          <span className="text-gray-400">/</span>
          <Link to="/cart" className="hover:text-primary transition-colors">
            Shopping Bag
          </Link>
          <span className="text-gray-400">/</span>
          <span className="text-brandText font-medium">Checkout</span>
        </nav>

        {/* Page Heading */}
        <div className="border-b border-gray-200/60 pb-6 mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-accent">
              <Lock className="w-3.5 h-3.5" />
              <span>Direct Checkout</span>
            </div>
            <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-primary mt-2">
              Complete Your Order
            </h1>
            <p className="text-brandText-muted text-sm sm:text-base mt-2">
              A few details and your furniture will be on its way.
            </p>
          </div>
          <Link
            to="/cart"
            className="text-xs sm:text-sm font-semibold text-primary hover:text-accent transition-colors flex items-center gap-1.5 self-start sm:self-auto"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Return to Shopping Bag</span>
          </Link>
        </div>

        {/* Offline / Empty Cart Fallback */}
        {!isOnline ? (
          <OfflineConnectionCard
            title="Internet Required for Checkout"
            message="Cash on Delivery orders must be verified and saved directly to Cloud Firestore online. Your shopping bag items remain safely preserved."
            backTo="/cart"
            backLabel="Return to Shopping Bag"
          />
        ) : cartItems.length === 0 ? (
          <div className="max-w-xl mx-auto text-center py-16 px-6 bg-white rounded-3xl border border-gray-200/70 shadow-soft">
            <div className="w-20 h-20 rounded-3xl bg-secondary-light flex items-center justify-center text-primary/70 mx-auto mb-6 shadow-xs">
              <ShoppingBag className="w-10 h-10" />
            </div>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-brandText">
              Your shopping bag is empty
            </h2>
            <p className="text-sm sm:text-base text-brandText-muted mt-3 max-w-md mx-auto leading-relaxed">
              Add pieces to your shopping bag before proceeding to checkout.
            </p>
            <div className="mt-8 flex justify-center">
              <Link to="/shop" className="btn-primary px-8 py-3.5 inline-flex items-center gap-2">
                <span>Return to Shop</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handlePlaceOrder} noValidate>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
              {/* Left Column: Form Details */}
              <div className="lg:col-span-7 xl:col-span-8 space-y-8">
                {/* General Submission Error */}
                {errors.general && (
                  <div
                    role="alert"
                    className="p-4 bg-red-50 border border-red-200 rounded-2xl text-sm text-red-800 flex items-center gap-2.5"
                  >
                    <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
                    <span>{errors.general}</span>
                  </div>
                )}

                {/* 1. Customer Information Card */}
                <div className="bg-white p-6 sm:p-8 rounded-3xl border border-gray-200/70 shadow-soft space-y-5">
                  <div className="flex items-center gap-2.5 pb-2 border-b border-gray-100">
                    <div className="w-8 h-8 rounded-full bg-secondary-light flex items-center justify-center text-primary">
                      <User className="w-4 h-4" />
                    </div>
                    <div>
                      <h2 className="font-serif text-lg sm:text-xl font-bold text-primary">
                        1. Customer Contact Details
                      </h2>
                      <p className="text-xs text-brandText-muted">
                        We will contact you via phone to coordinate room-of-choice placement.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Full Name */}
                    <div className="sm:col-span-2">
                      <label htmlFor="fullName" className="block text-xs font-bold uppercase tracking-wider text-brandText mb-1.5">
                        Full Name <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        id="fullName"
                        name="fullName"
                        value={formData.fullName}
                        onChange={handleChange}
                        placeholder="e.g. Ramesh Kulkarni"
                        className={`w-full px-4 py-3 rounded-2xl border text-sm text-brandText placeholder-gray-400 focus:outline-none transition-all ${
                          errors.fullName
                            ? 'border-red-400 bg-red-50/20 focus:ring-1 focus:ring-red-400'
                            : 'border-gray-200 focus:border-primary focus:ring-1 focus:ring-primary/20 bg-[#FAF9F6]'
                        }`}
                      />
                      {errors.fullName && (
                        <p className="text-xs text-red-600 mt-1 flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5" />
                          <span>{errors.fullName}</span>
                        </p>
                      )}
                    </div>

                    {/* Mobile Number */}
                    <div>
                      <label htmlFor="mobile" className="block text-xs font-bold uppercase tracking-wider text-brandText mb-1.5">
                        Mobile Number <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-brandText-muted">
                          +91
                        </span>
                        <input
                          type="tel"
                          id="mobile"
                          name="mobile"
                          value={formData.mobile}
                          onChange={handleChange}
                          placeholder="98765 43210"
                          className={`w-full pl-12 pr-4 py-3 rounded-2xl border text-sm text-brandText placeholder-gray-400 focus:outline-none transition-all ${
                            errors.mobile
                              ? 'border-red-400 bg-red-50/20 focus:ring-1 focus:ring-red-400'
                              : 'border-gray-200 focus:border-primary focus:ring-1 focus:ring-primary/20 bg-[#FAF9F6]'
                          }`}
                        />
                      </div>
                      {errors.mobile ? (
                        <p className="text-xs text-red-600 mt-1 flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5" />
                          <span>{errors.mobile}</span>
                        </p>
                      ) : (
                        <p className="text-[11px] text-brandText-muted mt-1">
                          10-digit Indian mobile number for delivery updates
                        </p>
                      )}
                    </div>

                    {/* Email Address (Optional) */}
                    <div>
                      <label htmlFor="email" className="block text-xs font-bold uppercase tracking-wider text-brandText mb-1.5">
                        Email Address <span className="text-brandText-muted font-normal lowercase">(optional)</span>
                      </label>
                      <input
                        type="email"
                        id="email"
                        name="email"
                        value={formData.email}
                        onChange={handleChange}
                        placeholder="e.g. ramesh@example.com"
                        className={`w-full px-4 py-3 rounded-2xl border text-sm text-brandText placeholder-gray-400 focus:outline-none transition-all ${
                          errors.email
                            ? 'border-red-400 bg-red-50/20 focus:ring-1 focus:ring-red-400'
                            : 'border-gray-200 focus:border-primary focus:ring-1 focus:ring-primary/20 bg-[#FAF9F6]'
                        }`}
                      />
                      {errors.email && (
                        <p className="text-xs text-red-600 mt-1 flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5" />
                          <span>{errors.email}</span>
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* 2. Delivery Address Card */}
                <div className="bg-white p-6 sm:p-8 rounded-3xl border border-gray-200/70 shadow-soft space-y-5">
                  <div className="flex items-center gap-2.5 pb-2 border-b border-gray-100">
                    <div className="w-8 h-8 rounded-full bg-secondary-light flex items-center justify-center text-primary">
                      <MapPin className="w-4 h-4" />
                    </div>
                    <div>
                      <h2 className="font-serif text-lg sm:text-xl font-bold text-primary">
                        2. White Glove Delivery Address
                      </h2>
                      <p className="text-xs text-brandText-muted">
                        Where should our craftsmen deliver and assemble your furniture?
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Flat / House */}
                    <div className="sm:col-span-2">
                      <label htmlFor="flatHouse" className="block text-xs font-bold uppercase tracking-wider text-brandText mb-1.5">
                        House / Flat / Floor / Building <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        id="flatHouse"
                        name="flatHouse"
                        value={formData.flatHouse}
                        onChange={handleChange}
                        placeholder="e.g. Flat 402, Oakwood Heights"
                        className={`w-full px-4 py-3 rounded-2xl border text-sm text-brandText placeholder-gray-400 focus:outline-none transition-all ${
                          errors.flatHouse
                            ? 'border-red-400 bg-red-50/20 focus:ring-1 focus:ring-red-400'
                            : 'border-gray-200 focus:border-primary focus:ring-1 focus:ring-primary/20 bg-[#FAF9F6]'
                        }`}
                      />
                      {errors.flatHouse && (
                        <p className="text-xs text-red-600 mt-1 flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5" />
                          <span>{errors.flatHouse}</span>
                        </p>
                      )}
                    </div>

                    {/* Street / Area */}
                    <div className="sm:col-span-2">
                      <label htmlFor="streetArea" className="block text-xs font-bold uppercase tracking-wider text-brandText mb-1.5">
                        Street / Area / Locality <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        id="streetArea"
                        name="streetArea"
                        value={formData.streetArea}
                        onChange={handleChange}
                        placeholder="e.g. 12th Main, 4th Block, Koramangala"
                        className={`w-full px-4 py-3 rounded-2xl border text-sm text-brandText placeholder-gray-400 focus:outline-none transition-all ${
                          errors.streetArea
                            ? 'border-red-400 bg-red-50/20 focus:ring-1 focus:ring-red-400'
                            : 'border-gray-200 focus:border-primary focus:ring-1 focus:ring-primary/20 bg-[#FAF9F6]'
                        }`}
                      />
                      {errors.streetArea && (
                        <p className="text-xs text-red-600 mt-1 flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5" />
                          <span>{errors.streetArea}</span>
                        </p>
                      )}
                    </div>

                    {/* Landmark */}
                    <div className="sm:col-span-2">
                      <label htmlFor="landmark" className="block text-xs font-bold uppercase tracking-wider text-brandText mb-1.5">
                        Landmark <span className="text-brandText-muted font-normal lowercase">(optional)</span>
                      </label>
                      <input
                        type="text"
                        id="landmark"
                        name="landmark"
                        value={formData.landmark}
                        onChange={handleChange}
                        placeholder="e.g. Near Sony Signal or Opposite City Park"
                        className="w-full px-4 py-3 rounded-2xl border border-gray-200 text-sm text-brandText placeholder-gray-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 bg-[#FAF9F6]"
                      />
                    </div>

                    {/* City */}
                    <div>
                      <label htmlFor="city" className="block text-xs font-bold uppercase tracking-wider text-brandText mb-1.5">
                        City <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        id="city"
                        name="city"
                        value={formData.city}
                        onChange={handleChange}
                        placeholder="e.g. Bengaluru"
                        className={`w-full px-4 py-3 rounded-2xl border text-sm text-brandText placeholder-gray-400 focus:outline-none transition-all ${
                          errors.city
                            ? 'border-red-400 bg-red-50/20 focus:ring-1 focus:ring-red-400'
                            : 'border-gray-200 focus:border-primary focus:ring-1 focus:ring-primary/20 bg-[#FAF9F6]'
                        }`}
                      />
                      {errors.city && (
                        <p className="text-xs text-red-600 mt-1 flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5" />
                          <span>{errors.city}</span>
                        </p>
                      )}
                    </div>

                    {/* State */}
                    <div>
                      <label htmlFor="state" className="block text-xs font-bold uppercase tracking-wider text-brandText mb-1.5">
                        State <span className="text-red-500">*</span>
                      </label>
                      <select
                        id="state"
                        name="state"
                        value={formData.state}
                        onChange={handleChange}
                        className={`w-full px-4 py-3 rounded-2xl border text-sm text-brandText focus:outline-none transition-all ${
                          errors.state
                            ? 'border-red-400 bg-red-50/20 focus:ring-1 focus:ring-red-400'
                            : 'border-gray-200 focus:border-primary focus:ring-1 focus:ring-primary/20 bg-[#FAF9F6]'
                        }`}
                      >
                        <option value="">Select State / UT</option>
                        {INDIAN_STATES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                      {errors.state && (
                        <p className="text-xs text-red-600 mt-1 flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5" />
                          <span>{errors.state}</span>
                        </p>
                      )}
                    </div>

                    {/* PIN Code */}
                    <div>
                      <label htmlFor="pinCode" className="block text-xs font-bold uppercase tracking-wider text-brandText mb-1.5">
                        6-Digit PIN Code <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        id="pinCode"
                        name="pinCode"
                        maxLength={6}
                        value={formData.pinCode}
                        onChange={handleChange}
                        placeholder="e.g. 560034"
                        className={`w-full px-4 py-3 rounded-2xl border text-sm text-brandText placeholder-gray-400 focus:outline-none transition-all ${
                          errors.pinCode
                            ? 'border-red-400 bg-red-50/20 focus:ring-1 focus:ring-red-400'
                            : 'border-gray-200 focus:border-primary focus:ring-1 focus:ring-primary/20 bg-[#FAF9F6]'
                        }`}
                      />
                      {errors.pinCode && (
                        <p className="text-xs text-red-600 mt-1 flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5" />
                          <span>{errors.pinCode}</span>
                        </p>
                      )}
                    </div>

                    {/* Delivery Instructions */}
                    <div className="sm:col-span-2">
                      <label htmlFor="instructions" className="block text-xs font-bold uppercase tracking-wider text-brandText mb-1.5">
                        Delivery Instructions <span className="text-brandText-muted font-normal lowercase">(optional)</span>
                      </label>
                      <textarea
                        id="instructions"
                        name="instructions"
                        rows={2}
                        value={formData.instructions}
                        onChange={handleChange}
                        placeholder="e.g. Service elevator available; please call 30 mins prior to arrival"
                        className="w-full px-4 py-3 rounded-2xl border border-gray-200 text-sm text-brandText placeholder-gray-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 bg-[#FAF9F6] resize-none"
                      />
                    </div>
                  </div>
                </div>

                {/* 3. Payment Method Card (COD Only) */}
                <div className="bg-white p-6 sm:p-8 rounded-3xl border border-gray-200/70 shadow-soft space-y-4">
                  <div className="flex items-center gap-2.5 pb-2 border-b border-gray-100">
                    <div className="w-8 h-8 rounded-full bg-secondary-light flex items-center justify-center text-primary">
                      <Banknote className="w-4 h-4" />
                    </div>
                    <div>
                      <h2 className="font-serif text-lg sm:text-xl font-bold text-primary">
                        3. Payment Method
                      </h2>
                      <p className="text-xs text-brandText-muted">
                        Inspect your handcrafted furniture in your room before completing payment.
                      </p>
                    </div>
                  </div>

                  {/* COD Selected Card */}
                  <div className="p-4 sm:p-5 rounded-2xl border-2 border-primary bg-primary/5 flex items-start gap-4">
                    <div className="w-5 h-5 rounded-full border-2 border-primary flex items-center justify-center mt-0.5 bg-white">
                      <div className="w-2.5 h-2.5 rounded-full bg-primary" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-sm sm:text-base text-primary">
                          Cash on Delivery (COD)
                        </span>
                        <span className="text-xs font-semibold px-2.5 py-0.5 rounded-md bg-emerald-100 text-emerald-800">
                          Zero Advance Required
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-brandText/80 mt-1 leading-relaxed">
                        Pay in cash when your order is delivered.
                      </p>
                      <div className="mt-3 text-xs text-brandText-muted flex items-center gap-1.5 bg-white p-2.5 rounded-xl border border-gray-200/60">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                        <span>Our delivery specialists will assemble your pieces at your home before collecting payment.</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column: Order Summary (Sticky) */}
              <div className="lg:col-span-5 xl:col-span-4 sticky top-24">
                <div className="bg-white rounded-3xl p-6 sm:p-7 border border-gray-200/70 shadow-soft space-y-5">
                  <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                    <h2 className="font-serif text-xl sm:text-2xl font-bold text-primary">
                      Order Summary
                    </h2>
                    <span className="text-xs font-semibold text-brandText-muted">
                      {cartCount} {cartCount === 1 ? 'item' : 'items'}
                    </span>
                  </div>

                  {/* Cart Items List */}
                  <div className="divide-y divide-gray-100 max-h-72 overflow-y-auto pr-1 scrollbar-none">
                    {cartItems.map((item) => {
                      const lineKey = item.cartLineId || item.id;
                      const itemSubtotal = item.price * item.quantity;
                      return (
                        <div key={lineKey} className="py-3 flex gap-3 text-xs">
                          <img
                            src={item.image}
                            alt={item.name}
                            onError={(e) => {
                              e.target.src = '/images/products/ap-101-sofa-primary.jpg';
                            }}
                            className="w-14 h-14 object-cover rounded-xl bg-gray-50 flex-shrink-0 border border-gray-100"
                          />
                          <div className="flex-1 min-w-0">
                            <h4 className="font-semibold text-brandText truncate">
                              {item.name}
                            </h4>
                            {(item.selectedColor || item.selectedMaterial) && (
                              <p className="text-[11px] text-brandText-muted mt-0.5 truncate">
                                {[item.selectedColor, item.selectedMaterial].filter(Boolean).join(' • ')}
                              </p>
                            )}
                            <div className="flex items-center justify-between mt-1 text-brandText-muted">
                              <span>Qty: {item.quantity}</span>
                              <span className="font-bold text-primary">
                                {formatPrice(itemSubtotal)}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Price Breakdown */}
                  <div className="space-y-3 pt-3 border-t border-gray-100 text-sm">
                    <div className="flex justify-between text-brandText-muted">
                      <span>Subtotal</span>
                      <span className="font-semibold text-brandText">
                        {formatPrice(cartSubtotal)}
                      </span>
                    </div>

                    <div className="flex justify-between items-center text-xs text-brandText-muted">
                      <span>White Glove Delivery</span>
                      {cartSubtotal >= freeDeliveryThreshold ? (
                        <span className="font-bold text-emerald-700">FREE</span>
                      ) : (
                        <span className="font-medium bg-gray-100 px-2 py-0.5 rounded-md">
                          Calculated at delivery
                        </span>
                      )}
                    </div>

                    {cartSubtotal < freeDeliveryThreshold && (
                      <p className="text-[11px] text-brandText-muted leading-relaxed">
                        Delivery charges, if applicable for your location, will be confirmed before dispatch.
                      </p>
                    )}

                    <div className="flex justify-between text-lg font-bold text-primary pt-3 border-t border-gray-200">
                      <span>Estimated Total</span>
                      <span>{formatPrice(cartSubtotal)}</span>
                    </div>

                    <p className="text-[11px] text-brandText-muted text-center pt-1">
                      Pay via Cash on Delivery upon physical delivery
                    </p>
                  </div>

                  {/* Place Order CTA */}
                  <div className="pt-2 space-y-3">
                    <button
                      type="submit"
                      disabled={isSubmitting || cartItems.length === 0}
                      className="w-full btn-primary py-4 flex items-center justify-center gap-2 group text-sm font-semibold shadow-soft disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isSubmitting ? (
                        <span>Processing Order...</span>
                      ) : (
                        <>
                          <span>Place Order (Cash on Delivery)</span>
                          <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                        </>
                      )}
                    </button>

                    <Link
                      to="/cart"
                      className="w-full btn-secondary py-3 text-xs font-semibold flex items-center justify-center gap-1.5 border border-gray-200"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Modify Shopping Bag</span>
                    </Link>
                  </div>

                  {/* Assurance Badges */}
                  <div className="pt-4 border-t border-gray-100 space-y-2 text-xs text-brandText-muted">
                    <div className="flex items-center gap-2">
                      <Truck className="w-4 h-4 text-primary flex-shrink-0" />
                      <span>Complimentary White Glove Delivery on orders ₹9,999+</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-primary flex-shrink-0" />
                      <span>10-Year Framework Warranty</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-primary flex-shrink-0" />
                      <span>Zero advance payment • Pay on delivery</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </form>
        )}
      </div>
    </main>
  );
};
