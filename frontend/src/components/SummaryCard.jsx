import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const SummaryCard = ({ title, value, icon: Icon, trend }) => {
  return (
    // compact card: fixed short height, no forced width so grid controls layout
    <Card className="hover:shadow-lg transition-shadow h-28">
      <CardHeader className="flex w-[200px] items-start justify-between pb-1">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
        {Icon && <Icon className="h-5 w-5 text-primary mt-1" />}
      </CardHeader>
      <CardContent className="p-3 pt-0 flex flex-col justify-between">
        <div className="text-2xl font-semibold text-foreground leading-none">
          {value}
        </div>
        {trend && <p className="text-xs text-muted-foreground mt-1">{trend}</p>}
      </CardContent>
    </Card>
  );
};

export default SummaryCard;
