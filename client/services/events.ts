import { collection, getDocs, onSnapshot, orderBy, query, Timestamp } from "firebase/firestore";
import { differenceInHours, isAfter } from "date-fns";

import { firebaseEnabled, firestore, usingMockData } from "@/lib/firebase";
import { mockEvents } from "@/data/mock-events";
import type { EventRecord, EventsResult } from "@/types/events";

type DocEvent = Record<string, unknown>;

const parseDate = (value: unknown): Date => {
  if (value instanceof Date) {
    return value;
  }
  if (value instanceof Timestamp) {
    return value.toDate();
  }
  if (typeof value === "number") {
    return new Date(value);
  }
  if (typeof value === "string") {
    const date = new Date(value);
    if (!Number.isNaN(date.getTime())) {
      return date;
    }
  }
  return new Date();
};

const transformDoc = (id: string, data: DocEvent): EventRecord => {
  const startDate = parseDate(data.startDate ?? data.date ?? data.start);
  const endDate = parseDate(
    data.endDate ?? data.finish ?? data.end ?? new Date(startDate.getTime() + 3 * 60 * 60 * 1000),
  );

  const pricing = data.pricing as Record<string, unknown> | undefined;
  const ticketTypes = (data.ticketTypes as DocEvent[] | undefined)?.map((ticket, index) => ({
    id: (ticket.id as string) ?? `${id}-ticket-${index}`,
    name: (ticket.name as string) ?? "General Admission",
    description: ticket.description as string | undefined,
    price: Number(ticket.price ?? 0),
    currency: (ticket.currency as string) ?? (pricing?.currency as string) ?? "USD",
    capacity: Number(ticket.capacity ?? 0),
    sold: Number(ticket.sold ?? ticket.registered ?? 0),
    benefits: (ticket.benefits as string[]) ?? [],
  })) ?? [];

  return {
    id,
    title: (data.title as string) ?? "Untitled Experience",
    description:
      (data.description as string) ??
      "This event is synchronizing from Festovate — details will populate as organizers finalize the agenda.",
    category: (data.category as EventRecord["category"]) ?? "Corporate",
    tags: (data.tags as string[]) ?? [],
    startDate,
    endDate,
    venue: (data.venue as string) ?? (data.locationName as string) ?? "To be announced",
    location: {
      address: (data.location?.address as string) ?? (data.address as string) ?? "",
      city: (data.location?.city as string) ?? (data.city as string) ?? "",
      country: (data.location?.country as string) ?? (data.country as string) ?? "",
      coordinates: data.location?.coordinates as { lat: number; lng: number } | undefined,
    },
    capacity: Number(data.capacity ?? ticketTypes.reduce((sum, ticket) => sum + ticket.capacity, 0)),
    bannerImage:
      (data.bannerImage as string) ??
      "https://images.unsplash.com/photo-1521737604893-d14cc237f11d?auto=format&fit=crop&w=1600&q=80",
    organizer: {
      id: (data.organizerId as string) ?? (data.organizer?.id as string) ?? "unknown",
      name: (data.organizerName as string) ?? (data.organizer?.name as string) ?? "Festovate Organizer",
      avatarUrl: (data.organizerAvatar as string) ?? undefined,
    },
    pricing: {
      model: (pricing?.model as EventRecord["pricing"]["model"]) ??
        (ticketTypes.some((ticket) => ticket.price > 0) ? "paid" : "free"),
      currency: (pricing?.currency as string) ?? ticketTypes[0]?.currency ?? "USD",
      min: pricing?.min as number | undefined,
      max: pricing?.max as number | undefined,
    },
    status: (data.status as EventRecord["status"]) ?? "published",
    ticketTypes,
    analytics: {
      registrations: Number(data.registrations ?? data.analytics?.registrations ?? 0),
      waitlist: Number(data.waitlist ?? data.analytics?.waitlist ?? 0),
      favorites: Number(data.favorites ?? data.analytics?.favorites ?? 0),
      rating: Number(data.rating ?? data.analytics?.rating ?? 4.5),
      reviews: Number(data.reviewCount ?? data.analytics?.reviews ?? 0),
      revenue: Number(data.analytics?.revenue ?? 0),
      views: Number(data.analytics?.views ?? 0),
    },
    hashtag: (data.hashtag as string) ?? undefined,
    views: Number(data.views ?? data.analytics?.views ?? 0),
    createdAt: data.createdAt ? parseDate(data.createdAt) : undefined,
  };
};

export const loadEvents = async (): Promise<EventsResult> => {
  if (!firebaseEnabled || !firestore) {
    return { events: mockEvents, source: "mock" };
  }

  try {
    const eventsRef = collection(firestore, "events");
    const eventsQuery = query(eventsRef, orderBy("date", "asc"));
    const snapshot = await getDocs(eventsQuery);

    if (snapshot.empty) {
      return {
        events: mockEvents,
        source: "mock",
        warning: "No events found in Firestore. Showing curated sample experiences instead.",
      };
    }

    const events = snapshot.docs.map((doc) => transformDoc(doc.id, doc.data() as DocEvent));

    return {
      events: events.sort((a, b) => a.startDate.getTime() - b.startDate.getTime()),
      source: "firebase",
    };
  } catch (error) {
    console.error("Failed to fetch events from Firestore", error);
    return {
      events: mockEvents,
      source: "mock",
      warning: "We could not connect to Firestore. Displaying curated mock events.",
    };
  }
};

export const subscribeToEvents = (
  onUpdate: (events: EventsResult) => void,
  onError?: (error: unknown) => void,
): (() => void) => {
  if (!firebaseEnabled || !firestore) {
    onUpdate({ events: mockEvents, source: "mock" });
    return () => undefined;
  }

  try {
    const eventsRef = collection(firestore, "events");
    const eventsQuery = query(eventsRef, orderBy("date", "asc"));

    return onSnapshot(
      eventsQuery,
      (snapshot) => {
        if (snapshot.empty) {
          onUpdate({
            events: mockEvents,
            source: "mock",
            warning: "No events currently published. Showing curated mock data.",
          });
          return;
        }

        const events = snapshot.docs.map((doc) => transformDoc(doc.id, doc.data() as DocEvent));
        onUpdate({ events, source: "firebase" });
      },
      (error) => {
        console.error("Realtime events subscription failed", error);
        onError?.(error);
        onUpdate({
          events: mockEvents,
          source: "mock",
          warning: "Realtime updates unavailable. Showing latest cached mock events.",
        });
      },
    );
  } catch (error) {
    console.error("Unable to subscribe to Firestore events", error);
    onError?.(error);
    onUpdate({ events: mockEvents, source: "mock" });
    return () => undefined;
  }
};

export const isEventUpcoming = (event: EventRecord) => isAfter(event.endDate, new Date());

export const eventDurationHours = (event: EventRecord) => {
  return Math.max(1, differenceInHours(event.endDate, event.startDate));
};
