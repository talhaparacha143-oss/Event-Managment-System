// Events.tsx
import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  BadgeCheck,
  BookmarkPlus,
  CalendarDays,
  Filter,
  Loader2,
  MapPin,
  RefreshCw,
  SortAsc,
  Sparkles,
  Star,
  Ticket,
  Users2,
} from "lucide-react";
import { format, formatDistanceToNowStrict } from "date-fns";
import { collection, getDocs, query, where, addDoc, doc, updateDoc } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Timestamp } from "firebase/firestore";
import GlassCard from "@/components/ui/glass-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "@/components/ui/use-toast";
import { auth, firestore } from "@/lib/firebase";

interface EventRecord {
  id: string;
  title: string;
  startDate: Date;
  endDate: Date;
  description: string;
  bannerImage: string;
  venue: string;
  location: {
    address: string;
    city: string;
    country: string;
  };
  category: string;
  tags: string[];
  status: string;
  pricing: {
    model: "free" | "paid" | "mixed";
    min: number;
    max: number;
    currency: string;
  };
  ticketTypes: {
    id: string;
    name: string;
    price: number;
    capacity: number;
    sold: number;
    benefits?: string[];
  }[];
  capacity: number;
  organizer: {
    id: string;
    name: string;
    avatarUrl?: string;
  };
  analytics: {
    registrations: number;
    waitlist: number;
    favorites: number;
    rating: number;
    reviews: number;
  };
  type: "free" | "ticketed";
  price?: number;
  includedPerks?: string;
}

const priceFilters = [
  { value: "any", label: "Any price" },
  { value: "free", label: "Free" },
  { value: "paid", label: "Paid" },
  { value: "mixed", label: "Mixed" },
];

const sortOptions = [
  { value: "date", label: "Soonest" },
  { value: "popularity", label: "Most popular" },
  { value: "rating", label: "Highest rated" },
  { value: "price", label: "Lowest price" },
];

type ActiveTab = "upcoming" | "past" | "completed";

