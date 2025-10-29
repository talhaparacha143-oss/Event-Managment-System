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