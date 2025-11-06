import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

const SalesChart = ({ labels = [], values = [] }) => {
  // sanitize inputs
  const lbls = Array.isArray(labels) ? labels : [];
  const valsRaw = Array.isArray(values) ? values : [];
  const vals = valsRaw.map((v) => Number(v) || 0);

  // pad values to labels length
  if (lbls.length > vals.length) {
    vals.push(...Array(lbls.length - vals.length).fill(0));
  }

  const chartData = lbls.map((label, index) => ({
    name: label,
    sales: Number(vals[index]) || 0,
  }));

  const total = chartData.reduce((s, r) => s + (Number(r.sales) || 0), 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Monthly Sales Overview</CardTitle>
      </CardHeader>
      <CardContent>
        {total === 0 ? (
          <div className="flex items-center justify-center h-[350px] text-muted-foreground">
            No sales data to display
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={350}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
              <XAxis
                dataKey="name"
                className="text-xs"
                stroke="hsl(var(--muted-foreground))"
              />
              <YAxis
                className="text-xs"
                stroke="hsl(var(--muted-foreground))"
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "var(--radius)",
                }}
                cursor={{ fill: "hsl(var(--muted))" }}
              />
              <Legend />
              <Bar
                dataKey="sales"
                fill="hsl(var(--primary))"
                radius={[8, 8, 0, 0]}
                name="Sales"
              />
            </BarChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
};

export default SalesChart;
