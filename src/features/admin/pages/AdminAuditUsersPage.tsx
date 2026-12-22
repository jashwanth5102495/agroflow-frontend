import { useState, useEffect } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Search,
  RefreshCw,
  Plus,
  KeyRound,
  Eye,
  EyeOff,
  UserCheck,
  UserX,
} from "lucide-react";
import { toast } from "sonner";
import { API_BASE_URL } from "@/config/api";

interface AuditUser {
  _id: string;
  name: string;
  phone: string;
  email?: string;
  status: "ACTIVE" | "INACTIVE";
  lastLoginAt?: string;
  createdAt?: string;
}

const getHeaders = (): Record<string, string> => {
  const token = localStorage.getItem("token");
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (token) headers["Authorization"] = `Bearer ${token}`;
  return headers;
};

const formatDate = (value?: string) => {
  if (!value) return "Never";
  return new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

export default function AdminAuditUsersPage() {
  const [users, setUsers] = useState<AuditUser[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  // Create audit account states
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  // Reset password states
  const [userToReset, setUserToReset] = useState<AuditUser | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [showResetPassword, setShowResetPassword] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);
  const [isResetting, setIsResetting] = useState(false);

  // Status toggle
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const fetchAuditUsers = async () => {
    setIsLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/admin/audit-users`, {
        headers: getHeaders(),
      });
      const data = await response.json().catch(() => ({}));
      if (response.ok && data.success) {
        setUsers(data.data || []);
      } else {
        toast.error(data.message || "Failed to fetch audit accounts");
      }
    } catch (err) {
      toast.error("Cannot connect to server. Please ensure the backend is running.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAuditUsers();
  }, []);

  const openCreateDialog = () => {
    setName("");
    setPhone("");
    setEmail("");
    setPassword("");
    setShowPassword(false);
    setCreateError(null);
    setIsCreateOpen(true);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPhone = phone.trim();
    const cleanName = name.trim();

    if (cleanName.length < 2) {
      setCreateError("Enter the auditor's name.");
      return;
    }
    if (cleanPhone.length < 10) {
      setCreateError("Phone number must be at least 10 digits.");
      return;
    }
    if (password.length < 6) {
      setCreateError("Password must be at least 6 characters.");
      return;
    }

    setIsCreating(true);
    setCreateError(null);
    try {
      const response = await fetch(`${API_BASE_URL}/admin/audit-users`, {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify({
          name: cleanName,
          phone: cleanPhone,
          email: email.trim() || undefined,
          password,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (response.ok && data.success) {
        toast.success("Audit account created. Share the phone number and password with the auditor.");
        setIsCreateOpen(false);
        fetchAuditUsers();
      } else {
        setCreateError(data.message || "Failed to create audit account");
      }
    } catch (err) {
      setCreateError("Cannot connect to server. Please try again.");
    } finally {
      setIsCreating(false);
    }
  };

  const openResetDialog = (user: AuditUser) => {
    setUserToReset(user);
    setNewPassword("");
    setShowResetPassword(false);
    setResetError(null);
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userToReset) return;
    if (newPassword.trim().length < 6) {
      setResetError("Password must be at least 6 characters.");
      return;
    }

    setIsResetting(true);
    setResetError(null);
    try {
      const response = await fetch(`${API_BASE_URL}/admin/audit-users/${userToReset._id}/password`, {
        method: "PUT",
        headers: getHeaders(),
        body: JSON.stringify({ password: newPassword.trim() }),
      });
      const data = await response.json().catch(() => ({}));
      if (response.ok && data.success) {
        toast.success(`Password updated for ${userToReset.name}. Share the new password with the auditor.`);
        setUserToReset(null);
      } else {
        setResetError(data.message || "Failed to update password");
      }
    } catch (err) {
      setResetError("Cannot connect to server. Please try again.");
    } finally {
      setIsResetting(false);
    }
  };

  const handleToggleStatus = async (user: AuditUser) => {
    const nextStatus = user.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
    setTogglingId(user._id);
    try {
      const response = await fetch(`${API_BASE_URL}/admin/audit-users/${user._id}/status`, {
        method: "PUT",
        headers: getHeaders(),
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await response.json().catch(() => ({}));
      if (response.ok && data.success) {
        toast.success(`Audit account ${nextStatus === "ACTIVE" ? "enabled" : "disabled"} for ${user.name}`);
        setUsers((prev) =>
          prev.map((item) => (item._id === user._id ? { ...item, status: nextStatus } : item))
        );
      } else {
        toast.error(data.message || "Failed to update audit account");
      }
    } catch (err) {
      toast.error("Cannot connect to server. Please try again.");
    } finally {
      setTogglingId(null);
    }
  };

  const filteredUsers = users.filter((user) => {
    const term = searchTerm.toLowerCase();
    return (
      user.name?.toLowerCase().includes(term) ||
      user.phone?.includes(searchTerm.trim()) ||
      (user.email || "").toLowerCase().includes(term)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Audit Accounts</h2>
          <p className="text-muted-foreground">
            Create login profiles for auditors and share the credentials. Auditors can only see sales data for shops they unlock with the shop owner's credentials.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={fetchAuditUsers} disabled={isLoading}>
            <RefreshCw className="mr-2 h-4 w-4" /> Refresh
          </Button>
          <Button size="sm" className="gradient-btn shadow-md" onClick={openCreateDialog}>
            <Plus className="mr-2 h-4 w-4" /> Add Audit Account
          </Button>
        </div>
      </div>

      <div className="bg-card rounded-lg border shadow-sm">
        <div className="p-4 flex flex-col sm:flex-row gap-4 justify-between border-b">
          <div className="relative w-full sm:w-80">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by name, phone, email..."
              className="pl-9 bg-muted/50"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span>{users.length} audit accounts</span>
          </div>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center h-48">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary"></div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Last Login</TableHead>
                  <TableHead>Created On</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredUsers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                      {users.length === 0
                        ? "No audit accounts yet. Click Add Audit Account to create one."
                        : "No audit accounts match your search."}
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredUsers.map((user) => (
                    <TableRow key={user._id}>
                      <TableCell className="font-medium text-foreground">{user.name}</TableCell>
                      <TableCell>{user.phone}</TableCell>
                      <TableCell>{user.email || "-"}</TableCell>
                      <TableCell>
                        {user.status === "ACTIVE" ? (
                          <Badge variant="outline" className="bg-success/10 text-success border-success/20">ACTIVE</Badge>
                        ) : (
                          <Badge variant="outline" className="bg-muted text-muted-foreground border-muted">INACTIVE</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-muted-foreground">{formatDate(user.lastLoginAt)}</TableCell>
                      <TableCell className="text-muted-foreground">{formatDate(user.createdAt)}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openResetDialog(user)}
                            title="Reset Password"
                            className="text-amber-600 hover:text-amber-700 hover:bg-amber-50"
                          >
                            <KeyRound className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleToggleStatus(user)}
                            disabled={togglingId === user._id}
                            title={user.status === "ACTIVE" ? "Disable Account" : "Enable Account"}
                            className={
                              user.status === "ACTIVE"
                                ? "text-destructive hover:bg-destructive/10 hover:text-destructive"
                                : "text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700"
                            }
                          >
                            {user.status === "ACTIVE" ? (
                              <UserX className="h-4 w-4" />
                            ) : (
                              <UserCheck className="h-4 w-4" />
                            )}
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        )}

        <div className="p-4 border-t flex items-center justify-between text-sm text-muted-foreground">
          <div>Showing {filteredUsers.length} of {users.length} audit accounts</div>
        </div>
      </div>

      {/* Create Audit Account Dialog */}
      <Dialog open={isCreateOpen} onOpenChange={(open) => !open && !isCreating && setIsCreateOpen(false)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <UserCheck className="h-5 w-5 text-primary" />
              Add Audit Account
            </DialogTitle>
            <DialogDescription>
              Create a login profile for the auditor. Share the phone number and password with them after saving.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreate} className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="auditName">Auditor Name</Label>
              <Input
                id="auditName"
                placeholder="e.g. CA Ramesh"
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={isCreating}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="auditPhone">Login Phone Number</Label>
              <Input
                id="auditPhone"
                type="tel"
                placeholder="e.g. 9876543210"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                disabled={isCreating}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="auditEmail">Email (Optional)</Label>
              <Input
                id="auditEmail"
                type="email"
                placeholder="auditor@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isCreating}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="auditPassword">Login Password</Label>
              <div className="relative">
                <Input
                  id="auditPassword"
                  type={showPassword ? "text" : "password"}
                  placeholder="At least 6 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={isCreating}
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  title={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {createError && (
              <p className="text-sm font-medium text-destructive">{createError}</p>
            )}

            <DialogFooter className="mt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsCreateOpen(false)}
                disabled={isCreating}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isCreating}>
                {isCreating ? "Creating..." : "Create Audit Account"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Reset Password Dialog */}
      <Dialog open={!!userToReset} onOpenChange={(open) => !open && !isResetting && setUserToReset(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <KeyRound className="h-5 w-5 text-amber-600" />
              Reset Audit Password
            </DialogTitle>
            <DialogDescription>
              Set a new login password for {userToReset?.name} ({userToReset?.phone}).
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleResetPassword} className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="resetAuditPassword">New Password</Label>
              <div className="relative">
                <Input
                  id="resetAuditPassword"
                  type={showResetPassword ? "text" : "password"}
                  placeholder="At least 6 characters"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  disabled={isResetting}
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowResetPassword((prev) => !prev)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  title={showResetPassword ? "Hide password" : "Show password"}
                >
                  {showResetPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {resetError && (
              <p className="text-sm font-medium text-destructive">{resetError}</p>
            )}

            <DialogFooter className="mt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setUserToReset(null)}
                disabled={isResetting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isResetting}>
                {isResetting ? "Updating..." : "Update Password"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
