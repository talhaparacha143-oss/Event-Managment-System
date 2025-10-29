import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Menu, Sparkles } from "lucide-react";
import { Link, NavLink, useLocation } from "react-router-dom";

// 1. ADD FIREBASE IMPORTS
import { onAuthStateChanged, User as FirebaseAuthUser } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, firestore } from "@/lib/firebase";
import ThemeToggle from "@/components/ui/theme-toggle";
import { cn } from "@/lib/utils";

import MobileNav from "./MobileNav";
import { authLink, primaryNavItems } from "./navigation";

const Header = () => {
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const location = useLocation();

  // 2. NEW STATES FOR AUTHENTICATION
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);

  // Close mobile menu on route change
  useEffect(() => {
    setIsMobileOpen(false);
  }, [location.pathname]);

  // 3. AUTH STATUS AND ROLE FETCHING LOGIC
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user: FirebaseAuthUser | null) => {
      if (user) {
        setIsLoggedIn(true);
        try {
          // Fetch user document to get the role
          const userDoc = await getDoc(doc(firestore, "users", user.uid));
          if (userDoc.exists()) {
            const role = userDoc.data().role as string;
            setUserRole(role);
          } else {
            // Fallback for user in auth but not yet in Firestore
            setUserRole('attendee');
          }
        } catch (error) {
          console.error("Error fetching user role:", error);
          setUserRole(null);
        }
      } else {
        setIsLoggedIn(false);
        setUserRole(null);
      }
      setLoadingAuth(false);
    });

    return () => unsubscribe(); // Cleanup subscription
  }, []);

  // Conditional flags for rendering
  const shouldShowCta = !loadingAuth && isLoggedIn && userRole === 'organizer';
  const shouldShowAuth = !loadingAuth && !isLoggedIn;


  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-background/70 backdrop-blur-2xl dark:border-white/5">
      <div className="container flex items-center justify-between gap-4 py-4">
        <Link to="/" className="group relative flex items-center gap-3">
          <motion.span
            className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-secondary text-primary-foreground shadow-glow"
            initial={{ rotate: -8, scale: 0.9, opacity: 0 }}
            animate={{ rotate: 0, scale: 1, opacity: 1 }}
            transition={{ duration: 0.45, type: "spring" }}
          >
            <Sparkles className="h-5 w-5" />
          </motion.span>
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.35em] text-primary/80">
              Festovate
            </p>
            <p className="text-lg font-semibold leading-tight text-foreground">
              Online Event Intelligence
            </p>
          </div>
        </Link>

        <nav className="hidden items-center gap-2 rounded-full border border-white/10 bg-surface/70 px-4 py-1 shadow-glass backdrop-blur-xl lg:flex">
          {primaryNavItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  "relative rounded-full px-4 py-2 text-sm font-medium transition-all",
                  "hover:text-primary",
                  isActive
                    ? "text-primary bg-primary/10 shadow-glow"
                    : "text-muted-foreground",
                )
              }
            >
              {({ isActive }) => (
                <span className="flex items-center gap-2">
                  <span>{item.label}</span>
                  {isActive && (
                    <motion.span
                      layoutId="nav-indicator"
                      className="h-1 w-1 rounded-full bg-primary"
                    />
                  )}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        {/* 4. CONDITIONAL RENDERING */}
        <div className="hidden items-center gap-3 lg:flex">
        

          {/* Auth Link: ONLY if NOT logged in */}
          {shouldShowAuth && (
            <Link
              to={authLink.to}
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-primary to-secondary px-5 py-2 text-sm font-semibold text-primary-foreground shadow-glow transition hover:shadow-lg hover:shadow-primary/40"
            >
              {authLink.label}
            </Link>
          )}

          <ThemeToggle />
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setIsMobileOpen((prev) => !prev)}
            aria-expanded={isMobileOpen}
            aria-controls="mobile-navigation"
            aria-label="Toggle navigation menu"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-surface/80 text-foreground shadow-md transition hover:border-primary/40 hover:text-primary"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </div>
      <div id="mobile-navigation" className="relative lg:hidden">
        <MobileNav isOpen={isMobileOpen} onClose={() => setIsMobileOpen(false)} />
      </div>
    </header>
  );
};

export default Header;