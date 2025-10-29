import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, X } from "lucide-react";
import { Link } from "react-router-dom";

import ThemeToggle from "@/components/ui/theme-toggle";
import { cn } from "@/lib/utils";

import { primaryNavItems } from "./navigation";

interface MobileNavProps {
  isOpen: boolean;
  onClose: () => void;
}

const MobileNav = ({ isOpen, onClose }: MobileNavProps) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 0.25, ease: "easeOut" }}
          className="absolute inset-x-4 top-20 z-40 rounded-3xl border border-white/20 bg-background/95 p-6 shadow-glow backdrop-blur-xl dark:bg-background/90 lg:hidden"
        >
          <div className="flex items-center justify-between gap-4 pb-4">
            <div>
              <p className="text-sm font-medium uppercase tracking-[0.35em] text-primary">
                Menu
              </p>
              <p className="text-sm text-muted-foreground">
                Navigate the Festovate platform
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close menu"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-surface/80 transition hover:border-primary/40 hover:text-primary"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <nav className="flex flex-col gap-3">
            {primaryNavItems.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={onClose}
                className={cn(
                  "glass-panel group flex flex-col gap-1 rounded-2xl border border-white/10 bg-surface/80 p-4 transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-glow",
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="text-base font-semibold text-foreground">
                    {item.label}
                  </span>
                  <ArrowRight className="h-4 w-4 text-muted-foreground transition group-hover:text-primary" />
                </div>
                <p className="text-sm text-muted-foreground">
                  {item.description}
                </p>
              </Link>
            ))}
          </nav>

         
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default MobileNav;
