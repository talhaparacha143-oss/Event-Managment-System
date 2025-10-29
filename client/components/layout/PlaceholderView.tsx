import { Link } from "react-router-dom";
import { motion } from "framer-motion";

import GlassCard from "@/components/ui/glass-card";

interface PlaceholderViewProps {
  title: string;
  description: string;
  primaryAction?: {
    label: string;
    to: string;
  };
  secondaryAction?: {
    label: string;
    to: string;
  };
}

const PlaceholderView = ({
  title,
  description,
  primaryAction,
  secondaryAction,
}: PlaceholderViewProps) => {
  return (
    <section className="relative overflow-hidden">
      <div className="container flex min-h-[60vh] flex-col items-center justify-center gap-10 py-24 text-center">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="mx-auto max-w-3xl"
        >
          <p className="section-heading mb-4">Coming Soon</p>
          <h1 className="text-4xl font-semibold text-foreground md:text-5xl">
            {title}
          </h1>
          <p className="mt-5 text-base text-muted-foreground md:text-lg">
            {description}
          </p>
        </motion.div>

        {(primaryAction || secondaryAction) && (
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: "easeOut", delay: 0.1 }}
            className="flex flex-wrap items-center justify-center gap-4"
          >
            {primaryAction && (
              <Link
                to={primaryAction.to}
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-primary to-secondary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-glow transition hover:shadow-lg hover:shadow-primary/40"
              >
                {primaryAction.label}
              </Link>
            )}
            {secondaryAction && (
              <Link
                to={secondaryAction.to}
                className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-surface/70 px-6 py-3 text-sm font-semibold text-foreground shadow-glass transition hover:border-primary/40 hover:text-primary"
              >
                {secondaryAction.label}
              </Link>
            )}
          </motion.div>
        )}

        <GlassCard className="mx-auto max-w-2xl p-8 text-left">
          <h2 className="text-lg font-semibold text-foreground">
            Help us prioritize this experience
          </h2>
          <p className="mt-3 text-sm text-muted-foreground">
            The full flow is in progress. Tell us what you need most and we’ll
            refine the roadmap together.
          </p>
          <Link
            to="/networking"
            className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-primary"
          >
            Share feedback →
          </Link>
        </GlassCard>
      </div>
    </section>
  );
};

export default PlaceholderView;
