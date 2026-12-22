import { Fragment, useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { API_BASE_URL } from "@/config/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  Download,
  FileText,
  Lock,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";

interface ShopAccess {
  shopId: string;
  token: string;
  shop?: {
    _id: string;
    name: string;
    ownerName?: string;
    village?: string;
    district?: string;
    state?: string;
    gstNumber?: string;
  };
}

const getIstToday = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

export default function AuditSalesPage() {
  const { shopId } = useParams<{ shopId: string }>();
  const navigate = useNavigate();

  const [access, setAccess] = useState<ShopAccess | null>(() => {
    try {
      const raw = localStorage.getItem("auditShopAccess");
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || parsed.shopId !== shopId || !parsed.token) return null;
      return parsed;
    } catch {
      return null;
    }
  });

  const todayIst = getIstToday();
  const [fromDate, setFromDate] = useState(`${todayIst.slice(0, 8)}01`);
  const [toDate, setToDate] = useState(todayIst);
  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const loadSales = useCallback(async () => {
    if (!access || !shopId || !fromDate || !toDate) return;
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch(
        `${API_BASE_URL}/audit/shops/${shopId}/sales?fromDate=${encodeURIComponent(fromDate)}&toDate=${encodeURIComponent(toDate)}`,
        { headers: { Authorization: `Bearer ${access.token}` } }
      );
      const body = await response.json().catch(() => ({}));
      if (response.ok && body.success) {
        setData(body.data);
      } else {
        setData(null);
        setError(body.message || "Failed to load sales data");
        if (response.status === 401 || response.status === 403) {
          localStorage.removeItem("auditShopAccess");
          setAccess(null);
        }
      }
    } catch (err) {
      setError("Cannot connect to server. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }, [access, shopId, fromDate, toDate]);

  useEffect(() => {
    if (access) loadSales();
  }, [access, fromDate, toDate, loadSales]);

  const formatDate = (value: string) =>
    new Date(value).toLocaleDateString("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

  const formatCurrency = (value: number) => {
    const num = Number(value || 0);
    const sign = num < 0 ? "-" : "";
    return `${sign}₹${Math.abs(num).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const getPaymentBadge = (status: string) => {
    switch (status) {
      case "PAID":
        return <Badge variant="outline" className="bg-success/10 text-success border-success/20">PAID</Badge>;
      case "PARTIAL":
        return <Badge variant="outline" className="bg-amber-500/10 text-amber-600 border-amber-500/20">PARTIAL</Badge>;
      case "RETURNED":
        return <Badge variant="outline" className="bg-destructive/10 text-destructive border-destructive/20">RETURNED</Badge>;
      default:
        return <Badge variant="outline" className="bg-destructive/10 text-destructive border-destructive/20">UNPAID</Badge>;
    }
  };

  const handleExportCsv = () => {
    const sales = data?.sales || [];
    if (!sales.length) {
      toast.info("No sales to export for this date range.");
      return;
    }

    const header = [
      "Invoice Number",
      "Document Type",
      "Date",
      "Customer",
      "Payment Method",
      "Payment Status",
      "Taxable Value",
      "GST Rate (%)",
      "Supply Type",
      "CGST",
      "SGST",
      "IGST",
      "Total Tax",
      "Total",
      "Amount Paid",
      "Amount Due",
    ];

    const rows = sales.map((sale: any) => [
      sale.invoiceNumber,
      sale.isReturn ? "Sale Return (SR)" : "Invoice",
      new Date(sale.date).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }),
      sale.customerName,
      sale.paymentMethod,
      sale.paymentStatus,
      sale.taxableValue,
      sale.gstRate || 0,
      sale.isInterState ? "Different State" : "Same State",
      sale.cgst || 0,
      sale.sgst || 0,
      sale.igst || 0,
      sale.tax || 0,
      sale.total,
      sale.amountPaid,
      sale.amountDue,
    ]);

    const csv = [header, ...rows]
      .map((row: any[]) => row.map((cell: any) => `"${String(cell ?? "").replace(/"/g, '""')}"`).join(","))
      .join("\n");

    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const safeShopName = (data?.shop?.name || "Shop").replace(/[^a-zA-Z0-9]+/g, "_");
    a.href = url;
    a.download = `GST-Sales-${safeShopName}-${data.fromDate}_to_${data.toDate}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  if (!access) {
    return (
      <Card className="max-w-lg mx-auto mt-10">
        <CardContent className="flex flex-col items-center text-center gap-4 py-10">
          <div className="bg-primary/10 text-primary p-4 rounded-full">
            <Lock className="h-8 w-8" />
          </div>
          <div className="space-y-1">
            <h3 className="text-xl font-bold">Shop Access Required</h3>
            <p className="text-sm text-muted-foreground">
              Enter the shop user ID and password shared by the shop owner to view this shop's sales data.
            </p>
          </div>
          <Button onClick={() => navigate("/audit")}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Go to Registered Shops
          </Button>
        </CardContent>
      </Card>
    );
  }

  const shop = data?.shop || access.shop;
  const summary = data?.summary;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="space-y-1">
          <Button variant="ghost" size="sm" className="-ml-2" onClick={() => navigate("/audit")}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            All Shops
          </Button>
          <h2 className="text-3xl font-bold tracking-tight">{shop?.name || "Shop Sales"}</h2>
          <p className="text-muted-foreground text-sm">
            {[shop?.ownerName, shop?.village, shop?.district, shop?.state].filter(Boolean).join(" · ")}
            {shop?.gstNumber ? ` · GSTIN: ${shop.gstNumber}` : ""}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={loadSales} disabled={isLoading}>
            <RefreshCw className={`mr-2 h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Button size="sm" onClick={handleExportCsv} disabled={!data?.sales?.length}>
            <Download className="mr-2 h-4 w-4" />
            Export CSV
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="p-4 flex flex-col sm:flex-row items-end gap-4">
          <div className="space-y-2 w-full sm:w-auto">
            <Label htmlFor="fromDate">From Date</Label>
            <Input
              id="fromDate"
              type="date"
              value={fromDate}
              max={toDate || undefined}
              onChange={(e) => setFromDate(e.target.value)}
            />
          </div>
          <div className="space-y-2 w-full sm:w-auto">
            <Label htmlFor="toDate">To Date</Label>
            <Input
              id="toDate"
              type="date"
              value={toDate}
              min={fromDate || undefined}
              onChange={(e) => setToDate(e.target.value)}
            />
          </div>
          <p className="text-xs text-muted-foreground sm:ml-auto">
            Read-only access for GST filing. Dates use IST (Asia/Kolkata).
          </p>
        </CardContent>
      </Card>

      {isLoading ? (
        <div className="flex items-center justify-center h-48">
          <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-primary"></div>
        </div>
      ) : error ? (
        <Card>
          <CardContent className="flex flex-col items-center text-center gap-4 py-10">
            <p className="text-destructive font-medium">{error}</p>
            <p className="text-sm text-muted-foreground">
              Access may have expired. Enter the shop user ID and password again to continue.
            </p>
            <Button onClick={() => navigate("/audit")}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Unlock Again
            </Button>
          </CardContent>
        </Card>
      ) : !data ? (
        <Card>
          <CardContent className="flex flex-col items-center text-center gap-2 py-10 text-muted-foreground">
            <FileText className="h-10 w-10 opacity-30" />
            <p className="font-medium">Select a date range to load sales</p>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Invoices</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{summary?.invoiceCount || 0}</div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Taxable Value</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{formatCurrency(summary?.taxableValue || 0)}</div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">CGST</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{formatCurrency(summary?.totalCGST || 0)}</div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">SGST</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{formatCurrency(summary?.totalSGST || 0)}</div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">IGST</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{formatCurrency(summary?.totalIGST || 0)}</div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Discount</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{formatCurrency(summary?.totalDiscount || 0)}</div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Total Sales</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{formatCurrency(summary?.totalSales || 0)}</div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>
                Sales Invoices ({data.fromDate} to {data.toDate})
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {data.sales?.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                  <FileText className="h-10 w-10 mb-3 opacity-30" />
                  <p className="font-medium">No sales found for this date range</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Invoice</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead>Customer</TableHead>
                        <TableHead className="text-center">Items</TableHead>
                        <TableHead className="text-right">Taxable Value</TableHead>
                        <TableHead className="text-right">CGST</TableHead>
                        <TableHead className="text-right">SGST</TableHead>
                        <TableHead className="text-right">IGST</TableHead>
                        <TableHead className="text-right">Total</TableHead>
                        <TableHead>Payment</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data.sales.map((sale: any) => (
                        <Fragment key={sale._id}>
                          <TableRow
                            className="cursor-pointer hover:bg-muted/40"
                            onClick={() => setExpandedId(expandedId === sale._id ? null : sale._id)}
                          >
                            <TableCell className="font-medium">
                              <div className="flex items-center gap-1">
                                {expandedId === sale._id ? (
                                  <ChevronDown className="h-4 w-4 text-muted-foreground" />
                                ) : (
                                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                                )}
                                <span>{sale.invoiceNumber}</span>
                                {sale.isDateBill && (
                                  <Badge variant="secondary" className="ml-1 text-[10px]">DATE BILL</Badge>
                                )}
                                {sale.isReturn && (
                                  <Badge variant="outline" className="ml-1 text-[10px] bg-destructive/10 text-destructive border-destructive/30">SR</Badge>
                                )}
                              </div>
                            </TableCell>
                            <TableCell>{formatDate(sale.date)}</TableCell>
                            <TableCell>{sale.customerName}</TableCell>
                            <TableCell className="text-center">{sale.items?.length || 0}</TableCell>
                            <TableCell className="text-right">{formatCurrency(sale.taxableValue)}</TableCell>
                            <TableCell className="text-right">{formatCurrency(sale.cgst || 0)}</TableCell>
                            <TableCell className="text-right">{formatCurrency(sale.sgst || 0)}</TableCell>
                            <TableCell className="text-right">{formatCurrency(sale.igst || 0)}</TableCell>
                            <TableCell className="text-right font-semibold">{formatCurrency(sale.total)}</TableCell>
                            <TableCell>
                              <div className="flex flex-col items-start gap-1">
                                {getPaymentBadge(sale.paymentStatus)}
                                <span className="text-xs text-muted-foreground">{sale.paymentMethod}</span>
                              </div>
                            </TableCell>
                          </TableRow>
                          {expandedId === sale._id && (
                            <TableRow>
                              <TableCell colSpan={10} className="bg-muted/30">
                                {sale.items?.length ? (
                                  <div className="p-2">
                                    <p className="text-xs font-semibold uppercase text-muted-foreground mb-2">
                                      Item Details
                                    </p>
                                    <Table>
                                      <TableHeader>
                                        <TableRow>
                                          <TableHead>Product</TableHead>
                                          <TableHead className="text-right">Qty</TableHead>
                                          <TableHead className="text-right">Rate</TableHead>
                                          <TableHead className="text-right">Discount</TableHead>
                                          <TableHead className="text-right">Amount</TableHead>
                                        </TableRow>
                                      </TableHeader>
                                      <TableBody>
                                        {sale.items.map((item: any, idx: number) => (
                                          <TableRow key={idx}>
                                            <TableCell>{item.productName}</TableCell>
                                            <TableCell className="text-right">{item.quantity}</TableCell>
                                            <TableCell className="text-right">{formatCurrency(item.unitPrice)}</TableCell>
                                            <TableCell className="text-right">{formatCurrency(item.discount)}</TableCell>
                                            <TableCell className="text-right">{formatCurrency(item.total)}</TableCell>
                                          </TableRow>
                                        ))}
                                      </TableBody>
                                    </Table>
                                  </div>
                                ) : (
                                  <p className="text-sm text-muted-foreground p-2">
                                    No item details recorded for this invoice.
                                  </p>
                                )}
                              </TableCell>
                            </TableRow>
                          )}
                        </Fragment>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
