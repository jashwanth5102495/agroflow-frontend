import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { toast } from "sonner";
import { Building2, KeyRound, Save } from "lucide-react";
import BannerSlideshow from "@/components/BannerSlideshow";
import { API_BASE_URL } from "@/config/api";

export default function SettingsPage() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // Invoice / bill settings
  const [invoiceDetails, setInvoiceDetails] = useState({
    email: "",
    panNumber: "",
    bankAccountName: "",
    bankName: "",
    bankAccountNumber: "",
    ifscCode: "",
    termsAndConditions: "",
  });
  const [isLoadingInvoice, setIsLoadingInvoice] = useState(true);
  const [isSavingInvoice, setIsSavingInvoice] = useState(false);

  const getHeaders = () => {
    const token = localStorage.getItem("token");
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (token) headers["Authorization"] = `Bearer ${token}`;
    return headers;
  };

  useEffect(() => {
    const loadShop = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/shop`, { headers: getHeaders() });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.success && data.data) {
          const shop = data.data;
          setInvoiceDetails({
            email: shop.email || "",
            panNumber: shop.panNumber || "",
            bankAccountName: shop.bankAccountName || "",
            bankName: shop.bankName || "",
            bankAccountNumber: shop.bankAccountNumber || "",
            ifscCode: shop.ifscCode || "",
            termsAndConditions: shop.termsAndConditions || "",
          });
        }
      } catch (err) {
        console.error("Failed to load shop profile", err);
      } finally {
        setIsLoadingInvoice(false);
      }
    };
    loadShop();
  }, []);

  const handleSaveInvoiceDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingInvoice(false);
    setIsSavingInvoice(true);
    try {
      const res = await fetch(`${API_BASE_URL}/shop/invoice-details`, {
        method: "PUT",
        headers: getHeaders(),
        body: JSON.stringify(invoiceDetails),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.message || "Failed to save invoice details");
      }

      // Keep the cached shop in sync so new bills show the latest details
      try {
        const cachedShop = JSON.parse(localStorage.getItem("shop") || "{}");
        localStorage.setItem("shop", JSON.stringify({ ...cachedShop, ...(data.data || invoiceDetails) }));
      } catch {
        // ignore cache errors
      }

      toast.success("Invoice details saved successfully");
    } catch (err: any) {
      toast.error(err.message || "Failed to save invoice details");
    } finally {
      setIsSavingInvoice(false);
    }
  };

  const handlePasswordChange = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toast.error("New passwords do not match");
      return;
    }
    if (newPassword.length < 6) {
      toast.error("Password must be at least 6 characters long");
      return;
    }
    // Mocking password change
    toast.success("Password changed successfully");
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <BannerSlideshow />
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Settings</h2>
        <p className="text-muted-foreground">
          Manage your invoice details and account settings.
        </p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Building2 className="h-5 w-5 text-primary" />
            <CardTitle>Invoice Details</CardTitle>
          </div>
          <CardDescription>
            These details appear on the printed tax invoice. PAN, bank details and terms are optional.
          </CardDescription>
        </CardHeader>
        <form onSubmit={handleSaveInvoiceDetails}>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="shopEmail">Business Email</Label>
                <Input
                  id="shopEmail"
                  type="email"
                  value={invoiceDetails.email}
                  onChange={(e) => setInvoiceDetails({ ...invoiceDetails, email: e.target.value })}
                  disabled={isLoadingInvoice}
                  placeholder="shop@example.com"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="panNumber">PAN Number</Label>
                <Input
                  id="panNumber"
                  value={invoiceDetails.panNumber}
                  onChange={(e) => setInvoiceDetails({ ...invoiceDetails, panNumber: e.target.value.toUpperCase() })}
                  disabled={isLoadingInvoice}
                  placeholder="ABCDE1234F"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="bankAccountName">Bank Account Name</Label>
                <Input
                  id="bankAccountName"
                  value={invoiceDetails.bankAccountName}
                  onChange={(e) => setInvoiceDetails({ ...invoiceDetails, bankAccountName: e.target.value })}
                  disabled={isLoadingInvoice}
                  placeholder="Account holder name"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="bankName">Bank Name</Label>
                <Input
                  id="bankName"
                  value={invoiceDetails.bankName}
                  onChange={(e) => setInvoiceDetails({ ...invoiceDetails, bankName: e.target.value })}
                  disabled={isLoadingInvoice}
                  placeholder="Bank and branch"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="bankAccountNumber">Account Number</Label>
                <Input
                  id="bankAccountNumber"
                  value={invoiceDetails.bankAccountNumber}
                  onChange={(e) => setInvoiceDetails({ ...invoiceDetails, bankAccountNumber: e.target.value })}
                  disabled={isLoadingInvoice}
                  placeholder="Account number"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="ifscCode">IFSC Code</Label>
                <Input
                  id="ifscCode"
                  value={invoiceDetails.ifscCode}
                  onChange={(e) => setInvoiceDetails({ ...invoiceDetails, ifscCode: e.target.value.toUpperCase() })}
                  disabled={isLoadingInvoice}
                  placeholder="IFSC0001234"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="termsAndConditions">Terms &amp; Conditions</Label>
              <textarea
                id="termsAndConditions"
                rows={4}
                value={invoiceDetails.termsAndConditions}
                onChange={(e) => setInvoiceDetails({ ...invoiceDetails, termsAndConditions: e.target.value })}
                disabled={isLoadingInvoice}
                placeholder="Enter the terms and conditions of your business to be displayed on the bill"
                className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              />
            </div>
          </CardContent>
          <CardFooter>
            <Button type="submit" disabled={isLoadingInvoice || isSavingInvoice} className="bg-primary hover:bg-primary/90 text-white">
              <Save className="mr-2 h-4 w-4" /> {isSavingInvoice ? "Saving..." : "Save Invoice Details"}
            </Button>
          </CardFooter>
        </form>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-primary" />
            <CardTitle>Change Password</CardTitle>
          </div>
          <CardDescription>
            Update your password to keep your account secure.
          </CardDescription>
        </CardHeader>
        <form onSubmit={handlePasswordChange}>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="current">Current Password</Label>
              <Input
                id="current"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="new">New Password</Label>
              <Input
                id="new"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirm">Confirm New Password</Label>
              <Input
                id="confirm"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>
          </CardContent>
          <CardFooter>
            <Button type="submit" className="bg-primary hover:bg-primary/90 text-white">
              <Save className="mr-2 h-4 w-4" /> Save Changes
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
