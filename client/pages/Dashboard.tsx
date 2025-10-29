import { useEffect, useState } from "react";
import {
  Calendar, Users, Ticket, LogOut, Plus, Briefcase, Star, MapPin, CheckCircle2, Award,
  Edit, Trash2, X, Building2, MapPinned, Clock, DollarSign, User, Mail, Phone, Search,
  Eye, XCircle, Image, ChevronRight, TrendingUp, MessageSquare, Share2
} from "lucide-react";
import { format } from "date-fns";
import { Timestamp, collection, getDocs, query, where, doc, getDoc, addDoc, updateDoc, deleteDoc, onSnapshot } from "firebase/firestore";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { useNavigate } from "react-router-dom";
import GlassCard from "@/components/ui/glass-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/use-toast";
import { auth, firestore } from "@/lib/firebase";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import React from "react";

class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean }> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return <div className="text-red-500">Something went wrong. Please try again.</div>;
    }
    return this.props.children;
  }
}

// Interfaces
interface User {
  id: string;
  fullName: string;
  email: string;
  role: "admin" | "client" | "attendee";
  status: string;
  interestedEventIds?: string[];
  whatsappNumber?: string;
}

interface Event {
  id: string;
  title: string;
  startDate: Date | Timestamp;
  endDate?: Date | Timestamp;
  location: { city: string; hallId?: string; hallName?: string };
  capacity: number;
  bannerImage: string;
  clientId: string;
  clientName: string;
  clientWhatsapp: string;
  status: "pending" | "published" | "rejected" | "draft";
  type: "free" | "ticketed";
  price?: number;
  includedPerks?: string;
  description?: string;
  category?: string;
  analytics: {
    registrations: number;
    revenue: number;
  };
  vendors?: { id: string; name: string }[];
  equipment?: { id: string; name: string; quantity: number }[];
  createdAt: Date | Timestamp;
  updatedAt?: Date | Timestamp;
}

interface Ticket {
  id: string;
  eventName: string;
  attendeeId: string;
  eventId: string;
  ticketType: string;
  date: Date | Timestamp;
  status: string;
  price: number;
}

interface Vendor {
  id: string;
  name: string;
  category: string;
  rating: number;
  reviews: number;
  location: string;
  priceRange: string;
  verified: boolean;
  avatar: string;
  specialties: string[];
  description: string;
  eventsCompleted: number;
  responseTime: string;
  availability: "Available" | "Limited" | "Booked";
}

interface Hall {
  id: string;
  name: string;
  address: string;
  city: string;
  capacity: number;
  pricePerHour: number;
  amenities: string[];
  images: string[];
  description: string;
  contactPerson: string;
  contactEmail: string;
  contactPhone: string;
  availability: "Available" | "Limited" | "Booked";
  rating: number;
  reviews: number;
}

interface Equipment {
  id: string;
  name: string;
  category: string;
  pricePerDay: number;
  quantity: number;
  available: number;
  description: string;
  image: string;
}

interface BookingRequest {
  id: string;
  type: "vendor" | "hall" | "equipment";
  itemId: string;
  name: string;
  contact: string;
  createdAt: Date | Timestamp;
}

const vendorCategories = [
  { value: "catering", label: "Catering" },
  { value: "photography", label: "Photography" },
  { value: "videography", label: "Videography" },
  { value: "music", label: "Music & Entertainment" },
  { value: "decoration", label: "Decoration & Design" },
  { value: "other", label: "Other Services" },
];

const DashboardPage = () => {
  const navigate = useNavigate();
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [events, setEvents] = useState<Event[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [halls, setHalls] = useState<Hall[]>([]);
  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setIsLoading(true);
    const unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
      if (user) {
        try {
          const userSnap = await getDoc(doc(firestore, "users", user.uid));
          if (userSnap.exists()) {
            const userData = { id: userSnap.id, ...userSnap.data() } as User;
            setCurrentUser(userData);
            setUserRole(userData.role);

            let eventsQ;
            if (userData.role === "client") {
              eventsQ = query(collection(firestore, "events"), where("clientId", "==", user.uid));
            } else if (userData.role === "attendee") {
              eventsQ = query(collection(firestore, "events"), where("status", "==", "published"));
            } else {
              eventsQ = collection(firestore, "events");
            }
            const unsubscribeEvents = onSnapshot(eventsQ, (snap) => {
              setEvents(
                snap.docs.map((d) => {
                  const data = d.data();
                  return {
                    id: d.id,
                    ...data,
                    startDate: data.startDate instanceof Timestamp ? data.startDate.toDate() : new Date(),
                    endDate: data.endDate instanceof Timestamp ? data.endDate.toDate() : undefined,
                    createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toDate() : new Date(),
                    updatedAt: data.updatedAt instanceof Timestamp ? data.updatedAt.toDate() : undefined,
                    vendors: data.vendors || [],
                    equipment: data.equipment || [],
                  } as Event;
                })
              );
            });
          } else {
            toast.error("User not found");
            navigate("/auth");
          }
        } catch (error) {
          toast.error(`Failed to load user data: ${(error as Error).message}`);
        }
      } else {
        navigate("/auth");
      }
      setIsLoading(false);
    });

    const unsubscribeVendors = onSnapshot(collection(firestore, "vendors"), (snapshot) => {
      const vendorList = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          name: data.name || "",
          category: data.category || "",
          rating: data.rating || 0,
          reviews: data.reviews || 0,
          location: data.location || "",
          priceRange: data.priceRange || "PKR",
          verified: data.verified || false,
          avatar: data.avatar || "",
          specialties: data.specialties || [],
          description: data.description || "",
          eventsCompleted: data.eventsCompleted || 0,
          responseTime: data.responseTime || "< 2 hours",
          availability: data.availability || "Available",
        } as Vendor;
      });
      setVendors(vendorList);
    });

    const unsubscribeHalls = onSnapshot(collection(firestore, "halls"), (snapshot) => {
      const hallList = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          name: data.name || "",
          address: data.address || "",
          city: data.city || "",
          capacity: data.capacity || 0,
          pricePerHour: data.pricePerHour || 0,
          amenities: data.amenities || [],
          images: data.images || [],
          description: data.description || "",
          contactPerson: data.contactPerson || "",
          contactEmail: data.contactEmail || "",
          contactPhone: data.contactPhone || "",
          availability: data.availability || "Available",
          rating: data.rating || 0,
          reviews: data.reviews || 0,
        } as Hall;
      });
      setHalls(hallList);
    });

    const unsubscribeEquipment = onSnapshot(collection(firestore, "equipment"), (snapshot) => {
      const equipmentList = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          name: data.name || "",
          category: data.category || "",
          pricePerDay: data.pricePerDay || 0,
          quantity: data.quantity || 0,
          available: data.available || 0,
          description: data.description || "",
          image: data.image || "",
        } as Equipment;
      });
      setEquipment(equipmentList);
    });

    return () => {
      unsubscribeAuth();
      unsubscribeVendors();
      unsubscribeHalls();
      unsubscribeEquipment();
    };
  }, [navigate]);

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      navigate("/auth");
      toast.success("Signed Out Successfully");
    } catch (err) {
      toast.error(`${(err as Error).message}`);
    }
  };

  const renderDashboard = () => {
    if (!userRole || !currentUser) return null;
    switch (userRole) {
      case "admin":
        return (
          <ErrorBoundary>
            <AdminDashboard
              events={events}
              setEvents={setEvents}
              vendors={vendors}
              setVendors={setVendors}
              halls={halls}
              setHalls={setHalls}
              equipment={equipment}
              setEquipment={setEquipment}
            />
          </ErrorBoundary>
        );
      case "client":
        return (
          <ErrorBoundary>
            <ClientDashboard
              events={events}
              currentUser={currentUser}
              setEvents={setEvents}
              halls={halls}
              vendors={vendors}
              equipment={equipment}
            />
          </ErrorBoundary>
        );
      case "attendee":
        return (
          <ErrorBoundary>
            <AttendeeDashboard events={events} currentUser={currentUser} />
          </ErrorBoundary>
        );
      default:
        return null;
    }
  };

  if (isLoading || !userRole) {
    return (
      <div className="container py-16">
        <Skeleton className="h-48 w-full rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden pb-24 pt-16 font-inter min-h-screen bg-background text-foreground">
      <div className="container max-w-7xl mx-auto px-4">
        <GlassCard className="relative overflow-hidden p-6 md:p-10">
          <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="space-y-4">
              <Badge variant="outline" className="border-primary/40 text-primary bg-transparent">
                {userRole.charAt(0).toUpperCase() + userRole.slice(1)} Dashboard
              </Badge>
              <h1 className="text-3xl md:text-4xl font-semibold text-foreground">Welcome, {currentUser?.fullName}</h1>
            </div>
            <Button variant="destructive" className="rounded-full" onClick={handleSignOut}>
              <LogOut className="mr-2 h-4 w-4" /> Sign Out
            </Button>
          </div>
        </GlassCard>

        <div className="mt-10">{renderDashboard()}</div>
      </div>
    </div>
  );
};

