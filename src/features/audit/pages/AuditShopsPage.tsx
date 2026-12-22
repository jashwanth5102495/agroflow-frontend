import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { API_BASE_URL } from "@/config/api";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Search, RefreshCw, Store, KeyRound, MapPin, FileText } from "lucide-react";
import { toast } from "sonner";

interface AuditShop {
  _id: string;
  name: string;
  ownerName?: string;
  village?: string;
  district?: string;
  state?: string;
  gstNumber?: string;
  status?: string;
  createdAt?: string;
}

export default function AuditShopsPage() {
  const navigate = useNavigate();
  const [shops, setShops] = useState<AuditShop[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  const [selectedShop, setSelectedShop] = useState<AuditShop | null>(null);
  const [shopUserId, setShopUserId] = useState("");
  const [shopPassword, setShopPassword] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);

  const fetchShops = async () => {
    setIsLoading(true);
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_BASE_URL}/audit/shops`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await response.json().catch(() => ({}));
      if (response.ok && data.success) {
        setShops(data.data || []);
      } else {
        toast.error(data.message || "Failed to fetch shops");
      }
    } catch (err) {
      toast.error("Cannot connect to server. Please ensure the backend is running.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchShops();
  }, []);

  const openUnlockDialog = (shop: AuditShop) => {
    setSelectedShop(shop);
    setShopUserId("");
    setShopPassword("");
    setVerifyError(null);
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedShop) return;

    if (!shopUserId.trim() || !shopPassword) {
      setVerifyError("Enter the shop user ID and password shared by the shop owner.");
      return;
    }

    setIsVerifying(true);
    setVerifyError(null);

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_BASE_URL}/audit/shops/${selectedShop._id}/verify`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ shopUserId: shopUserId.trim(), password: shopPassword }),
      });
      const data = await response.json().catch(() => ({}));

      if (response.ok && data.success) {
        localStorage.setItem(
          "auditShopAccess",
          JSON.stringify({
            shopId: selectedShop._id,
            token: data.data.token,
            shop: data.data.shop,
          })
        );
        toast.success(`Access granted for ${selectedShop.name}`);
        const targetShopId = selectedShop._id;
        setSelectedShop(null);
        navigate(`/audit/shops/${targetShopId}`);
      } else {
        setVerifyError(data.message || "Invalid shop user ID or password.");
      }
    } catch (err) {
      setVerifyError("Cannot connect to server. Please try again.");
    } finally {
      setIsVerifying(false);
    }
  };

  const filteredShops = shops.filter((shop) => {
    const term = searchTerm.toLowerCase();
    return (
      shop.name?.toLowerCase().includes(term) ||
      shop.ownerName?.toLowerCase().includes(term) ||
      shop.district?.toLowerCase().includes(term) ||
      (shop.gstNumber || "").toLowerCase().includes(term)
    );
  });

  const getStatusBadge = (status?: string) => {
    switch (status) {
      case "ACTIVE":
        return <Badge variant="outline" className="bg-success/10 text-success border-success/20">ACTIVE</Badge>;
      case "SUSPENDED":
        return <Badge variant="outline" className="bg-destructive/10 text-destructive border-destructive/20">SUSPENDED</Badge>;
      default:
        return <Badge variant="outline">{status || "INACTIVE"}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Registered Shops</h2>
          <p className="text-muted-foreground">
            Select a shop and enter the shop user ID and password shared by the shop owner to view sales data.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={fetchShops} disabled={isLoading}>
          <RefreshCw className="mr-2 h-4 w-4" /> Refresh
        </Button>
      </div>

      <div className="bg-card rounded-lg border shadow-sm p-4 flex flex-col sm:flex-row gap-4 justify-between items-center">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by shop, owner, district, GST..."
            className="pl-9 bg-muted/50"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Store className="h-4 w-4" />
          <span>{shops.length} total shops</span>
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center h-48">
          <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary"></div>
        </div>
      ) : filteredShops.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-muted-foreground">
            <Store className="h-10 w-10 mb-3 opacity-30" />
            <p className="font-medium">No shops found</p>
            <p className="text-sm">Try a different search or refresh the list.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredShops.map((shop) => (
            <Card key={shop._id} className="flex flex-col">
              <CardContent className="p-5 flex flex-col gap-3 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-lg font-semibold text-foreground">{shop.name}</h3>
                    <p className="text-sm text-muted-foreground">{shop.ownerName || "Shop Owner"}</p>
                  </div>
                  {getStatusBadge(shop.status)}
                </div>

                <div className="flex items-start gap-2 text-sm text-muted-foreground">
                  <MapPin className="h-4 w-4 mt-0.5 flex-shrink-0" />
                  <span>
                    {[shop.village, shop.district, shop.state].filter(Boolean).join(", ") || "Location not set"}
                  </span>
                </div>

                <div className="text-sm text-muted-foreground">
                  <span className="font-medium text-foreground">GSTIN:</span>{" "}
                  {shop.gstNumber || "Not provided"}
                </div>

                <Button className="mt-auto w-full" onClick={() => openUnlockDialog(shop)}>
                  <FileText className="mr-2 h-4 w-4" />
                  View Sales Data
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={!!selectedShop} onOpenChange={(open) => !open && setSelectedShop(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <KeyRound className="h-5 w-5 text-primary" />
              Unlock Sales Data
            </DialogTitle>
            <DialogDescription>
              Enter the user ID and password for{" "}
              <span className="font-semibold text-foreground">{selectedShop?.name}</span>. Ask the shop owner to share these with you.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleVerify} className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="shopUserId">Shop User ID (Phone or Email)</Label>
              <Input
                id="shopUserId"
                placeholder="e.g. 9845320581"
                autoComplete="off"
                value={shopUserId}
                onChange={(e) => setShopUserId(e.target.value)}
                disabled={isVerifying}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="auditShopPassword">Shop Password</Label>
              <Input
                id="auditShopPassword"
                type="password"
                autoComplete="off"
                value={shopPassword}
                onChange={(e) => setShopPassword(e.target.value)}
                disabled={isVerifying}
              />
            </div>

            {verifyError && (
              <p className="text-sm font-medium text-destructive">{verifyError}</p>
            )}

            <p className="text-xs text-muted-foreground">
              Access is read-only and stays valid for 8 hours for this shop only.
            </p>

            <DialogFooter className="mt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setSelectedShop(null)}
                disabled={isVerifying}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isVerifying}>
                {isVerifying ? "Verifying..." : "Unlock Sales"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