const EventsPage = () => {
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [priceModel, setPriceModel] = useState<string>(priceFilters[0].value);
  const [sortBy, setSortBy] = useState<string>(sortOptions[0].value);
  const [activeTab, setActiveTab] = useState<ActiveTab>("upcoming");
  const [selectedEvent, setSelectedEvent] = useState<EventRecord | null>(null);
  const [bookmarkedEvents, setBookmarkedEvents] = useState<Set<string>>(new Set());
  const [currentPage, setCurrentPage] = useState(1);
  const perPage = 10;
  const [searchParams] = useSearchParams();

  useEffect(() => {
    const paramCategory = searchParams.get("category");
    if (paramCategory) {
      setSearchTerm(paramCategory);
    }
  }, [searchParams]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setCurrentUser(currentUser);
    });
    return () => unsubscribe();
  }, []);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["events"],
    queryFn: async () => {
      const eventsQ = query(collection(firestore, "events"), where("status", "==", "published"));
      const eventsSnap = await getDocs(eventsQ);
      const eventsData = eventsSnap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          ...data,
          startDate: data.startDate.toDate(),
          endDate: data.endDate ? data.endDate.toDate() : new Date(data.startDate.toDate().getTime() + 2 * 60 * 60 * 1000), // Default 2 hours if no endDate
          pricing: {
            model: data.type === "free" ? "free" : "paid",
            min: data.price || 0,
            max: data.price || 0,
            currency: "USD",
          },
          ticketTypes: [
            {
              id: "general",
              name: "General Admission",
              price: data.price || 0,
              capacity: data.capacity,
              sold: data.analytics.registrations,
              benefits: data.includedPerks ? [data.includedPerks] : [],
            },
          ],
          organizer: {
            id: data.clientId,
            name: data.clientName,
            avatarUrl: "", // Fetch if needed
          },
          venue: data.location.city,
          tags: data.category ? [data.category] : [], // Add if needed
          analytics: {
            ...data.analytics,
            waitlist: 0,
            favorites: 0,
            rating: 0,
            reviews: 0,
          },
        } as EventRecord;
      });
      return { events: eventsData, source: "firebase" };
    },
    staleTime: 1000 * 60 * 5,
  });

  const eventsList = data?.events ?? [];

  const filteredEvents = useMemo(() => {
    const search = searchTerm.trim().toLowerCase();

    return eventsList
      .filter((event) => {
        if (activeTab === "upcoming" && !isEventUpcoming(event)) {
          return false;
        }
        if (activeTab === "past" && isEventUpcoming(event)) {
          return false;
        }
        if (activeTab === "completed" && event.status !== "completed") {
          return false;
        }

        if (priceModel !== "any" && event.pricing.model !== priceModel) {
          return false;
        }

        if (!search) {
          return true;
        }

        return (
          (event.title ?? '').toLowerCase().includes(search) ||
          (event.description ?? '').toLowerCase().includes(search) ||
          (event.location.city ?? '').toLowerCase().includes(search) ||
          (event.location.country ?? '').toLowerCase().includes(search) ||
          event.tags.some((tag) => (tag ?? '').toLowerCase().includes(search))
        );
      })
      .sort((a, b) => {
        switch (sortBy) {
          case "date":
            return a.startDate.getTime() - b.startDate.getTime();
          case "popularity":
            return b.analytics.registrations - a.analytics.registrations;
          case "rating":
            return b.analytics.rating - a.analytics.rating;
          case "price": {
            const aPrice = a.pricing.min ?? a.ticketTypes[0]?.price ?? 0;
            const bPrice = b.pricing.min ?? b.ticketTypes[0]?.price ?? 0;
            return aPrice - bPrice;
          }
          default:
            return 0;
        }
      });
  }, [eventsList, activeTab, priceModel, sortBy, searchTerm]);

  // Pagination
  const totalPages = Math.ceil(filteredEvents.length / perPage);
  const paginatedEvents = filteredEvents.slice((currentPage - 1) * perPage, currentPage * perPage);

  const handleBuyTicket = async (event: EventRecord) => {
    if (!currentUser) {
      navigate("/auth");
      return;
    }
    try {
      const ticketPrice = event.type === "free" ? 0 : event.price || 89;
      const ticketData = {
        attendeeId: currentUser.uid,
        eventId: event.id,
        eventName: event.title,
        ticketType: "General Admission",
        date: Timestamp.fromDate(event.startDate),
        status: "confirmed",
        price: ticketPrice,
      };
      await addDoc(collection(firestore, "tickets"), ticketData);
      await updateDoc(doc(firestore, "events", event.id), {
        "analytics.registrations": event.analytics.registrations + 1,
        "analytics.revenue": event.analytics.revenue + ticketPrice,
      });
      toast.success("Ticket purchased successfully");
      refetch();
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const handleBookmark = (event: EventRecord) => {
    setBookmarkedEvents((prev) => {
      const next = new Set(prev);
      if (next.has(event.id)) {
        next.delete(event.id);
        toast.success("Removed from interested");
      } else {
        next.add(event.id);
        toast.success("Saved to interested");
      }
      return next;
    });
  };

  const handleAddToCalendar = (event: EventRecord) => {
    const start = format(event.startDate, "yyyyMMdd'T'HHmmss");
    const end = format(event.endDate, "yyyyMMdd'T'HHmmss");
    const location = [
      event.venue,
      event.location.address,
      `${event.location.city}${event.location.city && event.location.country ? ", " : ""}${event.location.country}`,
    ]
      .filter(Boolean)
      .join(", ")
      .replace(/,/g, "\\,");

    const description = event.description.replace(/\s+/g, " ").replace(/\n/g, " ");

    const icsLines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Festovate//EN",
      "BEGIN:VEVENT",
      `UID:${event.id}@Festovate`,
      `DTSTAMP:${start}`,
      `DTSTART:${start}`,
      `DTEND:${end}`,
      `SUMMARY:${event.title}`,
      `LOCATION:${location}`,
      `DESCRIPTION:${description}`,
      "END:VEVENT",
      "END:VCALENDAR",
    ];

    const blob = new Blob([icsLines.join("\n")], { type: "text/calendar" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${event.title.replace(/\s+/g, "-").toLowerCase()}.ics`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success("Calendar invite generated");
  };

  const renderSkeleton = () => (
    <div className="grid gap-6 lg:grid-cols-2">
      {Array.from({ length: 4 }).map((_, index) => (
        <GlassCard key={`skeleton-${index}`} className="p-6">
          <Skeleton className="h-48 w-full rounded-2xl" />
          <div className="mt-6 space-y-4">
            <Skeleton className="h-6 w-3/5" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
            <div className="flex gap-3">
              <Skeleton className="h-9 w-28" />
              <Skeleton className="h-9 w-28" />
            </div>
          </div>
        </GlassCard>
      ))}
    </div>
  );

  const emptyState = (
    <GlassCard className="p-10 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary">
        <Sparkles className="h-6 w-6" />
      </div>
      <h3 className="mt-6 text-2xl font-semibold text-foreground">No experiences match your filters</h3>
      <p className="mt-3 text-sm text-muted-foreground">
        Try broadening your search or explore another category to uncover signature Festovate events.
      </p>
      <Button className="mt-6" variant="outline" onClick={() => {
        setPriceModel(priceFilters[0].value);
        setSortBy(sortOptions[0].value);
        setSearchTerm("");
      }}>
        Reset filters
      </Button>
    </GlassCard>
  );

  return (
    <div className="relative overflow-hidden pb-24 pt-16">
      <div className="container">
        <GlassCard className="relative overflow-hidden p-10 lg:p-14">
          <div className="absolute -top-24 right-0 h-64 w-64 rounded-full bg-primary/20 blur-3xl" />
          <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl space-y-5">
              <Badge variant="outline" className="border-primary/40 text-primary">
                Curated experiences
              </Badge>
              <h1 className="text-4xl font-semibold text-foreground md:text-5xl">
                Discover events engineered for unforgettable outcomes
              </h1>
              <p className="text-base text-muted-foreground md:text-lg">
                Filter across categories, pricing models, and engagement signals. Switch between live Firestore data or curated mock experiences when Firebase configuration is missing.
              </p>
              <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-background/70 px-3 py-1">
                  <BadgeCheck className="h-4 w-4 text-secondary" />
                  Source:
                  <span className="font-semibold text-foreground">
                    {data?.source ?? "Loading..."}
                  </span>
                </div>
                <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-background/70 px-3 py-1">
                  <Users2 className="h-4 w-4 text-primary" />
                  {eventsList.length} experiences
                </div>
              </div>
            </div>
            <div className="w-full max-w-sm space-y-4">
              <div className="relative">
                <Input
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  placeholder="Search by keyword, city, or hashtag"
                  className="h-12 rounded-2xl border-white/30 bg-white/70 pl-11 text-base shadow-glass backdrop-blur"
                />
                <Filter className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
              </div>
              <Button
                variant="outline"
                className="w-full rounded-2xl border-primary/30"
                onClick={() => refetch()}
              >
                <RefreshCw className="mr-2 h-4 w-4" /> Refresh feed
              </Button>
            </div>
          </div>
        </GlassCard>

        <div className="mt-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <Tabs
            value={activeTab}
            onValueChange={(value) => setActiveTab(value as ActiveTab)}
            className="w-full lg:w-auto"
          >
            <TabsList className="grid h-12 w-full grid-cols-3 rounded-2xl border border-white/20 bg-background/60 text-sm shadow-glass">
              <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
              <TabsTrigger value="past">Past</TabsTrigger>
              <TabsTrigger value="completed">Completed</TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="flex w-full flex-col gap-4 sm:flex-row sm:items-center sm:justify-end">
            <Select value={priceModel} onValueChange={setPriceModel}>
              <SelectTrigger className="h-11 w-full rounded-2xl border-white/30 bg-background/70 sm:w-40">
                <SelectValue placeholder="Price" />
              </SelectTrigger>
              <SelectContent>
                {priceFilters.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger className="h-11 w-full rounded-2xl border-white/30 bg-background/70 sm:w-44">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                {sortOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    <div className="flex items-center gap-2">
                      <SortAsc className="h-4 w-4 text-muted-foreground" />
                      {option.label}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <Tabs value={activeTab} className="mt-10">
          <TabsContent value={activeTab} className="mt-0">
            {isLoading && renderSkeleton()}
            {isError && !isLoading && (
              <GlassCard className="p-10 text-center text-sm text-destructive">
                We couldn't load events right now. Please verify your Firebase security rules or try refreshing the feed.
              </GlassCard>
            )}
            {!isLoading && !isError && filteredEvents.length === 0 && emptyState}
            {!isLoading && paginatedEvents.length > 0 && (
              <div className="grid gap-6 lg:grid-cols-2">
                {paginatedEvents.map((event) => (
                  <GlassCard key={event.id} className="group overflow-hidden p-0">
                    <div className="relative">
                      <img
                        src={event.bannerImage}
                        alt={event.title}
                        className="h-52 w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                      />
                      <div className="absolute inset-x-0 bottom-0 flex items-center justify-between p-4 text-xs text-white">
                        <div className="flex flex-wrap gap-2">
                          {event.tags.map((tag) => (
                            <Badge key={tag} variant="secondary" className="bg-white/20 text-foreground">
                              #{tag}
                            </Badge>
                          ))}
                          <div className="ml-auto inline-flex items-center gap-2 rounded-full bg-black/30 px-3 py-1 text-xs">
                            <Users2 className="h-3.5 w-3.5" />
                            {event.analytics.registrations.toLocaleString()} registered
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-6 p-6">
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                          <div className="inline-flex items-center gap-2">
                            <CalendarDays className="h-4 w-4 text-primary" />
                            {format(event.startDate, "MMM d, yyyy • h:mm a")} · {eventDurationHours(event)}h journey
                          </div>
                          <div className="inline-flex items-center gap-2">
                            <MapPin className="h-4 w-4 text-secondary" />
                            {event.venue} · {event.location.city}, {event.location.country}
                          </div>
                        </div>
                        <h3 className="text-2xl font-semibold text-foreground">{event.title}</h3>
                        <p className="text-sm text-muted-foreground">
                          {event.description}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-4 text-sm">
                        <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-primary">
                          <Ticket className="h-4 w-4" />
                          {event.pricing.model === "free"
                            ? "Free admission"
                            : `${event.pricing.currency} ${Math.round(
                                event.pricing.min ?? event.ticketTypes[0]?.price ?? 0,
                              ).toLocaleString()}${
                                event.pricing.max && event.pricing.max !== event.pricing.min
                                  ? ` – ${Math.round(event.pricing.max).toLocaleString()}`
                                  : ""
                              }`}
                        </div>
                        <div className="inline-flex items-center gap-2 rounded-full bg-secondary/10 px-3 py-1 text-secondary-foreground">
                          <Star className="h-4 w-4 text-secondary" />
                          {event.analytics.rating.toFixed(1)} ({event.analytics.reviews} reviews)
                        </div>
                        {event.analytics.waitlist > 0 && (
                          <div className="inline-flex items-center gap-2 rounded-full bg-destructive/10 px-3 py-1 text-destructive">
                            <Sparkles className="h-4 w-4" /> Waitlist {event.analytics.waitlist}
                          </div>
                        )}
                      </div>

                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="text-xs uppercase tracking-[0.3em] text-muted-foreground">
                          Starts {formatDistanceToNowStrict(event.startDate, { addSuffix: true })}
                        </div>
                        <div className="flex flex-wrap items-center gap-3">
                          <Button
                            variant="outline"
                            className="rounded-full"
                            onClick={() => handleBookmark(event)}
                          >
                            <BookmarkPlus className="mr-2 h-4 w-4" />
                            {bookmarkedEvents.has(event.id) ? "Interested" : "Mark interested"}
                          </Button>
                          <Button variant="ghost" className="rounded-full" onClick={() => handleAddToCalendar(event)}>
                            <CalendarDays className="mr-2 h-4 w-4" /> Add to calendar
                          </Button>
                          <Button className="rounded-full" onClick={() => setSelectedEvent(event)}>
                            Explore experience <ArrowRight className="ml-2 h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </GlassCard>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>

        {/* Pagination */}
        {!isLoading && filteredEvents.length > 0 && (
          <div className="mt-10 flex justify-center gap-4">
            <Button
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((prev) => prev - 1)}
            >
              Previous
            </Button>
            <span className="self-center text-muted-foreground">
              Page {currentPage} of {totalPages}
            </span>
            <Button
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage((prev) => prev + 1)}
            >
              Next
            </Button>
          </div>
        )}
      </div>

      <Dialog open={!!selectedEvent} onOpenChange={(open) => !open && setSelectedEvent(null)}>
        <DialogContent className="max-w-4xl overflow-hidden border-white/20 bg-background/95 p-0">
          {selectedEvent ? (
            <div className="grid max-h-[80vh] grid-cols-1 md:grid-cols-[2fr,1fr]">
              <ScrollArea className="max-h-[80vh]">
                <div className="space-y-8 p-8">
                  <DialogHeader className="space-y-4">
                    <DialogTitle className="text-3xl font-semibold text-foreground">
                      {selectedEvent.title}
                    </DialogTitle>
                    <DialogDescription className="text-base text-muted-foreground">
                      {selectedEvent.description}
                    </DialogDescription>
                  </DialogHeader>

                  <img
                    src={selectedEvent.bannerImage}
                    alt={selectedEvent.title}
                    className="h-64 w-full rounded-2xl object-cover"
                  />

                  <div className="grid gap-4 md:grid-cols-2">
                    <GlassCard className="p-5">
                      <h4 className="text-sm font-semibold uppercase tracking-[0.3em] text-primary">
                        Schedule
                      </h4>
                      <p className="mt-3 text-sm text-muted-foreground">
                        {format(selectedEvent.startDate, "EEEE, MMMM d yyyy • h:mm a")} to {" "}
                        {format(selectedEvent.endDate, "h:mm a zzz")}
                      </p>
                      <p className="mt-3 text-xs uppercase tracking-[0.3em] text-muted-foreground">
                        Duration: {eventDurationHours(selectedEvent)} hours
                      </p>
                    </GlassCard>
                    <GlassCard className="p-5">
                      <h4 className="text-sm font-semibold uppercase tracking-[0.3em] text-secondary">
                        Venue & access
                      </h4>
                      <p className="mt-3 text-sm text-muted-foreground">
                        {selectedEvent.venue}
                        <br />
                        {selectedEvent.location.address}
                        <br />
                        {selectedEvent.location.city}, {selectedEvent.location.country}
                      </p>
                      <p className="mt-3 text-xs uppercase tracking-[0.3em] text-muted-foreground">
                        Capacity {selectedEvent.capacity.toLocaleString()} · {selectedEvent.status}
                      </p>
                    </GlassCard>
                  </div>

                  <div>
                    <h4 className="text-sm font-semibold uppercase tracking-[0.3em] text-primary">
                      Ticketing
                    </h4>
                    <div className="mt-4 grid gap-3 md:grid-cols-2">
                      {selectedEvent.ticketTypes.map((ticket) => (
                        <GlassCard key={ticket.id} className="p-5">
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="text-base font-semibold text-foreground">{ticket.name}</p>
                              <p className="text-sm text-muted-foreground">
                                {ticket.capacity - ticket.sold} of {ticket.capacity} remaining
                              </p>
                            </div>
                            <Badge className="bg-primary text-primary-foreground">
                              {ticket.currency} {ticket.price.toLocaleString()}
                            </Badge>
                          </div>
                          {ticket.benefits && ticket.benefits.length > 0 && (
                            <ul className="mt-4 list-disc space-y-1 pl-5 text-xs text-muted-foreground">
                              {ticket.benefits.map((benefit) => (
                                <li key={benefit}>{benefit}</li>
                              ))}
                            </ul>
                          )}
                        </GlassCard>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h4 className="text-sm font-semibold uppercase tracking-[0.3em] text-primary">
                      Engagement pulse
                    </h4>
                    <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      <GlassCard className="p-4">
                        <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">
                          Registrations
                        </p>
                        <p className="mt-2 text-2xl font-semibold text-foreground">
                          {selectedEvent.analytics.registrations.toLocaleString()}
                        </p>
                      </GlassCard>
                      <GlassCard className="p-4">
                        <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">
                          Waitlist
                        </p>
                        <p className="mt-2 text-2xl font-semibold text-foreground">
                          {selectedEvent.analytics.waitlist.toLocaleString()}
                        </p>
                      </GlassCard>
                      <GlassCard className="p-4">
                        <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">
                          Favorites
                        </p>
                        <p className="mt-2 text-2xl font-semibold text-foreground">
                          {selectedEvent.analytics.favorites.toLocaleString()}
                        </p>
                      </GlassCard>
                      <GlassCard className="p-4">
                        <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">
                          Rating
                        </p>
                        <p className="mt-2 text-2xl font-semibold text-foreground">
                          {selectedEvent.analytics.rating.toFixed(1)}
                        </p>
                      </GlassCard>
                    </div>
                  </div>
                </div>
              </ScrollArea>

              <div className="border-l border-white/10 bg-background/70 p-8">
                <div className="space-y-6">
                  <h3 className="text-sm font-semibold uppercase tracking-[0.3em] text-primary">
                    Organizer
                  </h3>
                  <div className="flex items-center gap-3">
                    {selectedEvent.organizer.avatarUrl ? (
                      <img
                        src={selectedEvent.organizer.avatarUrl}
                        alt={selectedEvent.organizer.name}
                        className="h-12 w-12 rounded-full object-cover"
                      />
                    ) : (
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/15 text-primary">
                        {selectedEvent.organizer.name[0]}
                      </div>
                    )}
                    <div>
                      <p className="text-base font-semibold text-foreground">
                        {selectedEvent.organizer.name}
                      </p>
                      <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">
                        Organizer ID {selectedEvent.organizer.id}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <Button className="w-full rounded-full" onClick={() => handleBuyTicket(selectedEvent)}>
                      Buy Ticket
                    </Button>
                    <Button variant="outline" className="w-full rounded-full" onClick={() => handleBookmark(selectedEvent)}>
                      {bookmarkedEvents.has(selectedEvent.id) ? "Remove from interested" : "Add to interested"}
                    </Button>
                    <Button variant="ghost" className="w-full rounded-full" onClick={() => handleAddToCalendar(selectedEvent)}>
                      Export .ics invite
                    </Button>
                  </div>

                  <div className="rounded-2xl border border-white/10 bg-background/60 p-5 text-sm text-muted-foreground">
                    <p>
                      Need vendor recommendations or a custom registration workflow? Switch to the organizer dashboard to activate intelligent templates.
                    </p>
                    <Button variant="link" className="mt-3 px-0" onClick={() => toast("Navigate to Dashboard → Events to duplicate this experience template.")}>
                      Open organizer playbooks
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex min-h-[320px] items-center justify-center p-10">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

function isEventUpcoming(event: EventRecord): boolean {
  return event.startDate > new Date();
}

function eventDurationHours(event: EventRecord): number {
  return (event.endDate.getTime() - event.startDate.getTime()) / (1000 * 60 * 60);
}

export default EventsPage;