const AdminDashboard = ({
  events,
  setEvents,
  vendors,
  setVendors,
  halls,
  setHalls,
  equipment,
  setEquipment
}: {
  events: Event[];
  setEvents: React.Dispatch<React.SetStateAction<Event[]>>;
  vendors: Vendor[];
  setVendors: React.Dispatch<React.SetStateAction<Vendor[]>>;
  halls: Hall[];
  setHalls: React.Dispatch<React.SetStateAction<Hall[]>>;
  equipment: Equipment[];
  setEquipment: React.Dispatch<React.SetStateAction<Equipment[]>>;
}) => {
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [bookingRequests, setBookingRequests] = useState<BookingRequest[]>([]);

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const usersSnap = await getDocs(collection(firestore, "users"));
        setUsers(usersSnap.docs.map((d) => ({ id: d.id, ...d.data() } as User)));
      } catch (error) {
        toast.error(`${(error as Error).message}`);
      } finally {
        setIsLoading(false);
      }
    };

    fetchUsers();

    const unsubscribeBookingRequests = onSnapshot(
      collection(firestore, "bookingRequests"),
      (snapshot) => {
        const requestsList = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
          createdAt:
            doc.data().createdAt instanceof Timestamp
              ? doc.data().createdAt.toDate()
              : new Date(),
        })) as BookingRequest[];
        setBookingRequests(requestsList);
      },
      (error) => {
        console.error("Booking requests listener error:", error);
        toast.error("Failed to load booking requests");
      }
    );

    // Cleanup on unmount
    return () => {
      unsubscribeBookingRequests();
    };
  }, []); 
  const pendingEvents = events.filter(e => e.status === "pending");
  const totalRevenue = events.reduce((sum, e) => sum + (e.analytics?.revenue || 0), 0);
  const totalRegistrations = events.reduce((sum, e) => sum + (e.analytics?.registrations || 0), 0);

  if (isLoading) {
    return <Skeleton className="h-48 w-full rounded-2xl" />;
  }

  return (
    <div className="space-y-8">
      {/* Stats Overview */}
      <div className="grid gap-6 md:grid-cols-4">
        <GlassCard className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Total Events</p>
              <h3 className="text-2xl font-bold text-foreground">{events.length}</h3>
            </div>
            <Calendar className="h-8 w-8 text-primary" />
          </div>
        </GlassCard>
        <GlassCard className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Pending Approvals</p>
              <h3 className="text-2xl font-bold text-foreground">{pendingEvents.length}</h3>
            </div>
            <Clock className="h-8 w-8 text-yellow-500" />
          </div>
        </GlassCard>
        <GlassCard className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Total Revenue</p>
              <h3 className="text-2xl font-bold text-foreground">PKR {totalRevenue.toFixed(2)}</h3>
            </div>
            <TrendingUp className="h-8 w-8 text-green-500" />
          </div>
        </GlassCard>
        <GlassCard className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Total Users</p>
              <h3 className="text-2xl font-bold text-foreground">{users.length}</h3>
            </div>
            <Users className="h-8 w-8 text-blue-500" />
          </div>
        </GlassCard>
      </div>

      <Tabs defaultValue="events" className="w-full">
        <TabsList className="grid w-full grid-cols-6">
          <TabsTrigger value="events">Events</TabsTrigger>
          <TabsTrigger value="vendors">Vendors</TabsTrigger>
          <TabsTrigger value="halls">Halls</TabsTrigger>
          <TabsTrigger value="equipment">Equipment</TabsTrigger>
          <TabsTrigger value="users">Users</TabsTrigger>
          <TabsTrigger value="bookingRequests">Booking Requests</TabsTrigger>
        </TabsList>

        <TabsContent value="events" className="space-y-4">
          <AdminEventManagement
            events={events}
            setEvents={setEvents}
            selectedEvent={selectedEvent}
            setSelectedEvent={setSelectedEvent}
          />
        </TabsContent>

        <TabsContent value="vendors">
          <AdminVendorManagement vendors={vendors} setVendors={setVendors} />
        </TabsContent>

        <TabsContent value="halls">
          <AdminHallManagement halls={halls} setHalls={setHalls} />
        </TabsContent>

        <TabsContent value="equipment">
          <AdminEquipmentManagement equipment={equipment} setEquipment={setEquipment} />
        </TabsContent>

        <TabsContent value="users">
          <GlassCard className="p-6">
            <h3 className="mb-6 text-xl font-semibold text-foreground">All Users ({users.length})</h3>
            <div className="space-y-3">
              {users.map((user) => (
                <div
                  key={user.id}
                  className="flex items-center justify-between rounded-xl border border-border/50 bg-background/60 p-4"
                >
                  <div className="flex items-center gap-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/15 font-semibold text-primary">
                      {user.fullName ? user.fullName[0] : "?"}
                    </div>
                    <div>
                      <p className="font-semibold text-foreground">{user.fullName}</p>
                      <p className="text-sm text-muted-foreground">{user.email}</p>
                    </div>
                  </div>
                  <Badge variant="outline" className="text-primary border-primary">{user.role}</Badge>
                </div>
              ))}
            </div>
          </GlassCard>
        </TabsContent>
        <TabsContent value="bookingRequests">
          <AdminBookingRequestsManagement
            bookingRequests={bookingRequests}
            setBookingRequests={setBookingRequests}
            vendors={vendors}
            halls={halls}
            equipment={equipment}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
};

