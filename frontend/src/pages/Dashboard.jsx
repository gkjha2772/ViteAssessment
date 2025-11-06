import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { getDashboardData } from "../api";
import SummaryCard from "../components/SummaryCard";
import SalesChart from "../components/SalesChart";
import TransactionsTable from "../components/TransactionsTable";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { DollarSign, ShoppingCart, Package, LogOut } from "lucide-react";

const Dashboard = () => {
  const [dashboardData, setDashboardData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    const token = localStorage.getItem("authToken");

    if (!token) {
      navigate("/");
      return;
    }

    fetchDashboardData(token);
  }, [navigate]);

  // compute display-friendly totals: if backend returns zeros but table has seeded/example rows,
  // derive totals from the table so the UI doesn't show "0" when example data exists.
  const computed = useMemo(() => {
    if (!dashboardData)
      return {
        totalSales: 0,
        totalOrders: 0,
        inventoryCount: 0,
      };

    const table = Array.isArray(dashboardData.table) ? dashboardData.table : [];

    // prefer backend summary when it's > 0, otherwise derive from table
    let totalSales =
      (dashboardData.summary && Number(dashboardData.summary.total_sales)) || 0;
    if (totalSales === 0 && table.length > 0) {
      totalSales = table.reduce((s, r) => s + (Number(r.amount) || 0), 0);
    }

    let totalOrders =
      (dashboardData.summary && Number(dashboardData.summary.total_orders)) ||
      0;
    if ((totalOrders === 0 || Number.isNaN(totalOrders)) && table.length > 0) {
      totalOrders = table.length;
    }

    let inventoryCount =
      (dashboardData.summary &&
        Number(dashboardData.summary.inventory_count)) ||
      0;

    return { totalSales, totalOrders, inventoryCount };
  }, [dashboardData]);

  const fmtCurrency = (value) => {
    try {
      return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: 0,
      }).format(value);
    } catch (e) {
      return `$${Number(value || 0).toLocaleString()}`;
    }
  };

  // Sanitize or reconstruct chart data: if backend returns all-zero values but
  // the table contains example rows, derive monthly sums from the table so
  // the chart isn't blank.
  const chart = useMemo(() => {
    const labels = Array.isArray(dashboardData?.chart?.labels)
      ? dashboardData.chart.labels
      : [];
    const rawVals = Array.isArray(dashboardData?.chart?.values)
      ? dashboardData.chart.values.map((v) => Number(v) || 0)
      : [];

    const table = Array.isArray(dashboardData?.table)
      ? dashboardData.table
      : [];

    const allZero = rawVals.length > 0 && rawVals.every((v) => v === 0);

    if (!labels.length) {
      // no labels from backend, try to build from table months (last 6 months)
      if (table.length === 0) return { labels: ["No data"], values: [0] };
      // derive month labels from table dates (unique months, sorted)
      const months = new Set();
      const monthNames = [
        "Jan",
        "Feb",
        "Mar",
        "Apr",
        "May",
        "Jun",
        "Jul",
        "Aug",
        "Sep",
        "Oct",
        "Nov",
        "Dec",
      ];
      table.forEach((r) => {
        try {
          const d = new Date(r.date);
          months.add(monthNames[d.getMonth()]);
        } catch (e) {}
      });
      const lbls = Array.from(months);
      const vals = lbls.map((lbl) =>
        table.reduce((s, r) => {
          try {
            const d = new Date(r.date);
            const mn = monthNames[d.getMonth()];
            return s + (mn === lbl ? Number(r.amount) || 0 : 0);
          } catch (e) {
            return s;
          }
        }, 0)
      );
      return {
        labels: lbls.length ? lbls : ["No data"],
        values: vals.length ? vals : [0],
      };
    }

    if (allZero && table.length > 0) {
      // Build labels/values directly from table dates so we show actual transaction months
      const monthNames = [
        "Jan",
        "Feb",
        "Mar",
        "Apr",
        "May",
        "Jun",
        "Jul",
        "Aug",
        "Sep",
        "Oct",
        "Nov",
        "Dec",
      ];
      // sum amounts by year-month key to keep chronological order
      const sums = {};
      table.forEach((r) => {
        try {
          const d = new Date(r.date);
          const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
            2,
            "0"
          )}`;
          sums[key] = (sums[key] || 0) + (Number(r.amount) || 0);
        } catch (e) {
          // ignore parse errors
        }
      });
      const keys = Object.keys(sums).sort();
      const lbls = keys.map((k) => {
        const parts = k.split("-");
        const m = Number(parts[1]) - 1;
        return monthNames[m] || k;
      });
      const vals = keys.map((k) => sums[k]);
      return {
        labels: lbls.length ? lbls : ["No data"],
        values: vals.length ? vals : [0],
      };
    }

    // otherwise return sanitized labels/values, padding if necessary
    const vals = rawVals.slice();
    if (labels.length > vals.length) {
      vals.push(...Array(labels.length - vals.length).fill(0));
    }
    return {
      labels: labels.length ? labels : ["No data"],
      values: vals.length ? vals : [0],
    };
  }, [dashboardData]);

  const fetchDashboardData = async (token) => {
    try {
      const data = await getDashboardData(token);
      setDashboardData(data);
    } catch (error) {
      if (error.message === "Unauthorized") {
        toast({
          variant: "destructive",
          title: "Session Expired",
          description: "Please login again",
        });
        localStorage.removeItem("authToken");
        navigate("/");
      } else {
        toast({
          variant: "destructive",
          title: "Error",
          description: "Failed to fetch dashboard data",
        });
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("authToken");
    toast({
      title: "Logged Out",
      description: "You have been successfully logged out",
    });
    navigate("/");
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-muted-foreground">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-foreground">
              ERP Dashboard
            </h1>
            <p className="text-sm text-muted-foreground">
              Vite Knowledge Pvt. Ltd.
            </p>
          </div>
          <Button onClick={handleLogout} variant="outline">
            <LogOut className="h-4 w-4 mr-2" />
            Logout
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {dashboardData && (
          <div className="space-y-8">
            {/* Summary Cards */}
            <div className="grid gap-6 grid-cols-1 sm:grid-cols-2 md:grid-cols-3">
              <SummaryCard
                title="Total Sales"
                value={fmtCurrency(computed.totalSales)}
                icon={DollarSign}
                trend="Total revenue generated"
              />
              <SummaryCard
                title="Total Orders"
                value={computed.totalOrders.toLocaleString()}
                icon={ShoppingCart}
                trend="Orders processed"
              />
              <SummaryCard
                title="Inventory Count"
                value={computed.inventoryCount.toLocaleString()}
                icon={Package}
                trend="Items in stock"
              />
            </div>

            {/* Ensure chart data is numeric and aligned with labels */}
            {/* sanitize labels/values so Recharts always receives numbers */}
            {/* compute sanitized chart data */}

            {/* Chart */}
            <SalesChart labels={chart.labels} values={chart.values} />

            {/* Table */}
            <TransactionsTable data={dashboardData.table} />
          </div>
        )}
      </main>
    </div>
  );
};

export default Dashboard;
