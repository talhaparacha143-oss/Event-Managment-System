import { Link } from "react-router-dom";
import { Github, Linkedin, Twitter } from "lucide-react";

const footerLinks = [
  {
    title: "Platform",
    links: [
      { label: "Events", to: "/events" },
      { label: "Vendors", to: "/vendors" },
    ],
  },
  {
    title: "Resources",
    links: [
      { label: "Documentation", to: "/dashboard" },
      { label: "Help Center", to: "/dashboard" },
      { label: "Community", to: "/networking" },
      { label: "Status", to: "/calendar" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About", to: "/" },
      { label: "Careers", to: "/" },
      { label: "Press", to: "/" },
      { label: "Contact", to: "/vendors" },
    ],
  },
];

const Footer = () => {
  return (
    <footer className="relative border-t border-white/10 bg-background/80 backdrop-blur-xl">
      <div className="container py-12">
        <div className="grid gap-10 md:grid-cols-[1.5fr,repeat(3,1fr)]">
          <div className="space-y-4">
            <p className="text-sm font-semibold uppercase tracking-[0.35em] text-primary">
              Festovate
            </p>
            <p className="text-2xl font-semibold text-foreground">
              Orchestrate extraordinary experiences.
            </p>
            <p className="max-w-sm text-sm text-muted-foreground">
              Centralize planning, amplify attendee joy, and unlock actionable
              insights across every event lifecycle.
            </p>
            <div className="flex items-center gap-3">
              {[Twitter, Linkedin, Github].map((Icon) => (
                <a
                  key={Icon.displayName ?? Icon.name}
                  href="#"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-surface/80 text-muted-foreground transition hover:border-primary/50 hover:text-primary"
                  aria-label={`Visit Festovate on ${(Icon.displayName ?? Icon.name).toLowerCase()}`}
                >
                  <Icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>
          {footerLinks.map((section) => (
            <div key={section.title} className="space-y-4">
              <p className="text-sm font-semibold uppercase tracking-[0.3em] text-primary/80">
                {section.title}
              </p>
              <ul className="space-y-2 text-sm text-muted-foreground">
                {section.links.map((item) => (
                  <li key={item.label}>
                    <Link
                      to={item.to}
                      className="transition hover:text-primary"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-10 flex flex-col gap-2 border-t border-white/10 pt-6 text-sm text-muted-foreground md:flex-row md:items-center md:justify-between">
          <p>© {new Date().getFullYear()} Festovate. All rights reserved.</p>
          <div className="flex gap-4">
            <Link to="/dashboard" className="transition hover:text-primary">
              Privacy
            </Link>
            <Link to="/dashboard" className="transition hover:text-primary">
              Terms
            </Link>
            <Link to="/dashboard" className="transition hover:text-primary">
              Cookies
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
