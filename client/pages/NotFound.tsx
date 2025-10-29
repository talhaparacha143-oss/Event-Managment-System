import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

import GlassCard from "@/components/ui/glass-card";

const NotFound = () => {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background/90">
      <GlassCard className="mx-4 flex max-w-xl flex-col items-center gap-6 p-10 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-primary/10 text-primary">
          
        </div>
        <div className="space-y-2">
          <p className="section-heading">404</p>
          <h1 className="text-3xl font-semibold text-foreground">
            This constellation of experiences hasn't launched yet
          </h1>
          <p className="text-sm text-muted-foreground">
            The page you’re looking for might be in planning or archived. Navigate
            back to Festovate’s core flows to continue building extraordinary
            moments.
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-primary to-secondary px-5 py-2 text-sm font-semibold text-primary-foreground shadow-glow"
          >
            <ArrowLeft className="h-4 w-4" />
            Return home
          </Link>
          <Link
            to="/events"
            className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-surface/70 px-5 py-2 text-sm font-semibold text-foreground shadow-glass hover:border-primary/40 hover:text-primary"
          >
            View events
          </Link>
        </div>
      </GlassCard>
    </div>
  );
};

export default NotFound;
