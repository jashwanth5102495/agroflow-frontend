import { useState, useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { API_BASE_URL } from "@/config/api";

export default function OwnerLoginPage() {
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
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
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
          Welcome Back
        </h2>
        <p className="text-sm text-muted-foreground mt-2">
          Enter your credentials to access your account.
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
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
            <Link to="/auth/forgot-password" className="text-sm font-medium text-primary hover:underline">
              Forgot Password?
            </Link>
          </div>
          <Input
            id="password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        <div className="flex items-center space-x-2">
          <input type="checkbox" id="remember" className="rounded border-gray-300 text-primary shadow-sm focus:border-primary focus:ring focus:ring-primary focus:ring-opacity-50" />
          <Label htmlFor="remember" className="text-sm font-normal">Remember me</Label>
        </div>

        <Button type="submit" className="w-full gradient-btn shadow-md py-6 text-lg" disabled={isLoading}>
          {isLoading ? "Logging in..." : "Log In"}
        </Button>
      </form>

      <p className="text-center text-sm text-muted-foreground">
        Don't have an account?{" "}
        <Link to="/auth/register" className="font-semibold text-primary hover:underline">
          Register your shop
        </Link>
      </p>

      <p className="text-center text-sm text-muted-foreground">
        Are you an auditor?{" "}
        <Link to="/auth/audit-login" className="font-semibold text-primary hover:underline">
          Login as Audit
        </Link>
      </p>
    </div>
  );
}
