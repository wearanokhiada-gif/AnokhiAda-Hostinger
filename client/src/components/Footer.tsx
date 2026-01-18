import { Instagram, Mail, Phone, MapPin } from "lucide-react";
import { motion } from "framer-motion";
import React, { useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";

const API_URL = import.meta.env.VITE_REACT_APP_API_URL || "http://localhost:3000";

type Category = { _id?: string; name?: string };

const fadeUp = (delay = 0.1) => ({
  initial: { opacity: 0, y: 16 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.2 },
  transition: { duration: 0.45, ease: "easeOut", delay },
});

const Footer: React.FC = () => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loadingCats, setLoadingCats] = useState<boolean>(true);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    (async () => {
      try {
        const { data } = await axios.get(`${API_URL}/api/getAllData`, {
          withCredentials: true,
          timeout: 10000,
          signal: controller.signal,
        });
        const cats: Category[] = Array.isArray(data?.data?.categories) ? data.data.categories : [];
        // Normalize: filter falsy names, dedupe by lowercase name
        const seen = new Set<string>();
        const norm = cats
          .map((c) => ({ _id: c?._id, name: c?.name?.trim() }))
          .filter((c) => c.name && !seen.has(c.name!.toLowerCase()) && seen.add(c.name!.toLowerCase()));
        setCategories(norm);
      } catch (e: any) {
        if (e?.name !== "CanceledError" && e?.name !== "AbortError") {
          console.error("Footer: Failed fetching categories", e?.message || e);
          setCategories([]);
        }
      } finally {
        setLoadingCats(false);
      }
    })();

    return () => controller.abort();
  }, []);

  const quickLinks = useMemo(
    () => [
      { label: "About", to: "/about" },
      { label: "Contact", to: "/contact" },
      { label: "Refund", to: "/refund" },
      { label: "Privacy", to: "/privacy" },
      { label: "Terms", to: "/terms" },
    ],
    []
  );

  return (
    <footer
      className="relative bg-gradient-to-br from-purple-100/70 via-purple-50/50 to-pink-100/60 border-t border-purple-200/50 overflow-hidden"
      style={{ contentVisibility: "auto", containIntrinsicSize: "680px" }}
    >
      {/* Decorative blobs (lighter for perf) */}
      <div className="pointer-events-none absolute top-24 right-0 w-40 h-40 rounded-full bg-purple-200/25 blur-3xl" />
      <div className="pointer-events-none absolute bottom-10 left-10 w-28 h-28 rounded-full bg-pink-200/25 blur-3xl" />

      <div className="container mx-auto px-4 py-16 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12">
          {/* Brand */}
          <motion.div className="lg:col-span-1" {...fadeUp(0.05)}>
            <h3 className="text-3xl font-bold mb-6">
              Anokhi <span className="text-purple-600">अदा</span>
            </h3>
            <p className="mb-6 text-gray-700 leading-relaxed">
              Elegant jewelry for every mood & moment. Handcrafted with love, designed for a unique style.
            </p>
            <div className="flex space-x-4">
              <motion.a
                href="https://www.instagram.com/anokhiada.fashion/"
                target="_blank"
                rel="noopener noreferrer"
                className="p-3 bg-purple-100 rounded-full hover:bg-purple-200 transition-colors"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <Instagram size={20} className="text-purple-700" />
              </motion.a>
            </div>
          </motion.div>

          {/* Quick Links */}
          <motion.div {...fadeUp(0.12)}>
            <h4 className="text-xl font-bold mb-6">Quick Links</h4>
            <ul className="space-y-3">
              {quickLinks.map((link, idx) => (
                <li key={link.label}>
                  <Link
                    to={link.to}
                    className="text-gray-700 hover:text-purple-600 transition-colors flex items-start group"
                  >
                    <span className="w-2 h-2 bg-purple-500 rounded-full mt-2 mr-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </motion.div>

          {/* Categories */}
          <motion.div {...fadeUp(0.18)}>
            <h4 className="text-xl font-bold mb-6">Shop</h4>
            <ul className="space-y-3">
              {loadingCats ? (
                <>
                  <li className="h-4 w-40 bg-purple-100/70 rounded animate-pulse" />
                  <li className="h-4 w-32 bg-purple-100/70 rounded animate-pulse" />
                  <li className="h-4 w-24 bg-purple-100/70 rounded animate-pulse" />
                </>
              ) : categories.length > 0 ? (
                categories.map((cat, idx) => {
                  const name = cat.name || "";
                  const slug = name.toLowerCase().replace(/\s+/g, "-");
                  return (
                    <li key={cat._id || `${name}-${idx}`}>
                      <Link
                        to={`/category/${slug}`}
                        className="text-gray-700 hover:text-purple-600 transition-colors flex items-start group"
                      >
                        <span className="w-2 h-2 bg-purple-500 rounded-full mt-2 mr-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                        {name}
                      </Link>
                    </li>
                  );
                })
              ) : (
                <li className="text-gray-400 text-sm">No categories available.</li>
              )}
            </ul>
          </motion.div>

          {/* Contact */}
          <motion.div {...fadeUp(0.24)}>
            <h4 className="text-xl font-bold mb-6">Contact Us</h4>
            <div className="space-y-5">
              <div className="flex items-start space-x-4">
                <div className="p-2 bg-purple-100 rounded-full">
                  <Mail size={18} className="text-purple-600" />
                </div>
                <a href="mailto:anokhiada.fashion@gmail.com" className="text-gray-700 hover:text-purple-600">
                  anokhiada.fashion@gmail.com
                </a>
              </div>

              <div className="flex items-start space-x-4">
                <div className="p-2 bg-purple-100 rounded-full">
                  <Phone size={18} className="text-purple-600" />
                </div>
                <a href="tel:+918789745872" className="text-gray-700 hover:text-purple-600">
                  +91 87897 45872
                </a>
              </div>

              <div className="flex items-start space-x-4">
                <div className="p-2 bg-purple-100 rounded-full">
                  <MapPin size={18} className="text-purple-600" />
                </div>
                <address className="not-italic text-gray-700 leading-relaxed">
                  Nayabazar Rajmahal, Sahibganj, Jharkhand
                  <br />
                  Pin: 816108
                </address>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Copyright */}
        <motion.div
          className="border-t border-purple-100 mt-16 pt-8 flex flex-col md:flex-row justify-between items-center"
          {...fadeUp(0.3)}
        >
          <p className="text-gray-600 mb-4 md:mb-0">© 2025 Anokhi अदा. All rights reserved.</p>
          <div className="flex space-x-6">
            <Link to="/privacy" className="text-gray-600 hover:text-purple-600 transition-colors">
              Privacy Policy
            </Link>
            <Link to="/terms" className="text-gray-600 hover:text-purple-600 transition-colors">
              Terms of Service
            </Link>
          </div>
        </motion.div>
      </div>
    </footer>
  );
};

export default Footer;
