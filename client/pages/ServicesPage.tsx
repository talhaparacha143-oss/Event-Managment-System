// ServicesPage.tsx (Improved Services Page)
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { collection, getDocs } from "firebase/firestore";
import { firestore } from "@/lib/firebase";
import GlassCard from "@/components/ui/glass-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/use-toast";
import { addDoc, Timestamp } from "firebase/firestore";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Search, Star } from "lucide-react";

const ServicesPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [vendors, setVendors] = useState([]);
  const [filteredVendors, setFilteredVendors] = useState([]);
  const [halls, setHalls] = useState([]);
  const [filteredHalls, setFilteredHalls] = useState([]);
  const [equipment, setEquipment] = useState([]);
  const [filteredEquipment, setFilteredEquipment] = useState([]);
  const [selectedVendor, setSelectedVendor] = useState(null);
  const [selectedHall, setSelectedHall] = useState(null);
  const [selectedEquipment, setSelectedEquipment] = useState(null);
  const [showBookingForm, setShowBookingForm] = useState(false);
  const [bookingDetails, setBookingDetails] = useState({ name: "", contact: "" });
  const [bookingType, setBookingType] = useState("");
  const [bookingId, setBookingId] = useState("");
  const [activeTab, setActiveTab] = useState(searchParams.get("tab") || "vendors");
  const [vendorSearch, setVendorSearch] = useState("");
  const [hallSearch, setHallSearch] = useState("");
  const [equipmentSearch, setEquipmentSearch] = useState("");

  useEffect(() => {
    const fetchServices = async () => {
      const vendorsSnap = await getDocs(collection(firestore, "vendors"));
      const vendorData = vendorsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setVendors(vendorData);
      setFilteredVendors(vendorData);

      const hallsSnap = await getDocs(collection(firestore, "halls"));
      const hallData = hallsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setHalls(hallData);
      setFilteredHalls(hallData);

      const equipmentSnap = await getDocs(collection(firestore, "equipment"));
      const equipmentData = equipmentSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setEquipment(equipmentData);
      setFilteredEquipment(equipmentData);
    };
    fetchServices();
  }, []);

  useEffect(() => {
    setFilteredVendors(
      vendors.filter(v => 
        v.name.toLowerCase().includes(vendorSearch.toLowerCase()) ||
        v.category.toLowerCase().includes(vendorSearch.toLowerCase())
      )
    );
  }, [vendorSearch, vendors]);

  useEffect(() => {
    setFilteredHalls(
      halls.filter(h => 
        h.name.toLowerCase().includes(hallSearch.toLowerCase()) ||
        h.city.toLowerCase().includes(hallSearch.toLowerCase())
      )
    );
  }, [hallSearch, halls]);

  useEffect(() => {
    setFilteredEquipment(
      equipment.filter(e => 
        e.name.toLowerCase().includes(equipmentSearch.toLowerCase()) ||
        e.category.toLowerCase().includes(equipmentSearch.toLowerCase())
      )
    );
  }, [equipmentSearch, equipment]);

  const handleBookService = async () => {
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
    } catch (err) {
      console.error("Booking error →", err);
      toast.error(err?.message ?? "Failed to submit booking.");
    }
  };

  const openBookingForm = (type, id) => {
    setBookingType(type);
    setBookingId(id);
    setShowBookingForm(true);
  };

  const handleTabChange = (value) => {
    setActiveTab(value);
    setSearchParams({ tab: value });
  };

  return (
    <div className="container py-16 min-h-screen">
      <GlassCard className="p-8 mb-8">
        <h1 className="text-4xl font-bold text-center text-foreground">Discover Services</h1>
        <p className="text-center text-muted-foreground mt-4">Find the perfect vendors, halls, and equipment for your events</p>
      </GlassCard>
      
      <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
        <TabsList className="grid w-full grid-cols-3 mb-8">
          <TabsTrigger value="vendors">Vendors</TabsTrigger>
          <TabsTrigger value="halls">Halls</TabsTrigger>
          <TabsTrigger value="equipment">Equipment</TabsTrigger>
        </TabsList>
        <TabsContent value="vendors">
          <div className="relative mb-6">
            <Input 
              placeholder="Search vendors by name or category..." 
              value={vendorSearch}
              onChange={(e) => setVendorSearch(e.target.value)}
              className="pl-10"
            />
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredVendors.length === 0 ? (
              <p className="col-span-3 text-center text-muted-foreground">No vendors found</p>
            ) : (
              filteredVendors.map((vendor) => (
                <GlassCard key={vendor.id} className="p-4 cursor-pointer hover:shadow-glow transition-all" onClick={() => setSelectedVendor(vendor)}>
                  <img src={vendor.avatar || "https://placehold.co/400x300"} alt={vendor.name} className="w-full h-48 object-cover rounded-lg mb-4" />
                  <h4 className="font-semibold text-lg text-foreground">{vendor.name}</h4>
                  <Badge variant="secondary" className="mt-2">{vendor.category}</Badge>
                  <p className="text-sm text-muted-foreground mt-2">Location: {vendor.location}</p>
                  <div className="flex items-center mt-2">
                    <Star className="h-4 w-4 text-yellow-400 mr-1" />
                    <span className="text-sm font-medium">{vendor.rating.toFixed(1)} ({vendor.reviews} reviews)</span>
                  </div>
                  <p className="text-sm text-muted-foreground mt-2">Availability: {vendor.availability}</p>
                  <Button 
                    className="mt-4 w-full rounded-full" 
                    onClick={(e) => { 
                      e.stopPropagation(); 
                      openBookingForm("vendor", vendor.id); 
                    }}
                  >
                    Book Now
                  </Button>
                </GlassCard>
              ))
            )}
          </div>
        </TabsContent>
        <TabsContent value="halls">
          <div className="relative mb-6">
            <Input 
              placeholder="Search halls by name or city..." 
              value={hallSearch}
              onChange={(e) => setHallSearch(e.target.value)}
              className="pl-10"
            />
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredHalls.length === 0 ? (
              <p className="col-span-3 text-center text-muted-foreground">No halls found</p>
            ) : (
              filteredHalls.map((hall) => (
                <GlassCard key={hall.id} className="p-4 cursor-pointer hover:shadow-glow transition-all" onClick={() => setSelectedHall(hall)}>
                  <img src={hall.images[0] || "https://placehold.co/400x300"} alt={hall.name} className="w-full h-48 object-cover rounded-lg mb-4" />
                  <h4 className="font-semibold text-lg text-foreground">{hall.name}</h4>
                  <p className="text-sm text-muted-foreground mt-2">City: {hall.city}</p>
                  <p className="text-sm text-muted-foreground">Capacity: {hall.capacity}</p>
                  <p className="text-sm text-muted-foreground">Price/Hour: PKR {hall.pricePerHour}</p>
                  <div className="flex items-center mt-2">
                    <Star className="h-4 w-4 text-yellow-400 mr-1" />
                    <span className="text-sm font-medium">{hall.rating.toFixed(1)} ({hall.reviews} reviews)</span>
                  </div>
                  <p className="text-sm text-muted-foreground mt-2">Availability: {hall.availability}</p>
                  <Button 
                    className="mt-4 w-full rounded-full" 
                    onClick={(e) => { 
                      e.stopPropagation(); 
                      openBookingForm("hall", hall.id); 
                    }}
                  >
                    Book Now
                  </Button>
                </GlassCard>
              ))
            )}
          </div>
        </TabsContent>
        <TabsContent value="equipment">
          <div className="relative mb-6">
            <Input 
              placeholder="Search equipment by name or category..." 
              value={equipmentSearch}
              onChange={(e) => setEquipmentSearch(e.target.value)}
              className="pl-10"
            />
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredEquipment.length === 0 ? (
              <p className="col-span-3 text-center text-muted-foreground">No equipment found</p>
            ) : (
              filteredEquipment.map((equip) => (
                <GlassCard key={equip.id} className="p-4 cursor-pointer hover:shadow-glow transition-all" onClick={() => setSelectedEquipment(equip)}>
                  <img src={equip.image || "https://placehold.co/400x300"} alt={equip.name} className="w-full h-48 object-cover rounded-lg mb-4" />
                  <h4 className="font-semibold text-lg text-foreground">{equip.name}</h4>
                  <Badge variant="secondary" className="mt-2">{equip.category}</Badge>
                  <p className="text-sm text-muted-foreground mt-2">Price/Day: PKR {equip.pricePerDay}</p>
                  <p className="text-sm text-muted-foreground">Available: {equip.available} / {equip.quantity}</p>
                  <Button 
                    className="mt-4 w-full rounded-full" 
                    onClick={(e) => { 
                      e.stopPropagation(); 
                      openBookingForm("equipment", equip.id); 
                    }}
                  >
                    Book Now
                  </Button>
                </GlassCard>
              ))
            )}
          </div>
        </TabsContent>
      </Tabs>
      <Dialog open={showBookingForm} onOpenChange={setShowBookingForm}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Book Service</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="name">Your Name</Label>
              <Input
                id="name"
                value={bookingDetails.name}
                onChange={(e) => setBookingDetails({ ...bookingDetails, name: e.target.value })}
                placeholder="Enter your full name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="contact">Contact Number</Label>
              <Input
                id="contact"
                value={bookingDetails.contact}
                onChange={(e) => setBookingDetails({ ...bookingDetails, contact: e.target.value })}
                placeholder="Enter your phone number"
              />
            </div>
            <Button onClick={handleBookService} className="w-full">Submit Booking Request</Button>
          </div>
        </DialogContent>
      </Dialog>
      {/* Vendor Details Dialog */}
      <Dialog open={!!selectedVendor} onOpenChange={() => setSelectedVendor(null)}>
        <DialogContent className="sm:max-w-md">
          {selectedVendor && (
            <>
              <DialogHeader>
                <DialogTitle>{selectedVendor.name}</DialogTitle>
              </DialogHeader>
              <img src={selectedVendor.avatar} alt={selectedVendor.name} className="w-full h-48 object-cover rounded-lg mb-4" />
              <div className="space-y-2 text-sm">
                <p><strong>Category:</strong> {selectedVendor.category}</p>
                <p><strong>Location:</strong> {selectedVendor.location}</p>
                <p><strong>Description:</strong> {selectedVendor.description}</p>
                <p><strong>Rating:</strong> {selectedVendor.rating.toFixed(1)} ({selectedVendor.reviews} reviews)</p>
                <p><strong>Availability:</strong> {selectedVendor.availability}</p>
                <p><strong>Response Time:</strong> {selectedVendor.responseTime}</p>
                <p><strong>Price Range:</strong> {selectedVendor.priceRange}</p>
              </div>
              <Button onClick={() => openBookingForm("vendor", selectedVendor.id)} className="w-full mt-4">Book This Vendor</Button>
            </>
          )}
        </DialogContent>
      </Dialog>
      {/* Hall Details Dialog */}
      <Dialog open={!!selectedHall} onOpenChange={() => setSelectedHall(null)}>
        <DialogContent className="sm:max-w-md">
          {selectedHall && (
            <>
              <DialogHeader>
                <DialogTitle>{selectedHall.name}</DialogTitle>
              </DialogHeader>
              <img src={selectedHall.images[0]} alt={selectedHall.name} className="w-full h-48 object-cover rounded-lg mb-4" />
              <div className="space-y-2 text-sm">
                <p><strong>City:</strong> {selectedHall.city}</p>
                <p><strong>Address:</strong> {selectedHall.address}</p>
                <p><strong>Capacity:</strong> {selectedHall.capacity}</p>
                <p><strong>Price per Hour:</strong> PKR {selectedHall.pricePerHour}</p>
                <p><strong>Description:</strong> {selectedHall.description}</p>
                <p><strong>Amenities:</strong> {selectedHall.amenities.join(", ")}</p>
                <p><strong>Availability:</strong> {selectedHall.availability}</p>
                <p><strong>Rating:</strong> {selectedHall.rating.toFixed(1)} ({selectedHall.reviews} reviews)</p>
              </div>
              <Button onClick={() => openBookingForm("hall", selectedHall.id)} className="w-full mt-4">Book This Hall</Button>
            </>
          )}
        </DialogContent>
      </Dialog>
      {/* Equipment Details Dialog */}
      <Dialog open={!!selectedEquipment} onOpenChange={() => setSelectedEquipment(null)}>
        <DialogContent className="sm:max-w-md">
          {selectedEquipment && (
            <>
              <DialogHeader>
                <DialogTitle>{selectedEquipment.name}</DialogTitle>
              </DialogHeader>
              <img src={selectedEquipment.image} alt={selectedEquipment.name} className="w-full h-48 object-cover rounded-lg mb-4" />
              <div className="space-y-2 text-sm">
                <p><strong>Category:</strong> {selectedEquipment.category}</p>
                <p><strong>Price per Day:</strong> PKR {selectedEquipment.pricePerDay}</p>
                <p><strong>Available:</strong> {selectedEquipment.available} / {selectedEquipment.quantity}</p>
                <p><strong>Description:</strong> {selectedEquipment.description}</p>
              </div>
              <Button onClick={() => openBookingForm("equipment", selectedEquipment.id)} className="w-full mt-4">Book This Equipment</Button>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ServicesPage;