const AdminEventManagement = ({
  events,
  setEvents,
  selectedEvent,
  setSelectedEvent
}: {
  events: Event[];
  setEvents: React.Dispatch<React.SetStateAction<Event[]>>;
  selectedEvent: Event | null;
  setSelectedEvent: React.Dispatch<React.SetStateAction<Event | null>>;
}) => {
  const [filter, setFilter] = useState<string>("all");

  const updateEventStatus = async (eventId: string, newStatus: "published" | "rejected") => {
    try {
      await updateDoc(doc(firestore, "events", eventId), { status: newStatus });
      setEvents(events.map((event) => (event.id === eventId ? { ...event, status: newStatus } : event)));
      toast.success(`Event ${newStatus === "published" ? "approved" : "rejected"} successfully`);
      setSelectedEvent(null);
    } catch (err) {
      toast.error(`${(err as Error).message}`);
    }
  };

  const handleDeleteEvent = async (eventId: string) => {
    if (!window.confirm("Are you sure you want to delete this event?")) return;
    try {
      await deleteDoc(doc(firestore, "events", eventId));
      setEvents(events.filter(e => e.id !== eventId));
      toast.success("Event deleted successfully");
      setSelectedEvent(null);
    } catch (err) {
      toast.error(`${(err as Error).message}`);
    }
  };

  const filteredEvents = filter === "all" ? events : events.filter(e => e.status === filter);

  return (
    <GlassCard className="p-6">
      <div className="mb-6 flex items-center justify-between">
        <h3 className="text-xl font-semibold text-foreground">Event Management ({filteredEvents.length})</h3>
        <Select value={filter} onValueChange={setFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Events</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="published">Published</SelectItem>
            <SelectItem value="rejected">Rejected</SelectItem>
            <SelectItem value="draft">Draft</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-3">
        {filteredEvents.map((event) => (
          <div
            key={event.id}
            className="flex items-center justify-between rounded-xl border border-border/50 bg-background/60 p-4 hover:border-primary/50 transition-colors"
          >
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <p className="font-semibold text-foreground">{event.title}</p>
                {event.status === "pending" && (
                  <Badge variant="outline" className="bg-yellow-500/10 text-yellow-500 border-yellow-500">
                    Pending Review
                  </Badge>
                )}
              </div>
              <p className="text-sm text-muted-foreground mt-1">
                {event.startDate instanceof Date && !isNaN(event.startDate.getTime())
                  ? format(event.startDate, "MMM d, yyyy")
                  : "Invalid date"} • {event.location.city} • {event.capacity} capacity
              </p>
              <p className="text-xs text-muted-foreground">
                Created: {event.createdAt instanceof Date ? format(event.createdAt, "MMM d, yyyy HH:mm") : "N/A"}
              </p>
              {event.updatedAt && (
                <p className="text-xs text-muted-foreground">
                  Edited: {event.updatedAt instanceof Date ? format(event.updatedAt, "MMM d, yyyy HH:mm") : "N/A"}
                </p>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Badge className={
                event.status === "published" ? "bg-green-500" :
                  event.status === "pending" ? "bg-yellow-500" :
                    event.status === "rejected" ? "bg-red-500" : "bg-gray-500"
              }>
                {event.status}
              </Badge>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setSelectedEvent(event)}
              >
                <Eye className="h-4 w-4 mr-1" /> Review
              </Button>
            </div>
          </div>
        ))}
      </div>

      <Dialog open={!!selectedEvent} onOpenChange={(open) => !open && setSelectedEvent(null)}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          {selectedEvent && (
            <div className="space-y-6">
              <DialogHeader>
                <DialogTitle className="text-2xl">{selectedEvent.title}</DialogTitle>
                <DialogDescription>Review and manage this event</DialogDescription>
              </DialogHeader>

              <div className="space-y-4">
                <img
                  src={selectedEvent.bannerImage || "https://placehold.co/600x300"}
                  alt={selectedEvent.title}
                  className="w-full h-auto object-contain rounded-xl"
                />

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-muted-foreground">Date</Label>
                    <p className="font-semibold">
                      {selectedEvent.startDate instanceof Date
                        ? format(selectedEvent.startDate, "PPP")
                        : "N/A"}
                    </p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Location</Label>
                    <p className="font-semibold">{selectedEvent.location.city}{selectedEvent.location.hallName ? `, ${selectedEvent.location.hallName}` : ''}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Capacity</Label>
                    <p className="font-semibold">{selectedEvent.capacity} people</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Type</Label>
                    <p className="font-semibold capitalize">{selectedEvent.type}</p>
                  </div>
                  {selectedEvent.type === "ticketed" && (
                    <div>
                      <Label className="text-muted-foreground">Price</Label>
                      <p className="font-semibold">PKR {selectedEvent.price?.toFixed(2)}</p>
                    </div>
                  )}
                  <div>
                    <Label className="text-muted-foreground">Status</Label>
                    <Badge className="mt-1">{selectedEvent.status}</Badge>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Client Name</Label>
                    <p className="font-semibold">{selectedEvent.clientName}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Client WhatsApp</Label> <br />
                    <a
                      href={`https://wa.me/92${selectedEvent.clientWhatsapp.replace(/[^\d]/g, "")}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-primary hover:underline"
                    >
                      {selectedEvent.clientWhatsapp}
                    </a>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Created At</Label>
                    <p className="font-semibold">
                      {selectedEvent.createdAt instanceof Date ? format(selectedEvent.createdAt, "PPP p") : "N/A"}
                    </p>
                  </div>
                  {selectedEvent.updatedAt && (
                    <div>
                      <Label className="text-muted-foreground">Edited At</Label>
                      <p className="font-semibold">
                        {selectedEvent.updatedAt instanceof Date ? format(selectedEvent.updatedAt, "PPP p") : "N/A"}
                      </p>
                    </div>
                  )}
                </div>

                {selectedEvent.description && (
                  <div>
                    <Label className="text-muted-foreground">Description</Label>
                    <p className="mt-2 text-sm">{selectedEvent.description}</p>
                  </div>
                )}

                {selectedEvent.vendors && selectedEvent.vendors.length > 0 && (
                  <div>
                    <Label className="text-muted-foreground">Vendors</Label>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {selectedEvent.vendors.map(vendor => (
                        <Badge key={vendor.id} variant="outline">{vendor.name}</Badge>
                      ))}
                    </div>
                  </div>
                )}

                {selectedEvent.equipment && selectedEvent.equipment.length > 0 && (
                  <div>
                    <Label className="text-muted-foreground">Equipment</Label>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {selectedEvent.equipment.map(item => (
                        <Badge key={item.id} variant="outline">{item.name} (x{item.quantity})</Badge>
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4 pt-4 border-t">
                  <div className="text-center">
                    <p className="text-2xl font-bold text-primary">{selectedEvent.analytics?.registrations || 0}</p>
                    <p className="text-sm text-muted-foreground">Registrations</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-bold text-green-500">PKR {(selectedEvent.analytics?.revenue || 0).toFixed(2)}</p>
                    <p className="text-sm text-muted-foreground">Revenue</p>
                  </div>
                </div>

                {selectedEvent.status === "pending" && (
                  <div className="flex gap-3 pt-4">
                    <Button
                      className="flex-1 bg-green-500 hover:bg-green-600"
                      onClick={() => updateEventStatus(selectedEvent.id, "published")}
                    >
                      <CheckCircle2 className="mr-2 h-4 w-4" /> Approve Event
                    </Button>
                    <Button
                      variant="destructive"
                      className="flex-1"
                      onClick={() => updateEventStatus(selectedEvent.id, "rejected")}
                    >
                      <XCircle className="mr-2 h-4 w-4" /> Reject Event
                    </Button>
                  </div>
                )}
                <Button
                  variant="destructive"
                  className="flex-1"
                  onClick={() => handleDeleteEvent(selectedEvent.id)}
                >
                  <XCircle className="mr-2 h-4 w-4" />Delete Event
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </GlassCard>
  );
};

const AdminVendorManagement = ({ vendors, setVendors }: { vendors: Vendor[]; setVendors: React.Dispatch<React.SetStateAction<Vendor[]>> }) => {
  const initialFormState: Vendor = {
    id: "",
    name: "",
    category: vendorCategories[0].value,
    rating: 0,
    reviews: 0,
    location: "",
    priceRange: "PKR",
    verified: false,
    avatar: "",
    specialties: [],
    description: "",
    eventsCompleted: 0,
    responseTime: "< 2 hours",
    availability: "Available",
  };
  const [showForm, setShowForm] = useState(false);
  const [currentVendor, setCurrentVendor] = useState<Vendor>(initialFormState);
  const [isEditing, setIsEditing] = useState(false);

  const handleChange = (name: string, value: any) => {
    if (name === 'specialties') {
      setCurrentVendor({ ...currentVendor, specialties: value.split(',').map((s: string) => s.trim()).filter((s: string) => s.length > 0) });
    } else if (['rating', 'reviews', 'eventsCompleted'].includes(name)) {
      setCurrentVendor({ ...currentVendor, [name]: parseFloat(value) || 0 });
    } else {
      setCurrentVendor({ ...currentVendor, [name]: value });
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();

    if (currentVendor.rating < 0 || currentVendor.rating > 5) {
      toast.error("Rating Must be Between 0 to 5");
      return;
    }

    if (!currentVendor.avatar) {
      toast.error("Avatar image is required");
      return;
    }

    const vendorData = {
      name: currentVendor.name,
      category: currentVendor.category,
      rating: currentVendor.rating,
      reviews: currentVendor.reviews,
      location: currentVendor.location,
      priceRange: currentVendor.priceRange,
      verified: currentVendor.verified,
      avatar: currentVendor.avatar,
      specialties: currentVendor.specialties,
      description: currentVendor.description,
      eventsCompleted: currentVendor.eventsCompleted,
      responseTime: currentVendor.responseTime,
      availability: currentVendor.availability,
    };

    try {
      if (isEditing && currentVendor.id) {
        await updateDoc(doc(firestore, "vendors", currentVendor.id), vendorData);
        toast.success(`Vendor "${currentVendor.name}" updated successfully`);
      } else {
        const docRef = await addDoc(collection(firestore, "vendors"), vendorData);
        setVendors([...vendors, { ...vendorData, id: docRef.id }]);
        toast.success(`Vendor "${currentVendor.name}" created successfully`);
      }
      resetForm();
    } catch (err) {
      toast.error(`${(err as Error).message}`);
    }
  };

  const handleEdit = (vendor: Vendor) => {
    setCurrentVendor(vendor);
    setIsEditing(true);
    setShowForm(true);
  };

  const handleDelete = async (vendorId: string, vendorName: string) => {
    if (!window.confirm(`Are you sure you want to delete vendor "${vendorName}"?`)) return;
    try {
      await deleteDoc(doc(firestore, "vendors", vendorId));
      setVendors(vendors.filter(v => v.id !== vendorId));
      toast.success(`Vendor "${vendorName}" deleted.`);
    } catch (err) {
      toast.error(`${(err as Error).message}`);
    }
  };

  const resetForm = () => {
    setCurrentVendor(initialFormState);
    setIsEditing(false);
    setShowForm(false);
  };

  return (
    <GlassCard className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-xl font-semibold text-foreground">Vendor Management ({vendors.length} Total)</h3>
        <Button className="rounded-full" onClick={() => {
          resetForm();
          setShowForm(true);
        }}>
          <Plus className="mr-2 h-4 w-4" /> Add Vendor
        </Button>
      </div>

      {showForm && (
        <GlassCard className="p-6 mb-6 border border-primary/30">
          <h4 className="mb-4 text-lg font-semibold text-foreground">{isEditing ? `Edit Vendor: ${currentVendor.name}` : "Create New Vendor"}</h4>
          <form onSubmit={handleSave} className="grid gap-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">Vendor Name</Label>
                <Input
                  id="name"
                  value={currentVendor.name}
                  onChange={(e) => handleChange('name', e.target.value)}
                  placeholder="Enter vendor name"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="category">Category</Label>
                <Select value={currentVendor.category} onValueChange={(value) => handleChange('category', value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {vendorCategories.map(cat => (
                      <SelectItem key={cat.value} value={cat.value}>
                        {cat.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="location">Location</Label>
              <Input
                id="location"
                value={currentVendor.location}
                onChange={(e) => handleChange('location', e.target.value)}
                placeholder="e.g., City, ST"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={currentVendor.description}
                onChange={(e) => handleChange('description', e.target.value)}
                placeholder="Brief description of the vendor"
                rows={3}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="avatar">Avatar Image URL</Label>
              <Input
                id="avatar"
                value={currentVendor.avatar}
                onChange={(e) => handleChange('avatar', e.target.value)}
                placeholder="e.g., https://placehold.co/400x400"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="specialties">Specialties (comma-separated)</Label>
              <Input
                id="specialties"
                value={currentVendor.specialties.join(', ')}
                onChange={(e) => handleChange('specialties', e.target.value)}
                placeholder="Weddings, Portraits, Events"
              />
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="rating">Rating (0-5)</Label>
                <Input
                  id="rating"
                  type="number"
                  value={currentVendor.rating}
                  onChange={(e) => handleChange('rating', parseFloat(e.target.value))}
                  min="0"
                  max="5"
                  step="0.1"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="reviews">Reviews</Label>
                <Input
                  id="reviews"
                  type="number"
                  value={currentVendor.reviews}
                  onChange={(e) => handleChange('reviews', parseInt(e.target.value))}
                  min="0"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="eventsCompleted">Events</Label>
                <Input
                  id="eventsCompleted"
                  type="number"
                  value={currentVendor.eventsCompleted}
                  onChange={(e) => handleChange('eventsCompleted', parseInt(e.target.value))}
                  min="0"
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>Price Range</Label>
                <Select value={currentVendor.priceRange} onValueChange={(value) => handleChange('priceRange', value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PKR">PKR</SelectItem>
                    <SelectItem value="PKR PKR">PKR PKR</SelectItem>
                    <SelectItem value="PKR PKR PKR">PKR PKR PKR</SelectItem>
                    <SelectItem value="PKR PKR PKR PKR">PKR PKR PKR PKR</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Response Time</Label>
                <Select value={currentVendor.responseTime} onValueChange={(value) => handleChange('responseTime', value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="< 1 hour">&lt; 1 hour</SelectItem>
                    <SelectItem value="< 2 hours">&lt; 2 hours</SelectItem>
                    <SelectItem value="< 4 hours">&lt; 4 hours</SelectItem>
                    <SelectItem value="< 1 day">&lt; 1 day</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Availability</Label>
                <Select value={currentVendor.availability} onValueChange={(value) => handleChange('availability', value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Available">Available</SelectItem>
                    <SelectItem value="Limited">Limited</SelectItem>
                    <SelectItem value="Booked">Booked</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox
                id="verified"
                checked={currentVendor.verified}
                onCheckedChange={(checked) => handleChange('verified', checked)}
              />
              <Label htmlFor="verified">Verified Partner</Label>
            </div>
            <div className="flex gap-2">
              <Button type="submit" className="flex-1 rounded-full">
                {isEditing ? "Update" : "Create"}
              </Button>
              <Button type="button" variant="outline" className="flex-1 rounded-full" onClick={resetForm}>
                Cancel
              </Button>
            </div>
          </form>
        </GlassCard>
      )}

      <div className="space-y-3">
        {vendors.length === 0 ? (
          <p className="py-8 text-center text-muted-foreground">No vendors yet.</p>
        ) : (
          vendors.map((vendor) => (
            <div
              key={vendor.id}
              className="flex items-center justify-between rounded-xl border border-border/50 bg-background/60 p-4"
            >
              <div className="flex items-center gap-4">
                <img
                  src={vendor.avatar}
                  alt={vendor.name}
                  className="h-10 w-10 object-cover rounded-full"
                />
                <div>
                  <p className="font-semibold text-foreground">{vendor.name}</p>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span>{vendor.category}</span>
                    {vendor.verified && <CheckCircle2 className="h-3 w-3 text-green-400" />}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="outline">
                  <Star className="h-3 w-3 mr-1 fill-yellow-400 text-yellow-400" />
                  {vendor.rating.toFixed(1)}
                </Badge>
                <Button size="sm" variant="outline" onClick={() => handleEdit(vendor)}>
                  Edit
                </Button>
                <Button size="sm" variant="destructive" onClick={() => handleDelete(vendor.id, vendor.name)}>
                  Delete
                </Button>
              </div>
            </div>
          ))
        )}
      </div>
    </GlassCard>
  );
};

const AdminHallManagement = ({ halls, setHalls }: { halls: Hall[]; setHalls: React.Dispatch<React.SetStateAction<Hall[]>> }) => {
  const initialFormState: Hall = {
    id: "",
    name: "",
    address: "",
    city: "",
    capacity: 0,
    pricePerHour: 0,
    amenities: [],
    images: [],
    description: "",
    contactPerson: "",
    contactEmail: "",
    contactPhone: "",
    availability: "Available",
    rating: 0,
    reviews: 0,
  };
  const [showForm, setShowForm] = useState(false);
  const [currentHall, setCurrentHall] = useState<Hall>(initialFormState);
  const [isEditing, setIsEditing] = useState(false);

  const handleChange = (name: string, value: any) => {
    if (name === 'amenities' || name === 'images') {
      setCurrentHall({ ...currentHall, [name]: value.split(',').map((s: string) => s.trim()).filter((s: string) => s.length > 0) });
    } else if (['capacity', 'pricePerHour', 'rating', 'reviews'].includes(name)) {
      setCurrentHall({ ...currentHall, [name]: parseFloat(value) || 0 });
    } else {
      setCurrentHall({ ...currentHall, [name]: value });
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();

    if (currentHall.images.length === 0) {
      toast.error("At least one image is required");
      return;
    }

    const hallData = {
      name: currentHall.name,
      address: currentHall.address,
      city: currentHall.city,
      capacity: currentHall.capacity,
      pricePerHour: currentHall.pricePerHour,
      amenities: currentHall.amenities,
      images: currentHall.images,
      description: currentHall.description,
      contactPerson: currentHall.contactPerson,
      contactEmail: currentHall.contactEmail,
      contactPhone: currentHall.contactPhone,
      availability: currentHall.availability,
      rating: currentHall.rating,
      reviews: currentHall.reviews,
    };

    try {
      if (isEditing && currentHall.id) {
        await updateDoc(doc(firestore, "halls", currentHall.id), hallData);
        toast.success(`Hall "${currentHall.name}" updated successfully`);
      } else {
        const docRef = await addDoc(collection(firestore, "halls"), hallData);
        setHalls([...halls, { ...hallData, id: docRef.id }]);
        toast.success(`Hall "${currentHall.name}" created successfully`);
      }
      resetForm();
    } catch (err) {
      toast.error(`${(err as Error).message}`);
    }
  };

  const handleEdit = (hall: Hall) => {
    setCurrentHall(hall);
    setIsEditing(true);
    setShowForm(true);
  };

  const handleDelete = async (hallId: string, hallName: string) => {
    if (!window.confirm(`Are you sure you want to delete hall "${hallName}"?`)) return;
    try {
      await deleteDoc(doc(firestore, "halls", hallId));
      setHalls(halls.filter(v => v.id !== hallId));
      toast.success(`Hall "${hallName}" deleted.`);
    } catch (err) {
      toast.error(`${(err as Error).message}`);
    }
  };

  const resetForm = () => {
    setCurrentHall(initialFormState);
    setIsEditing(false);
    setShowForm(false);
  };

  return (
    <GlassCard className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-xl font-semibold text-foreground">Hall Management ({halls.length} Total)</h3>
        <Button className="rounded-full" onClick={() => {
          resetForm();
          setShowForm(true);
        }}>
          <Plus className="mr-2 h-4 w-4" /> Add Hall
        </Button>
      </div>

      {showForm && (
        <GlassCard className="p-6 mb-6 border border-primary/30">
          <h4 className="mb-4 text-lg font-semibold text-foreground">{isEditing ? `Edit: ${currentHall.name}` : "Create New Hall"}</h4>
          <form onSubmit={handleSave} className="grid gap-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Hall Name</Label>
                <Input
                  value={currentHall.name}
                  onChange={(e) => handleChange('name', e.target.value)}
                  placeholder="Enter hall name"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>City</Label>
                <Input
                  value={currentHall.city}
                  onChange={(e) => handleChange('city', e.target.value)}
                  placeholder="City"
                  required
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Address</Label>
              <Input
                value={currentHall.address}
                onChange={(e) => handleChange('address', e.target.value)}
                placeholder="Full address"
                required
              />
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea
                value={currentHall.description}
                onChange={(e) => handleChange('description', e.target.value)}
                placeholder="Hall description"
                rows={3}
              />
            </div>
            <div className="grid md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>Capacity</Label>
                <Input
                  type="number"
                  value={currentHall.capacity}
                  onChange={(e) => handleChange('capacity', e.target.value)}
                  placeholder="Max capacity"
                  required
                  min="1"
                />
              </div>
              <div className="space-y-2">
                <Label>Price/Hour (PKR)</Label>
                <Input
                  type="number"
                  value={currentHall.pricePerHour}
                  onChange={(e) => handleChange('pricePerHour', e.target.value)}
                  placeholder="Price per hour"
                  required
                  min="0"
                  step="0.01"
                />
              </div>
              <div className="space-y-2">
                <Label>Availability</Label>
                <Select value={currentHall.availability} onValueChange={(value) => handleChange('availability', value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Available">Available</SelectItem>
                    <SelectItem value="Limited">Limited</SelectItem>
                    <SelectItem value="Booked">Booked</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Amenities (comma-separated)</Label>
              <Input
                value={currentHall.amenities.join(', ')}
                onChange={(e) => handleChange('amenities', e.target.value)}
                placeholder="WiFi, Parking, AC, Sound System"
              />
            </div>
            <div className="space-y-2">
              <Label>Image URLs (comma-separated, required)</Label>
              <Input
                value={currentHall.images.join(', ')}
                onChange={(e) => handleChange('images', e.target.value)}
                placeholder="https://example.com/image1.jpg, https://example.com/image2.jpg"
                required
              />
            </div>
            <div className="grid md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>Contact Person</Label>
                <Input
                  value={currentHall.contactPerson}
                  onChange={(e) => handleChange('contactPerson', e.target.value)}
                  placeholder="Contact name"
                />
              </div>
              <div className="space-y-2">
                <Label>Contact Email</Label>
                <Input
                  type="email"
                  value={currentHall.contactEmail}
                  onChange={(e) => handleChange('contactEmail', e.target.value)}
                  placeholder="email@example.com"
                />
              </div>
              <div className="space-y-2">
                <Label>Contact Phone</Label>
                <Input
                  value={currentHall.contactPhone}
                  onChange={(e) => handleChange('contactPhone', e.target.value)}
                  placeholder="+1 234 567 8900"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <Button type="submit" className="flex-1 rounded-full">
                {isEditing ? "Update" : "Create"}
              </Button>
              <Button type="button" variant="outline" className="flex-1 rounded-full" onClick={resetForm}>
                Cancel
              </Button>
            </div>
          </form>
        </GlassCard>
      )}

      <div className="grid md:grid-cols-2 gap-4">
        {halls.length === 0 ? (
          <p className="col-span-2 py-8 text-center text-muted-foreground">No halls yet.</p>
        ) : (
          halls.map((hall) => (
            <GlassCard key={hall.id} className="p-4">
              <img
                src={hall.images[0] || "https://placehold.co/400x200"}
                alt={hall.name}
                className="w-full h-auto object-contain rounded-xl mb-4"
              />
              <h4 className="font-semibold text-lg">{hall.name}</h4>
              <div className="flex items-center gap-2 text-sm text-muted-foreground my-2">
                <MapPin className="h-4 w-4" />
                <span>{hall.city}</span>
              </div>
              <div className="flex items-center justify-between mt-3">
                <div>
                  <p className="text-xs text-muted-foreground">Capacity</p>
                  <p className="font-semibold">{hall.capacity} people</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Price/Hour</p>
                  <p className="font-semibold">PKR {hall.pricePerHour}</p>
                </div>
              </div>
              <div className="flex gap-2 mt-4">
                <Button size="sm" variant="outline" className="flex-1" onClick={() => handleEdit(hall)}>
                  Edit
                </Button>
                <Button size="sm" variant="destructive" className="flex-1" onClick={() => handleDelete(hall.id, hall.name)}>
                  Delete
                </Button>
              </div>
            </GlassCard>
          ))
        )}
      </div>
    </GlassCard>
  );
};

const AdminEquipmentManagement = ({ equipment, setEquipment }: { equipment: Equipment[]; setEquipment: React.Dispatch<React.SetStateAction<Equipment[]>> }) => {
  const initialFormState: Equipment = {
    id: "",
    name: "",
    category: "Audio",
    pricePerDay: 0,
    quantity: 0,
    available: 0,
    description: "",
    image: "",
  };
  const [showForm, setShowForm] = useState(false);
  const [currentEquipment, setCurrentEquipment] = useState<Equipment>(initialFormState);
  const [isEditing, setIsEditing] = useState(false);

  const categories = ["Audio", "Video", "Lighting", "Staging", "Furniture", "Decor", "Other"];

  const handleChange = (name: string, value: any) => {
    if (['pricePerDay', 'quantity', 'available'].includes(name)) {
      setCurrentEquipment({ ...currentEquipment, [name]: parseFloat(value) || 0 });
    } else {
      setCurrentEquipment({ ...currentEquipment, [name]: value });
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!currentEquipment.image) {
      toast.error("Image is required");
      return;
    }

    const equipmentData = {
      name: currentEquipment.name,
      category: currentEquipment.category,
      pricePerDay: currentEquipment.pricePerDay,
      quantity: currentEquipment.quantity,
      available: currentEquipment.available,
      description: currentEquipment.description,
      image: currentEquipment.image,
    };

    try {
      if (isEditing && currentEquipment.id) {
        await updateDoc(doc(firestore, "equipment", currentEquipment.id), equipmentData);
        toast.success(`Equipment "${currentEquipment.name}" updated`);
      } else {
        const docRef = await addDoc(collection(firestore, "equipment"), equipmentData);
        setEquipment([...equipment, { ...equipmentData, id: docRef.id }]);
        toast.success(`Equipment "${currentEquipment.name}" created`);
      }
      resetForm();
    } catch (err) {
      toast.error(`${(err as Error).message}`);
    }
  };

  const handleEdit = (equip: Equipment) => {
    setCurrentEquipment(equip);
    setIsEditing(true);
    setShowForm(true);
  };

  const handleDelete = async (equipId: string, equipName: string) => {
    if (!window.confirm(`Delete "${equipName}"?`)) return;
    try {
      await deleteDoc(doc(firestore, "equipment", equipId));
      setEquipment(equipment.filter(v => v.id !== equipId));
      toast.success(`Equipment "${equipName}" deleted.`);
    } catch (err) {
      toast.error(`${(err as Error).message}`);
    }
  };

  const resetForm = () => {
    setCurrentEquipment(initialFormState);
    setIsEditing(false);
    setShowForm(false);
  };

  return (
    <GlassCard className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-xl font-semibold text-foreground">Equipment Management ({equipment.length} Total)</h3>
        <Button className="rounded-full" onClick={() => {
          resetForm();
          setShowForm(true);
        }}>
          <Plus className="mr-2 h-4 w-4" /> Add Equipment
        </Button>
      </div>

      {showForm && (
        <GlassCard className="p-6 mb-6 border border-primary/30">
          <h4 className="mb-4 text-lg font-semibold text-foreground">{isEditing ? `Edit: ${currentEquipment.name}` : "Create New Equipment"}</h4>
          <form onSubmit={handleSave} className="grid gap-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Name</Label>
                <Input
                  value={currentEquipment.name}
                  onChange={(e) => handleChange('name', e.target.value)}
                  placeholder="Equipment name"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Category</Label>
                <Select value={currentEquipment.category} onValueChange={(value) => handleChange('category', value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map(cat => (
                      <SelectItem key={cat} value={cat}>
                        {cat}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea
                value={currentEquipment.description}
                onChange={(e) => handleChange('description', e.target.value)}
                placeholder="Equipment description"
                rows={3}
              />
            </div>
            <div className="grid md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>Price/Day (PKR)</Label>
                <Input
                  type="number"
                  value={currentEquipment.pricePerDay}
                  onChange={(e) => handleChange('pricePerDay', e.target.value)}
                  placeholder="Price per day"
                  required
                  min="0"
                  step="0.01"
                />
              </div>
              <div className="space-y-2">
                <Label>Total Quantity</Label>
                <Input
                  type="number"
                  value={currentEquipment.quantity}
                  onChange={(e) => handleChange('quantity', e.target.value)}
                  placeholder="Total quantity"
                  required
                  min="0"
                />
              </div>
              <div className="space-y-2">
                <Label>Available</Label>
                <Input
                  type="number"
                  value={currentEquipment.available}
                  onChange={(e) => handleChange('available', e.target.value)}
                  placeholder="Available quantity"
                  required
                  min="0"
                  max={currentEquipment.quantity}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Image URL</Label>
              <Input
                value={currentEquipment.image}
                onChange={(e) => handleChange('image', e.target.value)}
                placeholder="https://example.com/image.jpg"
                required
              />
            </div>
            <div className="flex gap-2">
              <Button type="submit" className="flex-1 rounded-full">
                {isEditing ? "Update" : "Create"}
              </Button>
              <Button type="button" variant="outline" className="flex-1 rounded-full" onClick={resetForm}>
                Cancel
              </Button>
            </div>
          </form>
        </GlassCard>
      )}

      <div className="grid md:grid-cols-3 gap-4">
        {equipment.length === 0 ? (
          <p className="col-span-3 py-8 text-center text-muted-foreground">No equipment yet.</p>
        ) : (
          equipment.map((equip) => (
            <GlassCard key={equip.id} className="p-4">
              <img
                src={equip.image}
                alt={equip.name}
                className="w-full h-auto object-contain rounded-xl mb-3"
              />
              <h4 className="font-semibold">{equip.name}</h4>
              <Badge variant="outline" className="my-2">{equip.category}</Badge>
              <div className="flex justify-between text-sm mt-2">
                <div>
                  <p className="text-xs text-muted-foreground">Price/Day</p>
                  <p className="font-semibold">PKR {equip.pricePerDay}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Available</p>
                  <p className="font-semibold">{equip.available}/{equip.quantity}</p>
                </div>
              </div>
              <div className="flex gap-2 mt-3">
                <Button size="sm" variant="outline" className="flex-1" onClick={() => handleEdit(equip)}>
                  Edit
                </Button>
                <Button size="sm" variant="destructive" className="flex-1" onClick={() => handleDelete(equip.id, equip.name)}>
                  Delete
                </Button>
              </div>
            </GlassCard>
          ))
        )}
      </div>
    </GlassCard>
  );
};

const AdminBookingRequestsManagement = ({
  bookingRequests,
  setBookingRequests,
  vendors,
  halls,
  equipment,
}: {
  bookingRequests: BookingRequest[];
  setBookingRequests: React.Dispatch<React.SetStateAction<BookingRequest[]>>;
  vendors: Vendor[];
  halls: Hall[];
  equipment: Equipment[];
}) => {
  const handleDelete = async (requestId: string) => {
    if (!window.confirm("Delete this booking request?")) return;
    try {
      await deleteDoc(doc(firestore, "bookingRequests", requestId));
      setBookingRequests(bookingRequests.filter(r => r.id !== requestId));
      toast.success("Booking request deleted.");
    } catch (err) {
      toast.error(`${(err as Error).message}`);
    }
  };

  const getItemName = (type: string, itemId: string) => {
    if (type === "vendor") return vendors.find(v => v.id === itemId)?.name || itemId;
    if (type === "hall") return halls.find(h => h.id === itemId)?.name || itemId;
    if (type === "equipment") return equipment.find(e => e.id === itemId)?.name || itemId;
    return itemId;
  };

  return (
    <GlassCard className="p-6">
      <h3 className="mb-6 text-xl font-semibold text-foreground">Booking Requests ({bookingRequests.length})</h3>
      <div className="space-y-3">
        {bookingRequests.length === 0 ? (
          <p className="py-8 text-center text-muted-foreground">No booking requests yet.</p>
        ) : (
          bookingRequests.map((request) => (
            <div
              key={request.id}
              className="flex items-center justify-between rounded-xl border border-border/50 bg-background/60 p-4"
            >
              <div className="space-y-1">
                <p className="font-semibold text-foreground">{getItemName(request.type, request.itemId)} ({request.type})</p>
                <p className="text-sm text-muted-foreground">Name: {request.name}</p>
                <p className="text-sm text-muted-foreground">
                  Contact:
                  <a
                    href={`https://wa.me/${request.contact.replace(/[^\d]/g, "")}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary hover:underline"
                  >
                    {request.contact}
                  </a>
                </p>
                <p className="text-xs text-muted-foreground">
                  Created: {format(request.createdAt, "MMM d, yyyy HH:mm")}
                </p>
              </div>
              <Button
                size="sm"
                variant="destructive"
                onClick={() => handleDelete(request.id)}
              >
                Delete
              </Button>
            </div>
          ))
        )}
      </div>
    </GlassCard>
  );
};

const ClientDashboard = ({
  events,
  currentUser,
  setEvents,
  halls,
  vendors,
  equipment,
}: {
  events: Event[];
  currentUser: User;
  setEvents: React.Dispatch<React.SetStateAction<Event[]>>;
  halls: Hall[];
  vendors: Vendor[];
  equipment: Equipment[];
}) => {
  const [showForm, setShowForm] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [editingEvent, setEditingEvent] = useState<Event | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [selectedVendorForDetails, setSelectedVendorForDetails] = useState<Vendor | null>(null);
  const [selectedHallForDetails, setSelectedHallForDetails] = useState<Hall | null>(null);
  const [selectedEquipmentForDetails, setSelectedEquipmentForDetails] = useState<Equipment | null>(null);
  const [newEvent, setNewEvent] = useState({
    title: "",
    startDate: "",
    endDate: "",
    city: "",
    hallId: "none",
    capacity: "",
    bannerImage: "",
    type: "free" as "free" | "ticketed",
    price: "",
    includedPerks: "",
    description: "",
    category: "conference",
    clientName: currentUser.fullName,
    clientWhatsapp: "",
    selectedVendors: [] as { id: string; name: string }[],
    selectedEquipment: [] as { id: string; name: string; quantity: number }[],
  });

  const eventCategories = [
    "Weddings", "Corporate", "Festivals", "Conferences", "Birthdays","Academic"
  ];

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setNewEvent({ ...newEvent, [e.target.name]: e.target.value });
  };

  const handleVendorToggle = (vendor: Vendor) => {
    setNewEvent((prev) => {
      const isSelected = prev.selectedVendors.some(v => v.id === vendor.id);
      if (isSelected) {
        return { ...prev, selectedVendors: prev.selectedVendors.filter(v => v.id !== vendor.id) };
      } else {
        return { ...prev, selectedVendors: [...prev.selectedVendors, { id: vendor.id, name: vendor.name }] };
      }
    });
    setSelectedVendorForDetails(null);
  };

  const handleEquipmentChange = (equip: Equipment, quantity: number) => {
    setNewEvent((prev) => {
      if (quantity <= 0) {
        return { ...prev, selectedEquipment: prev.selectedEquipment.filter(e => e.id !== equip.id) };
      }
      const existingIndex = prev.selectedEquipment.findIndex(e => e.id === equip.id);
      if (existingIndex !== -1) {
        const updatedEquipment = [...prev.selectedEquipment];
        updatedEquipment[existingIndex] = { id: equip.id, name: equip.name, quantity: Math.min(quantity, equip.available) };
        return { ...prev, selectedEquipment: updatedEquipment };
      }
      return {
        ...prev,
        selectedEquipment: [...prev.selectedEquipment, { id: equip.id, name: equip.name, quantity: Math.min(quantity, equip.available) }]
      };
    });
    setSelectedEquipmentForDetails(null);
  };

  const validateAndGetEventData = () => {
    const parsedStartDate = new Date(newEvent.startDate);
    const parsedEndDate = newEvent.endDate ? new Date(newEvent.endDate) : undefined;

    if (isNaN(parsedStartDate.getTime())) {
      throw new Error("Invalid start date");
    }

    if (parsedEndDate && parsedEndDate < parsedStartDate) {
      throw new Error("End date must be after start date");
    }

    if (!newEvent.clientWhatsapp) {
      throw new Error("WhatsApp number is required");
    }

    if (!newEvent.bannerImage) {
      throw new Error("Banner image is required");
    }

    const selectedHall = halls.find(h => h.id === newEvent.hallId);
    const eventData: any = {
      title: newEvent.title,
      startDate: Timestamp.fromDate(parsedStartDate),
      endDate: parsedEndDate ? Timestamp.fromDate(parsedEndDate) : null,
      location: {
        city: newEvent.city,
        hallId: newEvent.hallId === "none" ? null : newEvent.hallId,
        hallName: newEvent.hallId === "none" ? null : selectedHall?.name,
      },
      capacity: parseInt(newEvent.capacity),
      bannerImage: newEvent.bannerImage,
      clientId: currentUser.id,
      clientName: newEvent.clientName,
      clientWhatsapp: newEvent.clientWhatsapp,
      status: "pending",
      type: newEvent.type,
      description: newEvent.description,
      category: newEvent.category,
      analytics: {
        registrations: 0,
        revenue: 0
      },
      vendors: newEvent.selectedVendors,
      equipment: newEvent.selectedEquipment,
      updatedAt: Timestamp.now(),
    };

    if (newEvent.type === "ticketed") {
      const price = parseFloat(newEvent.price);
      if (isNaN(price) || price < 0) {
        throw new Error("Invalid ticket price");
      }
      eventData.price = price;
      eventData.includedPerks = newEvent.includedPerks || "General admission";
    }

    return eventData;
  };

  const handleAddEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const eventData = validateAndGetEventData();
      eventData.createdAt = Timestamp.now();
      await addDoc(collection(firestore, "events"), eventData);
      toast.success("Event submitted for admin approval");
      resetForm();
    } catch (err) {
      toast.error(`${(err as Error).message}`);
    }
  };

  const handleUpdateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (!editingEvent) {
        throw new Error("No event selected for editing");
      }
      const eventData = validateAndGetEventData();
      await updateDoc(doc(firestore, "events", editingEvent.id), eventData);
      toast.success("Event updated and resubmitted for approval");
      resetForm();
    } catch (err) {
      toast.error(`${(err as Error).message}`);
    }
  };

  const handleEditEvent = (event: Event) => {
    setNewEvent({
      title: event.title,
      startDate: format(event.startDate as Date, "yyyy-MM-dd'T'HH:mm"),
      endDate: event.endDate ? format(event.endDate as Date, "yyyy-MM-dd'T'HH:mm") : "",
      city: event.location.city,
      hallId: event.location.hallId || "none",
      capacity: event.capacity.toString(),
      bannerImage: event.bannerImage,
      type: event.type,
      price: event.price ? event.price.toString() : "",
      includedPerks: event.includedPerks || "",
      description: event.description || "",
      category: event.category || "conference",
      clientName: event.clientName,
      clientWhatsapp: event.clientWhatsapp,
      selectedVendors: event.vendors || [],
      selectedEquipment: event.equipment || [],
    });
    setIsEditing(true);
    setEditingEvent(event);
    setShowForm(true);
  };

  const resetForm = () => {
    setShowForm(false);
    setIsEditing(false);
    setEditingEvent(null);
    setNewEvent({
      title: "", startDate: "", endDate: "", city: "", hallId: "none",
      capacity: "", bannerImage: "", type: "free", price: "",
      includedPerks: "", description: "", category: "conference",
      clientName: currentUser.fullName, clientWhatsapp: "",
      selectedVendors: [], selectedEquipment: []
    });
  };

  const myStats = {
    totalEvents: events.length,
    publishedEvents: events.filter(e => e.status === "published").length,
    pendingEvents: events.filter(e => e.status === "pending").length,
    totalRevenue: events.reduce((sum, e) => sum + (e.analytics?.revenue || 0), 0),
    totalRegistrations: events.reduce((sum, e) => sum + (e.analytics?.registrations || 0), 0),
  };

  return (
    <div className="space-y-8">
      {/* Client Stats */}
      <div className="grid gap-6 md:grid-cols-4">
        <GlassCard className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Total Events</p>
              <h3 className="text-2xl font-bold text-foreground">{myStats.totalEvents}</h3>
            </div>
            <Calendar className="h-8 w-8 text-primary" />
          </div>
        </GlassCard>
        <GlassCard className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Published</p>
              <h3 className="text-2xl font-bold text-foreground">{myStats.publishedEvents}</h3>
            </div>
            <CheckCircle2 className="h-8 w-8 text-green-500" />
          </div>
        </GlassCard>
        <GlassCard className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Pending Approval</p>
              <h3 className="text-2xl font-bold text-foreground">{myStats.pendingEvents}</h3>
            </div>
            <Clock className="h-8 w-8 text-yellow-500" />
          </div>
        </GlassCard>
        <GlassCard className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Total Revenue</p>
              <h3 className="text-2xl font-bold text-foreground">PKR {myStats.totalRevenue.toFixed(2)}</h3>
            </div>
            <DollarSign className="h-8 w-8 text-green-500" />
          </div>
        </GlassCard>
      </div>

      <Tabs defaultValue="events" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="events">My Events</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
        </TabsList>

        <TabsContent value="events" className="space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-2xl font-semibold text-foreground">My Events</h3>
            <Button className="rounded-full" onClick={() => {
              setIsEditing(false);
              setEditingEvent(null);
              setShowForm(true);
            }}>
              <Plus className="mr-2 h-4 w-4" /> Create Event
            </Button>
          </div>

          {showForm && (
            <GlassCard className="p-6 border border-primary/30">
              <h3 className="mb-4 text-xl font-semibold text-foreground">{isEditing ? "Edit Event" : "Create New Event"}</h3>
              <form onSubmit={isEditing ? handleUpdateEvent : handleAddEvent} className="space-y-6">
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="title">Event Title</Label>
                    <Input
                      id="title"
                      name="title"
                      value={newEvent.title}
                      onChange={handleChange}
                      placeholder="Enter event title"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="category">Category</Label>
                    <Select
                      value={newEvent.category}
                      onValueChange={(value) => setNewEvent({ ...newEvent, category: value })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {eventCategories.map(cat => (
                          <SelectItem key={cat} value={cat.toLowerCase()}>
                            {cat}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="startDate">Start Date</Label>
                    <Input
                      id="startDate"
                      type="datetime-local"
                      name="startDate"
                      value={newEvent.startDate}
                      onChange={handleChange}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="endDate">End Date (Optional)</Label>
                    <Input
                      id="endDate"
                      type="datetime-local"
                      name="endDate"
                      value={newEvent.endDate}
                      onChange={handleChange}
                    />
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="city">City</Label>
                    <Input
                      id="city"
                      name="city"
                      value={newEvent.city}
                      onChange={handleChange}
                      placeholder="Event city"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="hallId">Hall (optional)</Label>
                    <Select value={newEvent.hallId} onValueChange={(value) => setNewEvent({ ...newEvent, hallId: value })}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a hall or none" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">None</SelectItem>
                        {halls.map(hall => (
                          <SelectItem key={hall.id} value={hall.id}>
                            {hall.name} - {hall.city} (Capacity: {hall.capacity}, PKR {hall.pricePerHour}/hr)
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {newEvent.hallId !== "none" && (
                      <Button variant="outline" onClick={() => setSelectedHallForDetails(halls.find(h => h.id === newEvent.hallId) || null)}>
                        View Hall Details
                      </Button>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    name="description"
                    value={newEvent.description}
                    onChange={handleChange}
                    placeholder="Event description..."
                    rows={4}
                  />
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="capacity">Capacity</Label>
                    <Input
                      id="capacity"
                      type="number"
                      name="capacity"
                      value={newEvent.capacity}
                      onChange={handleChange}
                      placeholder="Maximum attendees"
                      required
                      min="1"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="bannerImage">Banner Image URL</Label>
                    <Input
                      id="bannerImage"
                      name="bannerImage"
                      value={newEvent.bannerImage}
                      onChange={handleChange}
                      placeholder="https://..."
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="type">Event Type</Label>
                  <Select
                    value={newEvent.type}
                    onValueChange={(value) => setNewEvent({ ...newEvent, type: value as "free" | "ticketed" })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="free">Free Event</SelectItem>
                      <SelectItem value="ticketed">Ticketed Event</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {newEvent.type === "ticketed" && (
                  <>
                    <div className="space-y-2">
                      <Label htmlFor="price">Ticket Price (PKR)</Label>
                      <Input
                        id="price"
                        type="number"
                        name="price"
                        value={newEvent.price}
                        onChange={handleChange}
                        placeholder="e.g., 89.99"
                        required
                        min="0"
                        step="0.01"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="includedPerks">Included Perks</Label>
                      <Textarea
                        id="includedPerks"
                        name="includedPerks"
                        value={newEvent.includedPerks}
                        onChange={handleChange}
                        placeholder="What's included? (e.g., Entry + Refreshments + Materials)"
                        rows={3}
                      />
                    </div>
                  </>
                )}

                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="clientName">Client Name</Label>
                    <Input
                      id="clientName"
                      name="clientName"
                      value={newEvent.clientName}
                      onChange={handleChange}
                      placeholder="Your name"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="clientWhatsapp">WhatsApp Number</Label>
                    <Input
                      id="clientWhatsapp"
                      name="clientWhatsapp"
                      value={newEvent.clientWhatsapp}
                      onChange={handleChange}
                      placeholder="Your WhatsApp number"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Vendors</Label>
                  <div className="grid md:grid-cols-2 gap-4 max-h-64 overflow-y-auto p-2 border border-border rounded-lg">
                    {vendors.map(vendor => (
                      <GlassCard key={vendor.id} className="p-2 cursor-pointer" onClick={() => setSelectedVendorForDetails(vendor)}>
                        <img src={vendor.avatar} alt={vendor.name} className="w-full h-auto object-contain rounded" />
                        <p className="font-semibold">{vendor.name}</p>
                        <p className="text-sm">{vendor.category}</p>
                        <div className="flex items-center gap-2">
                          <Star className="h-4 w-4 text-yellow-400" />
                          <span>{vendor.rating.toFixed(1)} ({vendor.reviews})</span>
                        </div>
                        <p className="text-sm">Price: {vendor.priceRange}</p>
                        <p className="text-sm">Availability: {vendor.availability}</p>
                        <p className="text-sm">Response: {vendor.responseTime}</p>
                        <Checkbox
                          checked={newEvent.selectedVendors.some(v => v.id === vendor.id)}
                          onCheckedChange={() => handleVendorToggle(vendor)}
                        />
                      </GlassCard>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Equipment</Label>
                  <div className="grid md:grid-cols-2 gap-4 max-h-64 overflow-y-auto p-2 border border-border rounded-lg">
                    {equipment.map(item => (
                      <GlassCard key={item.id} className="p-2 cursor-pointer" onClick={() => setSelectedEquipmentForDetails(item)}>
                        <img src={item.image} alt={item.name} className="w-full h-auto object-contain rounded" />
                        <p className="font-semibold">{item.name}</p>
                        <p className="text-sm">{item.category}</p>
                        <p className="text-sm">Price/Day: PKR {item.pricePerDay}</p>
                        <p className="text-sm">Available: {item.available}/{item.quantity}</p>
                        <div className="space-y-1 mt-2">
                          <Label>Quantity</Label>
                          <Input 
                            type="number" 
                            min="0" 
                            max={item.available}
                            value={newEvent.selectedEquipment.find(e => e.id === item.id)?.quantity || 0}
                            onChange={(e) => handleEquipmentChange(item, parseInt(e.target.value) || 0)}
                            className="w-24"
                          />
                        </div>
                      </GlassCard>
                    ))}
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button type="submit" className="flex-1 rounded-full">
                    {isEditing ? "Resubmit for Approval" : "Submit for Approval"}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="flex-1 rounded-full"
                    onClick={resetForm}
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            </GlassCard>
          )}

          <GlassCard className="p-6">
            <div className="space-y-4">
              {events.length === 0 ? (
                <div className="py-12 text-center">
                  <Calendar className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">No events created yet.</p>
                  <Button
                    className="mt-4 rounded-full"
                    onClick={() => setShowForm(true)}
                  >
                    Create Your First Event
                  </Button>
                </div>
              ) : (
                events.map((event) => (
                  <div
                    key={event.id}
                    className="flex flex-col md:flex-row items-start md:items-center justify-between rounded-xl border border-border/50 bg-background/60 p-4 hover:border-primary/50 transition-colors"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <h4 className="font-semibold text-foreground">{event.title}</h4>
                        <Badge className={
                          event.status === "published" ? "bg-green-500" :
                            event.status === "pending" ? "bg-yellow-500" :
                              event.status === "rejected" ? "bg-red-500" : "bg-gray-500"
                        }>
                          {event.status}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {event.startDate instanceof Date && !isNaN(event.startDate.getTime())
                          ? format(event.startDate, "MMM d, yyyy 'at' h:mm a")
                          : "Invalid date"} • {event.location.city}
                      </p>
                      <div className="flex items-center gap-4 mt-2">
                        <span className="text-xs text-muted-foreground flex items-center gap-1">
                          <Users className="h-3 w-3" />
                          {event.analytics?.registrations || 0}/{event.capacity}
                        </span>
                        <span className="text-xs text-muted-foreground flex items-center gap-1">
                          <DollarSign className="h-3 w-3" />
                          PKR {(event.analytics?.revenue || 0).toFixed(2)}
                        </span>
                      </div>
                      {event.updatedAt && (
                        <p className="text-xs text-muted-foreground">
                          Edited: {event.updatedAt instanceof Date ? format(event.updatedAt, "MMM d, yyyy HH:mm") : "N/A"}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 mt-4 md:mt-0">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setSelectedEvent(event)}
                      >
                        View Details
                      </Button>
                      {(event.status === "pending" || event.status === "rejected") && (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => handleEditEvent(event)}
                        >
                          Edit
                        </Button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </GlassCard>

          <Dialog open={!!selectedEvent} onOpenChange={(open) => !open && setSelectedEvent(null)}>
            <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
              {selectedEvent && (
                <div className="space-y-6">
                  <DialogHeader>
                    <DialogTitle className="text-2xl">{selectedEvent.title}</DialogTitle>
                    <DialogDescription>Event details</DialogDescription>
                  </DialogHeader>

                  <div className="space-y-4">
                    <img
                      src={selectedEvent.bannerImage || "https://placehold.co/600x300"}
                      alt={selectedEvent.title}
                      className="w-full h-auto object-contain rounded-xl"
                    />

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label className="text-muted-foreground">Date</Label>
                        <p className="font-semibold">
                          {selectedEvent.startDate instanceof Date
                            ? format(selectedEvent.startDate, "PPP")
                            : "N/A"}
                        </p>
                      </div>
                      <div>
                        <Label className="text-muted-foreground">Location</Label>
                        <p className="font-semibold">{selectedEvent.location.city}{selectedEvent.location.hallName ? `, ${selectedEvent.location.hallName}` : ''}</p>
                      </div>
                      <div>
                        <Label className="text-muted-foreground">Capacity</Label>
                        <p className="font-semibold">{selectedEvent.capacity} people</p>
                      </div>
                      <div>
                        <Label className="text-muted-foreground">Type</Label>
                        <p className="font-semibold capitalize">{selectedEvent.type}</p>
                      </div>
                      {selectedEvent.type === "ticketed" && (
                        <div>
                          <Label className="text-muted-foreground">Price</Label>
                          <p className="font-semibold">PKR {selectedEvent.price?.toFixed(2)}</p>
                        </div>
                      )}
                      <div>
                        <Label className="text-muted-foreground">Status</Label>
                        <Badge className="mt-1">{selectedEvent.status}</Badge>
                      </div>
                    </div>

                    {selectedEvent.description && (
                      <div>
                        <Label className="text-muted-foreground">Description</Label>
                        <p className="mt-2 text-sm">{selectedEvent.description}</p>
                      </div>
                    )}

                    {selectedEvent.vendors && selectedEvent.vendors.length > 0 && (
                      <div>
                        <Label className="text-muted-foreground">Vendors</Label>
                        <div className="mt-2 flex flex-wrap gap-2">
                          {selectedEvent.vendors.map(vendor => (
                            <Badge key={vendor.id} variant="outline">{vendor.name}</Badge>
                          ))}
                        </div>
                      </div>
                    )}

                    {selectedEvent.equipment && selectedEvent.equipment.length > 0 && (
                      <div>
                        <Label className="text-muted-foreground">Equipment</Label>
                        <div className="mt-2 flex flex-wrap gap-2">
                          {selectedEvent.equipment.map(item => (
                            <Badge key={item.id} variant="outline">{item.name} (x{item.quantity})</Badge>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-4 pt-4 border-t">
                      <div className="text-center">
                        <p className="text-2xl font-bold text-primary">{selectedEvent.analytics?.registrations || 0}</p>
                        <p className="text-sm text-muted-foreground">Registrations</p>
                      </div>
                      <div className="text-center">
                        <p className="text-2xl font-bold text-green-500">PKR {(selectedEvent.analytics?.revenue || 0).toFixed(2)}</p>
                        <p className="text-sm text-muted-foreground">Revenue</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </DialogContent>
          </Dialog>
          {/* Vendor Details Dialog */}
          <Dialog open={!!selectedVendorForDetails} onOpenChange={() => setSelectedVendorForDetails(null)}>
            <DialogContent>
              {selectedVendorForDetails && (
                <div className="space-y-4">
                  <img src={selectedVendorForDetails.avatar} alt={selectedVendorForDetails.name} className="w-full h-auto object-contain rounded-xl" />
                  <h3 className="text-xl font-semibold">{selectedVendorForDetails.name}</h3>
                  <p>{selectedVendorForDetails.description}</p>
                  <p>Category: {selectedVendorForDetails.category}</p>
                  <p>Location: {selectedVendorForDetails.location}</p>
                  <p>Rating: {selectedVendorForDetails.rating.toFixed(1)}</p>
                  <p>Availability: {selectedVendorForDetails.availability}</p>
                  <Button onClick={() => handleVendorToggle(selectedVendorForDetails)}>
                    {newEvent.selectedVendors.some(v => v.id === selectedVendorForDetails.id) ? "Deselect" : "Select"}
                  </Button>
                </div>
              )}
            </DialogContent>
          </Dialog>
          {/* Hall Details Dialog */}
          <Dialog open={!!selectedHallForDetails} onOpenChange={() => setSelectedHallForDetails(null)}>
            <DialogContent>
              {selectedHallForDetails && (
                <div className="space-y-4">
                  <img src={selectedHallForDetails.images[0]} alt={selectedHallForDetails.name} className="w-full h-auto object-contain rounded-xl" />
                  <h3 className="text-xl font-semibold">{selectedHallForDetails.name}</h3>
                  <p>{selectedHallForDetails.description}</p>
                  <p>Address: {selectedHallForDetails.address}, {selectedHallForDetails.city}</p>
                  <p>Capacity: {selectedHallForDetails.capacity}</p>
                  <p>Price per Hour: PKR {selectedHallForDetails.pricePerHour}</p>
                  <p>Amenities: {selectedHallForDetails.amenities.join(", ")}</p>
                  <p>Availability: {selectedHallForDetails.availability}</p>
                  <Button onClick={() => {
                    setNewEvent(prev => ({ ...prev, hallId: selectedHallForDetails.id }));
                    setSelectedHallForDetails(null);
                  }}>
                    Select This Hall
                  </Button>
                </div>
              )}
            </DialogContent>
          </Dialog>
          {/* Equipment Details Dialog */}
          <Dialog open={!!selectedEquipmentForDetails} onOpenChange={() => setSelectedEquipmentForDetails(null)}>
            <DialogContent>
              {selectedEquipmentForDetails && (
                <div className="space-y-4">
                  <img src={selectedEquipmentForDetails.image} alt={selectedEquipmentForDetails.name} className="w-full h-auto object-contain rounded-xl" />
                  <h3 className="text-xl font-semibold">{selectedEquipmentForDetails.name}</h3>
                  <p>{selectedEquipmentForDetails.description}</p>
                  <p>Category: {selectedEquipmentForDetails.category}</p>
                  <p>Price per Day: PKR {selectedEquipmentForDetails.pricePerDay}</p>
                  <p>Available: {selectedEquipmentForDetails.available} / {selectedEquipmentForDetails.quantity}</p>
                  <div className="space-y-2">
                    <Label>Quantity</Label>
                    <Input
                      type="number"
                      min="0"
                      max={selectedEquipmentForDetails.available}
                      value={newEvent.selectedEquipment.find(e => e.id === selectedEquipmentForDetails.id)?.quantity || 0}
                      onChange={(e) => handleEquipmentChange(selectedEquipmentForDetails, parseInt(e.target.value) || 0)}
                    />
                  </div>
                </div>
              )}
            </DialogContent>
          </Dialog>
        </TabsContent>

        <TabsContent value="analytics">
          <ClientAnalytics events={events} />
        </TabsContent>
      </Tabs>
    </div>
  );
};

const ClientAnalytics = ({ events }: { events: Event[] }) => {
  const publishedEvents = events.filter(e => e.status === "published");
  const totalRevenue = events.reduce((sum, e) => sum + (e.analytics?.revenue || 0), 0);
  const totalRegistrations = events.reduce((sum, e) => sum + (e.analytics?.registrations || 0), 0);

  return (
    <div className="space-y-6">
      <GlassCard className="p-6">
        <h3 className="text-2xl font-semibold text-foreground mb-6">Performance Analytics</h3>

        <div className="grid md:grid-cols-2 gap-6 mb-8">
          <div className="text-center p-4 rounded-xl bg-primary/10">
            <p className="text-sm text-muted-foreground mb-2">Total Revenue</p>
            <p className="text-3xl font-bold text-primary">PKR {totalRevenue.toFixed(2)}</p>
            <p className="text-xs text-muted-foreground mt-1">+12% from last month</p>
          </div>
          <div className="text-center p-4 rounded-xl bg-green-500/10">
            <p className="text-sm text-muted-foreground mb-2">Registrations</p>
            <p className="text-3xl font-bold text-green-500">{totalRegistrations}</p>
            <p className="text-xs text-muted-foreground mt-1">Across all events</p>
          </div>
        </div>

        <div className="space-y-4">
          <h4 className="font-semibold">Top Performing Events</h4>
          {publishedEvents.slice(0, 5).map((event) => (
            <div
              key={event.id}
              className="flex items-center justify-between p-4 rounded-xl border border-border/50"
            >
              <div>
                <p className="font-semibold">{event.title}</p>
                <p className="text-sm text-muted-foreground">
                  {event.analytics?.registrations || 0} registrations
                </p>
              </div>
              <div className="text-right">
                <p className="font-bold text-green-500">
                  PKR {(event.analytics?.revenue || 0).toFixed(2)}
                </p>
              </div>
            </div>
          ))}
        </div>
      </GlassCard>
    </div>
  );
};

const AttendeeDashboard = ({ events, currentUser }: { events: Event[]; currentUser: User }) => {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    if (currentUser && firestore) {
      const q = query(collection(firestore, "tickets"), where("attendeeId", "==", currentUser.id));
      const unsubscribe = onSnapshot(q, (snap) => {
        setTickets(
          snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              ...data,
              date: data.date instanceof Timestamp ? data.date.toDate() : new Date(),
            } as Ticket;
          })
        );
        setIsLoading(false);
      }, (error) => {
        console.error("Error fetching tickets:", error);
        toast.error(`Failed to load tickets: ${(error as Error).message}`);
        setIsLoading(false);
      });
      return () => unsubscribe();
    }
  }, [currentUser]);

  const handleBuyTicket = async (event: Event) => {
    try {
      const ticketPrice = event.type === "free" ? 0 : event.price || 0;
      const ticketData = {
        attendeeId: currentUser.id,
        eventId: event.id,
        eventName: event.title,
        ticketType: "General Admission",
        date: Timestamp.fromDate(event.startDate instanceof Timestamp ? event.startDate.toDate() : event.startDate),
        status: "confirmed",
        price: ticketPrice,
      };

      await addDoc(collection(firestore, "tickets"), ticketData);

      await updateDoc(doc(firestore, "events", event.id), {
        "analytics.registrations": (event.analytics.registrations || 0) + 1,
        "analytics.revenue": (event.analytics.revenue || 0) + ticketPrice,
      });

      toast.success(`Ticket for ${event.title} purchased successfully!`);
    } catch (err) {
      toast.error(`${(err as Error).message}`);
    }
  };

  const availableEvents = events.filter((event) => !tickets.some((ticket) => ticket.eventId === event.id))
    .filter(event => event.title.toLowerCase().includes(searchQuery.toLowerCase()));

  const upcomingTickets = tickets.filter(t => {
    const ticketDate = t.date instanceof Date ? t.date : new Date();
    return ticketDate >= new Date();
  });

  const pastTickets = tickets.filter(t => {
    const ticketDate = t.date instanceof Date ? t.date : new Date();
    return ticketDate < new Date();
  });

  if (isLoading) {
    return <Skeleton className="h-48 w-full rounded-2xl" />;
  }

  return (
    <div className="space-y-8">
      {/* Attendee Stats */}
      <div className="grid gap-6 md:grid-cols-3">
        <GlassCard className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Tickets Owned</p>
              <h3 className="text-2xl font-bold text-foreground">{tickets.length}</h3>
            </div>
            <Ticket className="h-8 w-8 text-primary" />
          </div>
        </GlassCard>
        <GlassCard className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Upcoming Events</p>
              <h3 className="text-2xl font-bold text-foreground">{upcomingTickets.length}</h3>
            </div>
            <Calendar className="h-8 w-8 text-green-500" />
          </div>
        </GlassCard>
        <GlassCard className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Past Events</p>
              <h3 className="text-2xl font-bold text-foreground">{pastTickets.length}</h3>
            </div>
            <CheckCircle2 className="h-8 w-8 text-blue-500" />
          </div>
        </GlassCard>
      </div>

      <Tabs defaultValue="upcoming" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="upcoming">Upcoming Events</TabsTrigger>
          <TabsTrigger value="discover">Discover</TabsTrigger>
          <TabsTrigger value="past">Past Events</TabsTrigger>
        </TabsList>

        <TabsContent value="upcoming" className="space-y-4">
          <GlassCard className="p-6">
            <h3 className="mb-6 text-xl font-semibold text-foreground">My Upcoming Events</h3>
            <div className="space-y-4">
              {upcomingTickets.length === 0 ? (
                <div className="py-12 text-center">
                  <Ticket className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">No upcoming events</p>
                  <Button
                    className="mt-4 rounded-full"
                    onClick={() => document.querySelector('[value="discover"]')?.dispatchEvent(new Event('click'))}
                  >
                    Discover Events
                  </Button>
                </div>
              ) : (
                upcomingTickets.map((ticket) => (
                  <div
                    key={ticket.id}
                    className="flex items-center justify-between rounded-xl border border-border/50 bg-background/60 p-4 hover:border-primary/50 transition-colors"
                  >
                    <div className="flex items-center gap-4">
                      <div className="flex h-16 w-16 flex-col items-center justify-center rounded-xl bg-primary/15 text-primary">
                        <span className="text-2xl font-bold">
                          {ticket.date instanceof Date ? format(ticket.date, "d") : "--"}
                        </span>
                        <span className="text-xs">
                          {ticket.date instanceof Date ? format(ticket.date, "MMM") : "--"}
                        </span>
                      </div>
                      <div>
                        <p className="font-semibold text-foreground">{ticket.eventName}</p>
                        <p className="text-sm text-muted-foreground">
                          {ticket.date instanceof Date && !isNaN(ticket.date.getTime())
                            ? format(ticket.date, "MMM d, yyyy 'at' h:mm a")
                            : "Invalid date"} • {ticket.ticketType}
                        </p>
                        <Badge className="mt-2 bg-green-500">{ticket.status}</Badge>
                      </div>
                    </div>
                    <div className="flex flex-col gap-2">
                      <Button size="sm" className="rounded-full" onClick={() => setSelectedTicket(ticket)}>
                        <Eye className="mr-2 h-4 w-4" /> View Ticket
                      </Button>
                      <Button size="sm" variant="outline" className="rounded-full">
                        <Share2 className="mr-2 h-4 w-4" /> Share
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </GlassCard>
        </TabsContent>

        <TabsContent value="discover" className="space-y-4">
          <GlassCard className="p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-semibold text-foreground">Discover Events</h3>
              <div className="flex items-center gap-2">
                <Input
                  placeholder="Search events..."
                  className="w-64"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                <Button variant="outline" size="icon">
                  <Search className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {availableEvents.length === 0 ? (
                <div className="col-span-3 py-12 text-center text-muted-foreground">
                  <Calendar className="mx-auto h-12 w-12 mb-4" />
                  <p>No available events at the moment</p>
                </div>
              ) : (
                availableEvents.map((event) => (
                  <GlassCard key={event.id} className="p-0 overflow-hidden hover:shadow-glow transition-all group">
                    <div className="relative h-48 overflow-hidden">
                      <img
                        src={event.bannerImage || "https://placehold.co/400x300"}
                        alt={event.title}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                      <div className="absolute bottom-4 left-4 right-4">
                        <Badge className="bg-primary text-white">
                          {event.category}
                        </Badge>
                      </div>
                    </div>

                    <div className="p-4 space-y-3">
                      <h4 className="font-semibold text-lg text-foreground line-clamp-1">{event.title}</h4>

                      <div className="space-y-2 text-sm text-muted-foreground">
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4" />
                          <span>
                            {event.startDate instanceof Date && !isNaN(event.startDate.getTime())
                              ? format(event.startDate, "MMM d, yyyy")
                              : "Invalid date"}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <MapPin className="h-4 w-4" />
                          <span>{event.location.city}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Users className="h-4 w-4" />
                          <span>{event.capacity - (event.analytics?.registrations || 0)} spots left</span>
                        </div>
                      </div>

                      {event.description && (
                        <p className="text-sm text-muted-foreground line-clamp-2">
                          {event.description}
                        </p>
                      )}

                      <div className="flex items-center justify-between pt-3 border-t border-border/50">
                        <div>
                          <p className="text-xs text-muted-foreground">Price</p>
                          <p className="text-lg font-bold text-primary">
                            {event.type === "free" ? "Free" : `PKR ${event.price?.toFixed(2)}`}
                          </p>
                        </div>
                        <Button
                          className="rounded-full"
                          onClick={() => handleBuyTicket(event)}
                        >
                          <Ticket className="mr-2 h-4 w-4" /> Get Ticket
                        </Button>
                      </div>
                    </div>
                  </GlassCard>
                ))
              )}
            </div>
          </GlassCard>
        </TabsContent>

        <TabsContent value="past" className="space-y-4">
          <GlassCard className="p-6">
            <h3 className="mb-6 text-xl font-semibold text-foreground">Past Events</h3>
            <div className="space-y-4">
              {pastTickets.length === 0 ? (
                <div className="py-12 text-center text-muted-foreground">
                  <CheckCircle2 className="mx-auto h-12 w-12 mb-4" />
                  <p>No past events</p>
                </div>
              ) : (
                pastTickets.map((ticket) => (
                  <div
                    key={ticket.id}
                    className="flex items-center justify-between rounded-xl border border-border/50 bg-background/60 p-4 opacity-80"
                  >
                    <div>
                      <p className="font-semibold text-foreground">{ticket.eventName}</p>
                      <p className="text-sm text-muted-foreground">
                        {ticket.date instanceof Date && !isNaN(ticket.date.getTime())
                          ? format(ticket.date, "MMM d, yyyy")
                          : "Invalid date"} • {ticket.ticketType}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">Completed</Badge>
                      <Button size="sm" variant="outline">
                        Rate Event
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </GlassCard>
        </TabsContent>
      </Tabs>

      <Dialog open={!!selectedTicket} onOpenChange={(open) => !open && setSelectedTicket(null)}>
        <DialogContent>
          {selectedTicket && (
            <div className="space-y-4">
              <DialogHeader>
                <DialogTitle>{selectedTicket.eventName}</DialogTitle>
                <DialogDescription>Ticket Details</DialogDescription>
              </DialogHeader>
              <div className="grid gap-4">
                <div>
                  <Label>Date</Label>
                  <p>{format(selectedTicket.date, "PPP p")}</p>
                </div>
                <div>
                  <Label>Ticket Type</Label>
                  <p>{selectedTicket.ticketType}</p>
                </div>
                <div>
                  <Label>Price</Label>
                  <p>PKR {selectedTicket.price.toFixed(2)}</p>
                </div>
                <div>
                  <Label>Status</Label>
                  <Badge>{selectedTicket.status}</Badge>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default DashboardPage;