import { useEffect, useMemo, useState } from "react";
import {
  Star,
  MapPin,
  DollarSign,
  Briefcase,
  CheckCircle2,
  Filter,
  Search,
  Calendar,
  Award,
  Users,
  Camera,
  Music,
  Utensils,
  Palette,
  Video,
} from "lucide-react";
import GlassCard from "@/components/ui/glass-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/use-toast";
import { auth, firestore } from "@/lib/firebase";
import { collection, onSnapshot, addDoc, Timestamp } from "firebase/firestore";
import { Textarea } from "@/components/ui/textarea";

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

interface Message {
  vendorId: string;
  userId: string;
  message: string;
  timestamp: Timestamp;
  type: "booking" | "message";
}

const vendorCategories = [
  { value: "all", label: "All Categories", icon: Briefcase },
  { value: "catering", label: "Catering", icon: Utensils },
  { value: "photography", label: "Photography", icon: Camera },
  { value: "videography", label: "Videography", icon: Video },
  { value: "music", label: "Music & Entertainment", icon: Music },
  { value: "decoration", label: "Decoration & Design", icon: Palette },
];

const VendorsPage = () => {
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [category, setCategory] = useState("all");
  const [sortBy, setSortBy] = useState("rating");
  const [selectedVendor, setSelectedVendor] = useState<Vendor | null>(null);
  const [messageContent, setMessageContent] = useState("");
  const [showMessageDialog, setShowMessageDialog] = useState(false);

  useEffect(() => {
    if (!firestore) return;

    setIsLoading(true);
    const vendorsRef = collection(firestore, "vendors");
    
    const unsubscribe = onSnapshot(vendorsRef, (snapshot) => {
      const vendorList = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        rating: doc.data().rating || 0,
        reviews: doc.data().reviews || 0,
        eventsCompleted: doc.data().eventsCompleted || 0,
        specialties: doc.data().specialties || [],
      })) as Vendor[];
      setVendors(vendorList);
      setIsLoading(false);
    }, (error) => {
      console.error("Failed to load vendors from Firestore:", error);
      toast.error(
        <div>
          <strong>Error</strong>
          <p>Failed to load vendors: {error.message}</p>
        </div>
      );
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const sendMessage = async (vendor: Vendor, type: "booking" | "message", message: string) => {
    const user = auth.currentUser;
    if (!user) {
      toast.error(
        <div>
          <strong>Error</strong>
          <p>Please sign in to contact vendors.</p>
        </div>
      );
      return;
    }

    try {
      await addDoc(collection(firestore, "messages"), {
        vendorId: vendor.id,
        userId: user.uid,
        message: message || `${type === "booking" ? "Booking request" : "General inquiry"} for ${vendor.name}`,
        timestamp: Timestamp.fromDate(new Date()),
        type,
      });
      toast.success(
        <div>
          <strong>{type === "booking" ? "Booking Request Sent" : "Message Sent"}</strong>
          <p>{vendor.name} will respond within {vendor.responseTime}</p>
        </div>
      );
      setMessageContent("");
      setShowMessageDialog(false);
      if (type === "booking") setSelectedVendor(null);
    } catch (error) {
      toast.error(
        <div>
          <strong>Error</strong>
          <p>Failed to send {type}: {(error as Error).message}</p>
        </div>
      );
    }
  };

  const filteredVendors = useMemo(() => {
    const search = searchTerm.toLowerCase().trim();
    return vendors
      .filter(vendor => {
        const matchesCategory = category === "all" || vendor.category === category;
        const matchesSearch = !search ||
          vendor.name.toLowerCase().includes(search) ||
          vendor.location.toLowerCase().includes(search) ||
          (vendor.specialties && vendor.specialties.some(s => s.toLowerCase().includes(search)));
        return matchesCategory && matchesSearch;
      })
      .sort((a, b) => {
        switch (sortBy) {
          case "rating":
            return b.rating - a.rating;
          case "reviews":
            return b.reviews - a.reviews;
          case "events":
            return b.eventsCompleted - a.eventsCompleted;
          default:
            return a.name.localeCompare(b.name);
        }
      });
  }, [vendors, searchTerm, category, sortBy]);

  const renderSkeleton = () => (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <GlassCard key={i} className="p-6">
          <Skeleton className="h-48 w-full rounded-2xl" />
          <div className="mt-4 space-y-3">
            <Skeleton className="h-6 w-3/4" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        </GlassCard>
      ))}
    </div>
  );

  return (
    <div className="relative overflow-hidden pb-24 pt-16 font-inter min-h-screen bg-background text-foreground">
      <div className="container max-w-7xl mx-auto px-4">
        <GlassCard className="relative overflow-hidden p-6 md:p-10">
          <div className="relative space-y-6">
            <Badge variant="outline" className="border-primary/40 text-primary bg-transparent">
              Verified Partner Network
            </Badge>
            <h1 className="text-3xl font-semibold text-foreground md:text-5xl">
              Discover trusted vendors for every event need
            </h1>
            <p className="max-w-2xl text-base text-muted-foreground">
              Connect with verified service providers across catering, photography, entertainment, and more. Filter by specialty, location, and ratings to find the perfect match.
            </p>
            <div className="flex items-center gap-3 text-sm">
              <div className="inline-flex items-center gap-2 rounded-full border border-border/50 bg-background/60 px-3 py-1 text-foreground">
                <Users className="h-4 w-4 text-primary" />
                {vendors.length} vendors
              </div>
              <div className="inline-flex items-center gap-2 rounded-full border border-border/50 bg-background/60 px-3 py-1 text-foreground">
                <CheckCircle2 className="h-4 w-4 text-green-400" />
                {vendors.filter(v => v.verified).length} verified
              </div>
            </div>
          </div>
        </GlassCard>

        <div className="mt-10 space-y-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative flex-1 lg:max-w-md">
              <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search vendors, specialties, or locations..."
                className="h-12 rounded-2xl pl-11 bg-background/80"
              />
            </div>
            <div className="flex flex-wrap gap-3">
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger>
                  <SelectValue placeholder="Select Category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {vendorCategories.filter(c => c.value !== 'all').map(cat => (
                    <SelectItem key={cat.value} value={cat.value}>
                      {cat.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger>
                  <SelectValue placeholder="Sort By" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="rating">Highest Rated</SelectItem>
                  <SelectItem value="reviews">Most Reviews</SelectItem>
                  <SelectItem value="events">Most Events</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {isLoading && renderSkeleton()}

          {!isLoading && filteredVendors.length === 0 && (
            <GlassCard className="p-10 text-center">
              <Filter className="mx-auto h-12 w-12 text-muted-foreground" />
              <h3 className="mt-4 text-xl font-semibold text-foreground">No vendors found</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                Try adjusting your filters or search terms
              </p>
            </GlassCard>
          )}

          {!isLoading && filteredVendors.length > 0 && (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filteredVendors.map(vendor => (
                <GlassCard key={vendor.id} className="group overflow-hidden p-0 transition hover:shadow-2xl hover:shadow-primary/20">
                  <div className="relative h-48 overflow-hidden">
                    <img
                      src={vendor.avatar}
                      alt={vendor.name}
                      onError={(e) => e.currentTarget.src = "https://placehold.co/400x300/10172A/ffffff?text=V"}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                    <div className="absolute bottom-4 left-4 right-4">
                      <div className="flex items-center gap-2">
                        <Badge className="bg-primary text-primary-foreground">
                          {vendorCategories.find(c => c.value === vendor.category)?.label || vendor.category}
                        </Badge>
                        {vendor.verified && (
                          <Badge variant="outline" className="border-green-400/80 bg-green-400/10 text-green-400">
                            <CheckCircle2 className="mr-1 h-3 w-3" /> Verified
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4 p-6">
                    <div>
                      <h3 className="text-xl font-semibold text-foreground">{vendor.name}</h3>
                      <div className="mt-2 flex items-center gap-4 text-sm text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                          <span className="font-semibold text-foreground">{vendor.rating.toFixed(1)}</span>
                          <span>({vendor.reviews})</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <MapPin className="h-4 w-4" />
                          {vendor.location}
                        </div>
                      </div>
                    </div>

                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {vendor.description}
                    </p>

                    <div className="flex flex-wrap gap-2">
                      {vendor.specialties && vendor.specialties.slice(0, 3).map(spec => (
                        <Badge key={spec} variant="outline" className="text-xs">
                          {spec}
                        </Badge>
                      ))}
                    </div>

                    <div className="flex items-center justify-between border-t border-border/50 pt-4">
                      <div className="text-sm">
                        <p className="text-muted-foreground">Response time</p>
                        <p className="font-semibold text-foreground">{vendor.responseTime}</p>
                      </div>
                      <Badge className={vendor.availability === "Available" ? "bg-green-500" : vendor.availability === "Limited" ? "bg-yellow-500" : "bg-red-500"}>
                        {vendor.availability}
                      </Badge>
                    </div>

                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        className="flex-1 rounded-full"
                        size="sm"
                        onClick={() => setSelectedVendor(vendor)}
                      >
                        View Profile
                      </Button>
                      <Button
                        className="flex-1 rounded-full"
                        size="sm"
                        onClick={() => {
                          setSelectedVendor(vendor);
                          setShowMessageDialog(true);
                        }}
                      >
                        Contact
                      </Button>
                    </div>
                  </div>
                </GlassCard>
              ))}
            </div>
          )}
        </div>
      </div>

      <Dialog open={!!selectedVendor && !showMessageDialog} onOpenChange={(open) => !open && setSelectedVendor(null)}>
        <DialogContent className="max-w-3xl">
          {selectedVendor && (
            <div className="space-y-6">
              <DialogHeader>
                <div className="flex items-start gap-4">
                  <img
                    src={selectedVendor.avatar}
                    alt={selectedVendor.name}
                    onError={(e) => e.currentTarget.src = "https://placehold.co/80x80/10172A/ffffff?text=V"}
                    className="h-20 w-20 rounded-2xl object-cover"
                  />
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <DialogTitle className="text-2xl">{selectedVendor.name}</DialogTitle>
                      {selectedVendor.verified && (
                        <CheckCircle2 className="h-5 w-5 text-green-400" />
                      )}
                    </div>
                    <DialogDescription className="mt-2">
                      {selectedVendor.description}
                    </DialogDescription>
                  </div>
                </div>
              </DialogHeader>

              <div className="grid gap-4 md:grid-cols-3">
                <GlassCard className="p-4 bg-background/60">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Star className="h-4 w-4 text-yellow-400 fill-yellow-400" />
                    Rating
                  </div>
                  <p className="mt-2 text-2xl font-semibold text-foreground">
                    {selectedVendor.rating.toFixed(1)}
                  </p>
                  <p className="text-sm text-muted-foreground">{selectedVendor.reviews} reviews</p>
                </GlassCard>
                <GlassCard className="p-4 bg-background/60">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Award className="h-4 w-4 text-primary" />
                    Events
                  </div>
                  <p className="mt-2 text-2xl font-semibold text-foreground">
                    {selectedVendor.eventsCompleted}
                  </p>
                  <p className="text-sm text-muted-foreground">Completed</p>
                </GlassCard>
                <GlassCard className="p-4 bg-background/60">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <DollarSign className="h-4 w-4 text-green-400" />
                    Price Range
                  </div>
                  <p className="mt-2 text-2xl font-semibold text-foreground">
                    {selectedVendor.priceRange}
                  </p>
                  <p className="text-sm text-muted-foreground">Per event</p>
                </GlassCard>
              </div>

              <div>
                <h4 className="mb-3 font-semibold text-foreground">Specialties</h4>
                <div className="flex flex-wrap gap-2">
                  {selectedVendor.specialties && selectedVendor.specialties.map(spec => (
                    <Badge key={spec} variant="outline">
                      {spec}
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="flex gap-3">
                <Button
                  className="flex-1 rounded-full"
                  onClick={() => {
                    sendMessage(selectedVendor, "booking", `Booking request for ${selectedVendor.name}`);
                  }}
                >
                  <Calendar className="mr-2 h-4 w-4" /> Request Booking
                </Button>
                <Button
                  variant="outline"
                  className="flex-1 rounded-full"
                  onClick={() => setShowMessageDialog(true)}
                >
                  Send Message
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={showMessageDialog} onOpenChange={(open) => {
        if (!open) {
          setShowMessageDialog(false);
          setMessageContent("");
        }
      }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Send Message to {selectedVendor?.name}</DialogTitle>
            <DialogDescription>
              Enter your message below. The vendor will respond within {selectedVendor?.responseTime}.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            value={messageContent}
            onChange={(e) => setMessageContent(e.target.value)}
            placeholder="Type your message here..."
            rows={5}
          />
          <div className="flex gap-2">
            <Button
              className="flex-1 rounded-full"
              onClick={() => selectedVendor && sendMessage(selectedVendor, "message", messageContent)}
              disabled={!messageContent.trim()}
            >
              Send
            </Button>
            <Button
              variant="outline"
              className="flex-1 rounded-full"
              onClick={() => {
                setShowMessageDialog(false);
                setMessageContent("");
              }}
            >
              Cancel
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default VendorsPage;