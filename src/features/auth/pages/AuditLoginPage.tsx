import { useState, useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { API_BASE_URL } from "@/config/api";

export default function AuditLoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (searchParams.get("expired") === "true") {
      toast.error("Your session has expired. Please log in again to continue.");
    }
  }, [searchParams]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    const cleanPhone = phone.trim();
    if (!cleanPhone) {
      toast.error("Please enter your phone number");
      return;
    }

    if (cleanPhone.length < 10) {
      toast.error("Phone number must be at least 10 digits");
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/auth/audit-login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: cleanPhone, password }),
      });

      let data: any = {};
      try {
        data = await response.json();
      } catch (jsonErr) {
        // Response wasn't valid JSON
      }

      if (response.ok && data.success) {
        localStorage.setItem("token", data.data.token);
        localStorage.setItem("user", JSON.stringify(data.data.user));
        localStorage.setItem("shop", JSON.stringify(data.data.shop || null));
        localStorage.removeItem("auditShopAccess");
        toast.success("Successfully logged in");

        const role = data.data.user?.role;
        if (role === "AUDIT") {
          navigate("/audit");
        } else if (role === "ADMIN") {
          navigate("/admin");
        } else {
          const targetShopId = data.data.shop?._id || data.data.user?.shopId;
          if (targetShopId) {
            navigate(`/shop/${targetShopId}`);
          } else {
            navigate("/shop");
          }
        }
      } else {
        toast.error(data.message || `Login failed (${response.status})`);
      }
    } catch (err) {
      toast.error("Cannot connect to server. Please ensure the backend is running.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col space-y-8">
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-foreground">
          Audit Login
        </h2>
        <p className="text-sm text-muted-foreground mt-2">
          Log in to see registered shops and view their sales data for GST filing.
        </p>
      </div>

      <form className="space-y-6" onSubmit={handleLogin}>
        <div className="space-y-2">
          <Label htmlFor="phone">Phone Number</Label>
          <Input
            id="phone"
            type="tel"
            placeholder="e.g. 9876543210"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        <Button type="submit" className="w-full gradient-btn shadow-md py-6 text-lg" disabled={isLoading}>
          {isLoading ? "Logging in..." : "Login as Audit"}
        </Button>
      </form>

      <p className="text-center text-sm text-muted-foreground">
        Audit accounts are created by the platform admin. Ask the admin for your credentials.
      </p>

      <p className="text-center text-sm text-muted-foreground">
        Are you an owner?{" "}
        <Link to="/auth/login" className="font-semibold text-primary hover:underline">
          Login as Owner
        </Link>
      </p>
    </div>
  );
}
