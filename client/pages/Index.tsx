// Index.tsx (Home Page)
import { Fragment, useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  AlarmClock,
  ArrowRight,
  Award,
  CalendarRange,
  ChartLine,
  Compass,
  Gift,
  Globe2,
  Handshake,
  MapPin,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  Star,
  Ticket,
  Users2,
  Zap,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { collection, getDocs } from "firebase/firestore";
import { firestore } from "@/lib/firebase";
import GlassCard from "@/components/ui/glass-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/use-toast";
import {
  addDoc,
  Timestamp,
} from "firebase/firestore";

const heroHighlights = [
  {
    icon: Sparkles,
    label: "Multi-role experiences",
    description: "Organizers, attendees, vendors, and admins operate harmoniously in one platform.",
  },
  {
    icon: Ticket,
    label: "Intelligent ticketing",
    description: "Tiered inventory, automated waitlists, QR passes, and real-time validation.",
  },
  {
    icon: ChartLine,
    label: "Insightful analytics",
    description: "Live dashboards surface trends, revenue, and engagement metrics instantly.",
  },
];

const eventCategories = [
  { title: "Weddings", icon: Gift, accent: "from-primary/20" },
  { title: "Corporate", icon: Handshake, accent: "from-secondary/20" },
  { title: "Festivals", icon: Globe2, accent: "from-primary/15" },
  { title: "Conferences", icon: Users2, accent: "from-secondary/15" },
  { title: "Birthdays", icon: Star, accent: "from-primary/25" },
  { title: "Academic", icon: AlarmClock, accent: "from-secondary/25" },
];

const stats = [
  { metric: "48k+", label: "Attendees delighted" },
  { metric: "12k", label: "Vendors activated" },
  { metric: "2.4M", label: "Tickets validated" },
  { metric: "86M", label: "Revenue orchestrated" },
];

const productPillars = [
  {
    title: "Orchestrate events with precision",
    description:
      "Build events through guided wizards, clone proven templates, and monitor capacity, budgets, and sustainability goals in real time.",
    icon: CalendarRange,
  },
  {
    title: "Delight attendees with seamless journeys",
    description:
      "Offer personalized discovery, frictionless registration, digital wallets, loyalty systems, and smart networking suggestions.",
    icon: Users2,
  },
  {
    title: "Empower vendors to shine",
    description:
      "Showcase portfolios, manage bookings, sync availability, and capture reviews to grow every partner relationship.",
    icon: Handshake,
  },
  {
    title: "Decision intelligence on autopilot",
    description:
      "Dynamic dashboards spotlight revenue, retention, sentiment, and performance across your entire event ecosystem.",
    icon: ChartLine,
  },
];

const timeline = [
  {
    title: "Plan smarter",
    description:
      "Centralize tasks, invite collaborators, and secure the perfect vendors with data-backed recommendations.",
    icon: Compass,
  },
  {
    title: "Engage deeper",
    description:
      "Automated reminders, polls, live Q&A, and social walls keep every attendee activated before day one.",
    icon: MessageCircle,
  },
  {
    title: "Execute flawlessly",
    description:
      "Real-time check-ins, QR validation, and issue escalation workflows help your team stay in sync on-site.",
    icon: ShieldCheck,
  },
  {
    title: "Grow continuously",
    description:
      "Post-event analytics, certificate delivery, loyalty tiers, and referrals accelerate your community flywheel.",
    icon: Award,
  },
];

const testimonials = [
  {
    quote:
      "Festovate brings every stakeholder together. Our team reduced manual workload by 60% and ticket conversions surged overnight.",
    author: "Maya Thompson",
    role: "Director of Experiential Marketing, Lumos Labs",
  },
  {
    quote:
      "Vendors finally have a transparent system. Availability sync and instant chat keep our productions running precisely.",
    author: "Elias Rivera",
    role: "Founder, Pulse Audio Visual",
  },
];

const Home = () => {
  const navigate = useNavigate();
  const [vendors, setVendors] = useState([]);
  const [halls, setHalls] = useState([]);
  const [equipment, setEquipment] = useState([]);
  const [selectedVendor, setSelectedVendor] = useState(null);
  const [selectedHall, setSelectedHall] = useState(null);
  const [selectedEquipment, setSelectedEquipment] = useState(null);
  const [showBookingForm, setShowBookingForm] = useState(false);
  const [bookingDetails, setBookingDetails] = useState({ name: "", contact: "" });
  const [bookingType, setBookingType] = useState("");
  const [bookingId, setBookingId] = useState("");

  useEffect(() => {
    const fetchServices = async () => {
      // Fetch Vendors
      const vendorsSnap = await getDocs(collection(firestore, "vendors"));
      setVendors(vendorsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })));

      // Fetch Halls
      const hallsSnap = await getDocs(collection(firestore, "halls"));
      setHalls(hallsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })));

      // Fetch Equipment
      const equipmentSnap = await getDocs(collection(firestore, "equipment"));
      setEquipment(equipmentSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    };
    fetchServices();
  }, []);

  const handleCategoryClick = (category) => {
    navigate(`/events?category=${category}`);
  };

  const handleBookService = async () => {
    // ---- VALIDATION -------------------------------------------------
    if (!bookingDetails.name.trim()) {
      toast.error("Please enter your name");
      return;
    }
    if (!bookingDetails.contact.trim()) {
      toast.error("Please enter your contact number");
      return;
    }

    try {
      await addDoc(collection(firestore, "bookingRequests"), {
        type: bookingType,         
        itemId: bookingId,         
        name: bookingDetails.name,
        contact: bookingDetails.contact,
        createdAt: Timestamp.now(),
      });

      toast.success("Booking request submitted!");
      setShowBookingForm(false);
      setBookingDetails({ name: "", contact: "" });
    } catch (err: any) {
      console.error("Booking error →", err);
      toast.error(err?.message ?? "Failed to submit booking.");
    }
  };

  const openBookingForm = (type, id) => {
    setBookingType(type);
    setBookingId(id);
    setShowBookingForm(true);
  };

  return (
    <div className="relative overflow-hidden">
      <HeroSection />
      <StatsRibbon />
      <ExperienceGrid />
      <CategoriesSection handleCategoryClick={handleCategoryClick} />
      <ServicesSection
        vendors={vendors.slice(0, 3)}
        halls={halls.slice(0, 3)}
        equipment={equipment.slice(0, 3)}
        setSelectedVendor={setSelectedVendor}
        setSelectedHall={setSelectedHall}
        setSelectedEquipment={setSelectedEquipment}
        openBookingForm={openBookingForm}
      />
      <JourneySection />
      <TestimonialsSection />
      <CallToAction />
      <Dialog open={showBookingForm} onOpenChange={setShowBookingForm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Book Service</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                value={bookingDetails.name}
                onChange={(e) => setBookingDetails({ ...bookingDetails, name: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="contact">Contact Number</Label>
              <Input
                id="contact"
                value={bookingDetails.contact}
                onChange={(e) => setBookingDetails({ ...bookingDetails, contact: e.target.value })}
              />
            </div>
            <Button onClick={handleBookService}>Submit Booking</Button>
          </div>
        </DialogContent>
      </Dialog>
      {/* Vendor Details Dialog */}
      <Dialog open={!!selectedVendor} onOpenChange={() => setSelectedVendor(null)}>
        <DialogContent>
          {selectedVendor && (
            <>
              <DialogTitle>{selectedVendor.name}</DialogTitle>
              <img src={selectedVendor.avatar} alt={selectedVendor.name} className="w-full h-auto rounded-lg mb-4" />
              <p>Category: {selectedVendor.category}</p>
              <p>Location: {selectedVendor.location}</p>
              <p>Description: {selectedVendor.description}</p>
              <p>Rating: {selectedVendor.rating.toFixed(1)} ({selectedVendor.reviews} reviews)</p>
              <p>Availability: {selectedVendor.availability}</p>
              <Button onClick={() => openBookingForm("vendor", selectedVendor.id)}>Book Vendor</Button>
            </>
          )}
        </DialogContent>
      </Dialog>
      {/* Hall Details Dialog */}
      <Dialog open={!!selectedHall} onOpenChange={() => setSelectedHall(null)}>
        <DialogContent>
          {selectedHall && (
            <>
              <DialogTitle>{selectedHall.name}</DialogTitle>
              <img src={selectedHall.images[0]} alt={selectedHall.name} className="w-full h-auto rounded-lg mb-4" />
              <p>City: {selectedHall.city}</p>
              <p>Address: {selectedHall.address}</p>
              <p>Capacity: {selectedHall.capacity}</p>
              <p>Price per Hour: PKR {selectedHall.pricePerHour}</p>
              <p>Description: {selectedHall.description}</p>
              <p>Amenities: {selectedHall.amenities.join(", ")}</p>
              <p>Availability: {selectedHall.availability}</p>
              <Button onClick={() => openBookingForm("hall", selectedHall.id)}>Book Hall</Button>
            </>
          )}
        </DialogContent>
      </Dialog>
      {/* Equipment Details Dialog */}
      <Dialog open={!!selectedEquipment} onOpenChange={() => setSelectedEquipment(null)}>
        <DialogContent>
          {selectedEquipment && (
            <>
              <DialogTitle>{selectedEquipment.name}</DialogTitle>
              <img src={selectedEquipment.image} alt={selectedEquipment.name} className="w-full h-auto rounded-lg mb-4" />
              <p>Category: {selectedEquipment.category}</p>
              <p>Price per Day: PKR {selectedEquipment.pricePerDay}</p>
              <p>Available: {selectedEquipment.available} / {selectedEquipment.quantity}</p>
              <p>Description: {selectedEquipment.description}</p>
              <Button onClick={() => openBookingForm("equipment", selectedEquipment.id)}>Book Equipment</Button>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

const HeroSection = () => {
  return (
    <section className="relative py-24 md:py-32">
      <div className="container">
        <div className="grid items-center gap-16 lg:grid-cols-[1.15fr,1fr]">
          <div className="space-y-8">
            <motion.div
              initial={{ opacity: 0, y: 28 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: "easeOut" }}
              className="inline-flex items-center gap-3 rounded-full border border-white/20 bg-surface/60 px-4 py-2 text-xs font-semibold uppercase tracking-[0.4em] text-primary/80"
            >
              <Zap className="h-4 w-4 text-secondary" />
              Event intelligence engine
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 28 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: "easeOut", delay: 0.05 }}
              className="text-4xl font-semibold leading-tight text-foreground md:text-6xl"
            >
              Empower every event lifecycle with
              <span className="text-gradient"> Festovate</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 32 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: "easeOut", delay: 0.1 }}
              className="max-w-xl text-lg text-muted-foreground"
            >
              Design unforgettable experiences with collaborative planning, real-time analytics, gamified attendee journeys, and privacy-first networking—without switching tools.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 32 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: "easeOut", delay: 0.14 }}
              className="flex flex-col gap-4 sm:flex-row"
            >
              <Link
                to="/dashboard?view=create"
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-primary to-secondary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-glow transition hover:shadow-lg hover:shadow-primary/40"
              >
                Launch an event
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/events"
                className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-surface/70 px-6 py-3 text-sm font-semibold text-foreground shadow-glass transition hover:border-primary/40 hover:text-primary"
              >
                Browse event gallery
              </Link>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 32 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: "easeOut", delay: 0.18 }}
              className="grid gap-4 sm:grid-cols-3"
            >
              {heroHighlights.map(({ icon: Icon, label, description }) => (
                <GlassCard key={label} className="h-full p-5">
                  <div className="flex items-center gap-2 text-sm font-semibold text-primary">
                    <Icon className="h-4 w-4" />
                    {label}
                  </div>
                  <p className="mt-3 text-sm text-muted-foreground">{description}</p>
                </GlassCard>
              ))}
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0, scale: 0.92, rotate: -4 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            transition={{ duration: 0.7, ease: "easeOut", delay: 0.2 }}
            className="relative"
          >
            <GlassCard className="relative mx-auto max-w-md overflow-hidden p-6">
              <div className="absolute -inset-20 rounded-full bg-primary/10 blur-3xl" />
              <div className="relative space-y-6">
                <div>
                  <p className="text-sm font-medium text-secondary">Real-time timeline</p>
                  <p className="mt-1 text-3xl font-semibold text-foreground">
                    Event Aurora Summit
                  </p>
                  <p className="text-sm text-muted-foreground">
                    June 12, 2025 · Singapore · Hybrid Experience
                  </p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-background/60 p-4 backdrop-blur">
                  <div className="flex items-center justify-between text-sm font-semibold text-foreground">
                    <span>Check-in progress</span>
                    <span className="text-primary">82%</span>
                  </div>
                  <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-border">
                    <div className="h-full w-[82%] rounded-full bg-gradient-to-r from-primary to-secondary" />
                  </div>
                  <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                    <span>Doors open 08:30</span>
                    <span>VIP track starts 09:15</span>
                  </div>
                </div>
                <div className="grid gap-3">
                  {[
                    { icon: Users2, label: "Attendees on-site", value: "1,240" },
                    { icon: MapPin, label: "Vendor activations", value: "36" },
                    { icon: ShieldCheck, label: "Security alerts", value: "0" },
                  ].map(({ icon: Icon, label, value }) => (
                    <div
                      key={label}
                      className="flex items-center justify-between rounded-xl border border-white/10 bg-surface/70 px-3 py-2 text-sm"
                    >
                      <div className="flex items-center gap-2">
                        <Icon className="h-4 w-4 text-primary" />
                        <span className="text-muted-foreground">{label}</span>
                      </div>
                      <span className="font-semibold text-foreground">{value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </GlassCard>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

const StatsRibbon = () => {
  return (
    <section className="py-12">
      <div className="container">
        <GlassCard className="grid gap-8 px-6 py-8 md:grid-cols-4">
          {stats.map((item) => (
            <div key={item.metric} className="text-center md:text-left">
              <p className="text-3xl font-semibold text-foreground md:text-4xl">
                {item.metric}
              </p>
              <p className="mt-2 text-sm uppercase tracking-[0.3em] text-muted-foreground">
                {item.label}
              </p>
            </div>
          ))}
        </GlassCard>
      </div>
    </section>
  );
};

const ExperienceGrid = () => {
  return (
    <section className="py-20">
      <div className="container">
        <div className="mx-auto max-w-3xl text-center">
          <p className="section-heading">Platform pillars</p>
          <h2 className="mt-3 text-3xl font-semibold text-foreground md:text-5xl">
            A single command center for the entire event lifecycle
          </h2>
          <p className="mt-4 text-base text-muted-foreground">
            Festovate unifies planning, engagement, service delivery, and growth
            into one cohesive platform, no matter the scale of your experiences.
          </p>
        </div>
        <div className="mt-12 grid gap-6 md:grid-cols-2">
          {productPillars.map(({ title, description, icon: Icon }) => (
            <GlassCard key={title} className="flex h-full flex-col gap-4 p-6">
              <div className="flex items-center gap-3 text-sm font-semibold text-primary">
                <Icon className="h-5 w-5" />
                {title}
              </div>
              <p className="text-sm text-muted-foreground">{description}</p>
            </GlassCard>
          ))}
        </div>
      </div>
    </section>
  );
};

const CategoriesSection = ({ handleCategoryClick }) => {
  return (
    <section className="py-20">
      <div className="container">
        <div className="flex flex-col gap-6 text-center">
          <p className="section-heading">Categories</p>
          <h2 className="text-3xl font-semibold text-foreground md:text-5xl">
            Crafted for every type of event
          </h2>
          <p className="mx-auto max-w-2xl text-base text-muted-foreground">
            Mix-and-match templates, workflows, and automations across diverse
            experiences—from boutique gatherings to global conferences.
          </p>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {eventCategories.map(({ title, icon: Icon, accent }) => (
            <GlassCard
              key={title}
              className={`group relative overflow-hidden p-6 transition hover:-translate-y-1 hover:shadow-glow cursor-pointer`}
              onClick={() => handleCategoryClick(title)}
            >
              <div
                className={`absolute -right-10 top-0 h-24 w-24 rounded-full bg-gradient-to-br ${accent} to-secondary/10 blur-2xl transition-opacity group-hover:opacity-90`}
              />
              <div className="relative flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <Icon className="h-5 w-5" />
                </div>
                <div className="text-left">
                  <p className="text-lg font-semibold text-foreground">{title}</p>
                  <p className="mt-1 text-xs uppercase tracking-[0.25em] text-muted-foreground">
                    Tailored workflows
                  </p>
                </div>
              </div>
            </GlassCard>
          ))}
        </div>
      </div>
    </section>
  );
};

const ServicesSection = ({ vendors, halls, equipment, setSelectedVendor, setSelectedHall, setSelectedEquipment, openBookingForm }) => {
  return (
    <section className="py-20">
      <div className="container">
        <div className="text-center">
          <h2 className="text-3xl font-semibold text-foreground md:text-5xl">Our Services</h2>
          <p className="mt-4 text-base text-muted-foreground">Explore vendors, halls, and equipment for your events.</p>
        </div>
        <div className="mt-10">
          <div className="flex justify-between items-center">
            <h3 className="text-2xl font-semibold">Vendors</h3>
            <Link to="/services?tab=vendors">
              <Button variant="link">Show More</Button>
            </Link>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 mt-4">
            {vendors.map((vendor) => (
              <GlassCard key={vendor.id} className="p-4 cursor-pointer hover:shadow-glow" onClick={() => setSelectedVendor(vendor)}>
                <img src={vendor.avatar} alt={vendor.name} className="w-full h-48 object-cover rounded-lg mb-4" />
                <h4 className="font-semibold text-lg">{vendor.name}</h4>
                <p className="text-sm text-muted-foreground">Category: {vendor.category}</p>
                <p className="text-sm text-muted-foreground">Location: {vendor.location}</p>
                <p className="text-sm text-muted-foreground">Rating: {vendor.rating.toFixed(1)} ({vendor.reviews} reviews)</p>
                <Button variant="secondary" className="mt-4 w-full" onClick={(e) => { e.stopPropagation(); openBookingForm("vendor", vendor.id); }}>Book Now</Button>
              </GlassCard>
            ))}
          </div>
        </div>
        <div className="mt-10">
          <div className="flex justify-between items-center">
            <h3 className="text-2xl font-semibold">Halls</h3>
            <Link to="/services?tab=halls">
              <Button variant="link">Show More</Button>
            </Link>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 mt-4">
            {halls.map((hall) => (
              <GlassCard key={hall.id} className="p-4 cursor-pointer hover:shadow-glow" onClick={() => setSelectedHall(hall)}>
                <img src={hall.images[0]} alt={hall.name} className="w-full h-48 object-cover rounded-lg mb-4" />
                <h4 className="font-semibold text-lg">{hall.name}</h4>
                <p className="text-sm text-muted-foreground">City: {hall.city}</p>
                <p className="text-sm text-muted-foreground">Capacity: {hall.capacity}</p>
                <p className="text-sm text-muted-foreground">Price per Hour: PKR {hall.pricePerHour}</p>
                <Button variant="secondary" className="mt-4 w-full" onClick={(e) => { e.stopPropagation(); openBookingForm("hall", hall.id); }}>Book Now</Button>
              </GlassCard>
            ))}
          </div>
        </div>
        <div className="mt-10">
          <div className="flex justify-between items-center">
            <h3 className="text-2xl font-semibold">Equipment</h3>
            <Link to="/services?tab=equipment">
              <Button variant="link">Show More</Button>
            </Link>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 mt-4">
            {equipment.map((equip) => (
              <GlassCard key={equip.id} className="p-4 cursor-pointer hover:shadow-glow" onClick={() => setSelectedEquipment(equip)}>
                <img src={equip.image} alt={equip.name} className="w-full h-48 object-cover rounded-lg mb-4" />
                <h4 className="font-semibold text-lg">{equip.name}</h4>
                <p className="text-sm text-muted-foreground">Category: {equip.category}</p>
                <p className="text-sm text-muted-foreground">Price per Day: PKR {equip.pricePerDay}</p>
                <p className="text-sm text-muted-foreground">Available: {equip.available} / {equip.quantity}</p>
                <Button variant="secondary" className="mt-4 w-full" onClick={(e) => { e.stopPropagation(); openBookingForm("equipment", equip.id); }}>Book Now</Button>
              </GlassCard>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

const JourneySection = () => {
  return (
    <section className="py-20">
      <div className="container grid gap-10 lg:grid-cols-[1.1fr,1fr]">
        <div>
          <p className="section-heading">Complete journey</p>
          <h2 className="mt-4 text-3xl font-semibold text-foreground md:text-5xl">
            Deliver excellence before, during, and after every event
          </h2>
          <p className="mt-5 text-base text-muted-foreground">
            We architect Festovate to be the connective tissue between planning
            teams, partners, and communities. See how each stage is orchestrated
            with care and automation.
          </p>
          <GlassCard className="mt-8 space-y-6 p-6">
            {timeline.map(({ title, description, icon: Icon }, index) => (
              <Fragment key={title}>
                <div className="flex items-start gap-4">
                  <div className="mt-1 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/15 to-secondary/20 text-primary">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-lg font-semibold text-foreground">{title}</p>
                    <p className="mt-2 text-sm text-muted-foreground">{description}</p>
                  </div>
                </div>
                {index !== timeline.length - 1 && (
                  <div className="h-px bg-gradient-to-r from-white/20 via-white/10 to-transparent" />
                )}
              </Fragment>
            ))}
          </GlassCard>
        </div>
        <GlassCard className="relative overflow-hidden p-8">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-secondary/10 to-transparent" />
          <div className="relative space-y-6">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.4em] text-secondary">
                Smart notifications
              </p>
              <p className="mt-3 text-2xl font-semibold text-foreground">
                Automate emails, reminders, and in-app alerts with a few clicks
              </p>
            </div>
            <div className="space-y-5 text-sm text-muted-foreground">
              <div className="rounded-2xl border border-white/10 bg-background/70 p-4">
                <p className="text-xs uppercase tracking-[0.35em] text-primary">
                  Scheduled
                </p>
                <p className="mt-2 font-semibold text-foreground">
                  Registration confirmation + QR ticket
                </p>
                <p className="mt-1 text-xs">Delivered via EmailJS & in-app feed</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-background/70 p-4">
                <p className="text-xs uppercase tracking-[0.35em] text-secondary">
                  Triggered
                </p>
                <p className="mt-2 font-semibold text-foreground">
                  Waitlist clearance + payment prompt
                </p>
                <p className="mt-1 text-xs">Auto-sends when capacity frees up</p>
              </div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-background/80 p-4 text-xs text-muted-foreground">
              <p className="font-semibold text-foreground">Security & compliance</p>
              <p className="mt-2">
                Role-based access controls are enforced through Firebase Auth
                and Firestore security rules for peace of mind.
              </p>
            </div>
          </div>
        </GlassCard>
      </div>
    </section>
  );
};

const TestimonialsSection = () => {
  return (
    <section className="py-24">
      <div className="container">
        <div className="mx-auto max-w-3xl text-center">
          <p className="section-heading">Trusted globally</p>
          <h2 className="mt-3 text-3xl font-semibold text-foreground md:text-5xl">
            Teams orchestrate flagship events with Festovate
          </h2>
        </div>
        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {testimonials.map((testimonial) => (
            <GlassCard key={testimonial.author} className="h-full p-6">
              <p className="text-lg text-foreground">“{testimonial.quote}”</p>
              <div className="mt-6 text-sm text-muted-foreground">
                <p className="font-semibold text-foreground">{testimonial.author}</p>
                <p>{testimonial.role}</p>
              </div>
            </GlassCard>
          ))}
        </div>
      </div>
    </section>
  );
};

const CallToAction = () => {
  return (
    <section className="pb-24">
      <div className="container">
        <GlassCard className="relative overflow-hidden p-10 text-center">
          <div className="absolute -right-32 top-1/2 h-64 w-64 -translate-y-1/2 rounded-full bg-gradient-to-br from-primary/25 to-secondary/20 blur-3xl" />
          <div className="relative mx-auto max-w-3xl space-y-6">
            <p className="section-heading text-secondary">Ready to elevate</p>
            <h2 className="text-3xl font-semibold text-foreground md:text-5xl">
              Build your next signature experience on Festovate
            </h2>
            <p className="text-base text-muted-foreground">
              Centralize operations, engagement, personalize attendee journeys, and unlock
              unparalleled insights—with Firebase-powered infrastructure and a
              glassmorphism aesthetic your stakeholders will love.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <Link
                to="/dashboard?view=create"
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-primary to-secondary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-glow transition hover:shadow-lg hover:shadow-primary/40"
              >
                Start building now
              </Link>
              <Link
                to="/networking"
                className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-surface/70 px-6 py-3 text-sm font-semibold text-foreground shadow-glass transition hover:border-primary/40 hover:text-primary"
              >
                Join the community
              </Link>
            </div>
          </div>
        </GlassCard>
      </div>
    </section>
  );
};

export default Home;