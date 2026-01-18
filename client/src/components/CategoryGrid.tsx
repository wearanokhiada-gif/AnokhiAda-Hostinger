import React, { useEffect, useState, useRef, useCallback, useMemo } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { motion, Variants } from "framer-motion";
import { AlertCircle, Sparkles, ChevronLeft, ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

const API_URL = import.meta.env.VITE_REACT_APP_API_URL || "http://localhost:3000";

interface Category {
  _id: string;
  name: string;
  slug: string;
  image: string;
  productCount?: number;
}

const CategoryGrid: React.FC = () => {
  const navigate = useNavigate();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Check prefers-reduced-motion and disable heavy animations if true
  const prefersReducedMotion =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  useEffect(() => {
    (async () => {
      try {
        const { data } = await axios.get(`${API_URL}/api/getAllData`, {
          withCredentials: true,
        });
        setCategories(data?.data?.categories ?? []);
        setError(null);
      } catch {
        setError("Failed to load categories.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // Micro-nudge to hint scrollability on mount for mobile
  useEffect(() => {
    if (!scrollRef.current) return;
    const el = scrollRef.current;
    if (window.innerWidth < 768) {
      el.scrollLeft = 16;
      requestAnimationFrame(() => (el.scrollLeft = 0));
    }
  }, []);

  // Scroll helpers wrapped in useCallback for stable identity and throttling
  const scrollBy = useCallback((dx: number) => {
    if (scrollRef.current) {
      scrollRef.current.scrollBy({ left: dx, behavior: "smooth" });
    }
  }, []);

  // Use memoized container styles to avoid recreating in every render
  const containerStyle = useMemo(() => ({
    width: "max-content",
    position: "relative",
    zIndex: 1,
    paddingTop: 12,
  }), []);

  // Framer Motion variants optimized for performance
  const containerVariants: Variants = useMemo(() => ({
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: prefersReducedMotion ? 0 : 0.08,
        delayChildren: prefersReducedMotion ? 0 : 0.3,
      },
    },
  }), [prefersReducedMotion]);

  const itemVariants: Variants = useMemo(() => ({
    hidden: {
      opacity: 0,
      y: prefersReducedMotion ? 0 : 20,
      scale: prefersReducedMotion ? 1 : 0.9,
    },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: {
        type: "spring",
        stiffness: prefersReducedMotion ? 200 : 400,
        damping: prefersReducedMotion ? 30 : 24,
      },
    },
  }), [prefersReducedMotion]);

  // Memoized CategoryItem component (React.memo) for preventing re-renders
  const CategoryItem = React.memo(({ category }: { category: Category }) => {
    const handleClick = useCallback(() => {
      navigate(`/category/${category.slug}`);
    }, [navigate, category.slug]);

    return (
      <motion.button
        variants={itemVariants}
        whileHover={{
          scale: prefersReducedMotion ? 1 : 1.08,
          y: prefersReducedMotion ? 0 : -8,
          zIndex: 9,
          transition: { type: "spring", stiffness: 400, damping: 25 },
        }}
        whileTap={{ scale: 0.96 }}
        onClick={handleClick}
        className="flex-shrink-0 flex flex-col items-center snap-center focus:outline-none"
        style={{ width: "clamp(75px, 20vw, 140px)", position: "relative", zIndex: 2 }}
        aria-label={`Category ${category.name}`}
      >
        <div className="relative">
          <div
            className="w-16 h-16 sm:w-20 sm:h-20 md:w-24 md:h-24 lg:w-32 lg:h-32 rounded-full overflow-hidden shadow-md lg:shadow-lg ring-1 ring-white/80 hover:ring-purple-300 transition-shadow"
          >
            <img
              src={category.image || "/fallback.jpg"}
              alt={category.name}
              loading="lazy"
              decoding="async"
              width={128}
              height={128}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 ease-out"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = "/fallback.jpg";
              }}
            />
          </div>
          <div className="absolute inset-0 rounded-full bg-gradient-to-br from-purple-400/20 to-pink-400/20 opacity-0 group-hover:opacity-100 blur-xl transition" />
        </div>
        <h3 className="mt-3 text-xs sm:text-sm md:text-base font-medium text-gray-800 group-hover:text-purple-700 transition-colors truncate max-w-[8ch] md:max-w-[10ch]">
          {category.name}
        </h3>
        {category.productCount && (
          <Badge
            variant="outline"
            className="mt-1 text-[10px] border-purple-200 text-purple-700 bg-purple-50/50 hidden md:inline-flex"
          >
            {category.productCount}
          </Badge>
        )}
      </motion.button>
    );
  });

  if (loading) {
    return (
      <section className="py-16 bg-gradient-to-br from-purple-50/50 via-white to-pink-50/50">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <Skeleton className="h-3 w-32 mx-auto mb-4" />
            <Skeleton className="h-10 w-64 mx-auto mb-4" />
            <Skeleton className="h-4 w-48 mx-auto" />
          </div>
          <div className="overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] pb-4">
            <div className="flex space-x-6 px-4">
              {Array.from({ length: 7 }).map((_, i) => (
                <div key={i} className="flex-shrink-0 flex flex-col items-center space-y-2 w-20 sm:w-24">
                  <Skeleton className="w-16 h-16 sm:w-20 sm:h-20 rounded-full" />
                  <Skeleton className="h-3 w-12 sm:w-16" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="py-16 bg-gradient-to-br from-purple-50/50 via-white to-pink-50/50">
        <div className="max-w-4xl mx-auto px-4">
          <Alert variant="destructive" className="bg-red-50/80 backdrop-blur-sm">
            <AlertCircle className="h-5 w-5" />
            <AlertDescription className="text-base font-medium">
              {error} Please refresh the page and try again.
            </AlertDescription>
          </Alert>
        </div>
      </section>
    );
  }

  return (
    <section className="pt-20 pb-16 bg-gradient-to-br from-purple-50/50 via-white to-pink-50/50 relative overflow-hidden">
      {/* decorative blobs */}
      <div className="absolute inset-0 bg-gradient-to-r from-purple-500/5 via-transparent to-pink-500/5 pointer-events-none" />
      <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-purple-200/20 rounded-full blur-3xl" />
      <div className="absolute bottom-1/4 right-1/4 w-64 h-64 bg-pink-200/20 rounded-full blur-3xl" />

      <div className="max-w-7xl mx-auto relative">
        {/* header */}
        <motion.div
          className="text-center mb-20 px-4"
          initial={{ opacity: 0, y: -30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.8 }}
        >
          <Badge
            variant="secondary"
            className="mb-6 bg-gradient-to-r from-purple-100 to-pink-100 text-purple-700 border-purple-200/50 px-5 py-2 font-semibold"
          >
            <Sparkles className="w-4 h-4 mr-2" />
            Explore Our Collections
          </Badge>

          <h2 className="text-4xl sm:text-5xl lg:text-6xl font-bold leading-tight text-gray-900">
            Shop by{" "}
            <span className="bg-gradient-to-r from-purple-600 via-purple-700 to-pink-600 bg-clip-text text-transparent">
              Category
            </span>
          </h2>

          {/* scroll hint */}
          <motion.div
            className="flex justify-center mt-8"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6, duration: prefersReducedMotion ? 0 : 0.6 }}
          >
            <div className="px-6 py-3 bg-white/80 backdrop-blur-sm rounded-full border border-purple-100/50 shadow-lg">
              <div className="flex items-center space-x-3">
                <span className="text-sm font-medium text-gray-600">Scroll to explore more collections</span>
                <div className="flex space-x-1">
                  {[0, 1, 2].map((i) => (
                    <div
                      key={i}
                      className="w-1.5 h-1.5 bg-purple-400 rounded-full animate-pulse"
                      style={{ animationDelay: `${i * 0.3}s` }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>

        {/* strip */}
        <div className="relative group">
          <motion.div
            ref={scrollRef}
            className="overflow-x-auto snap-x snap-mandatory scroll-smooth scroll-pl-4 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] pt-4 sm:pt-6 pb-12"
            variants={containerVariants}
            initial="hidden"
            animate="visible"
          >
            <div
              className="flex space-x-6 sm:space-x-8 lg:space-x-10 pl-4 pr-[35vw] sm:pr-[25vw] lg:pr-[18vw]"
              style={{
                width: "max-content",
    position: "relative",
    zIndex: 1,
    paddingTop: 12
              }}
            >
              {categories.map((category) => (
                <CategoryItem key={category._id} category={category} />
              ))}
            </div>
          </motion.div>

          {/* arrows */}
          {categories.length > 4 && (
            <>
              <Button
                variant="secondary"
                size="icon"
                onClick={() => scrollBy(-280)}
                aria-label="Previous categories"
                className="absolute left-2 top-1/2 -translate-y-1/2 w-10 h-10 sm:w-12 sm:h-12 bg-white/90 backdrop-blur-md border border-purple-200/50 text-purple-600 hover:bg-white hover:border-purple-400 hover:scale-110 transition-opacity duration-200 opacity-0 group-hover:opacity-100 rounded-full shadow-lg"
                style={{ zIndex: 15 }}
              >
                <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" />
              </Button>

              <Button
                variant="secondary"
                size="icon"
                onClick={() => scrollBy(280)}
                aria-label="Next categories"
                className="absolute right-2 top-1/2 -translate-y-1/2 w-10 h-10 sm:w-12 sm:h-12 bg-white/90 backdrop-blur-md border border-purple-200/50 text-purple-600 hover:bg-white hover:border-purple-400 hover:scale-110 transition-opacity duration-200 opacity-0 group-hover:opacity-100 rounded-full shadow-lg"
                style={{ zIndex: 15 }}
              >
                <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" />
              </Button>
            </>
          )}
        </div>
      </div>
    </section>
  );
};

export default CategoryGrid;
