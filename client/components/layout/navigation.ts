export interface NavLinkItem {
  label: string;
  to: string;
  description: string;
}

export const primaryNavItems: NavLinkItem[] = [
  {
    label: "Home",
    to: "/",
    description: "Discover curated experiences across every category and interest.",
  },
  {
    label: "Events",
    to: "/events",
    description: "Discover curated experiences across every category and interest.",
  },
  {
    label: "Services",
    to: "/Services",
    description: "Find trusted partners for venues, catering, production, and more.",
  },
  {
    label: "Dashboard",
    to: "/dashboard",
    description: "Manage events, analytics, attendees, and revenue in one command center.",
  },
 
  
];


export const authLink = {
  label: "Account",
  to: "/Auth",
};
