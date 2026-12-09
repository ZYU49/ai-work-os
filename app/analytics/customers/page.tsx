import { AnalyticsSectionSwitcher } from "@/components/analytics/analytics-section-switcher";
import { CustomersDashboard } from "@/components/analytics/customers-dashboard";

export default function CustomersPage() {
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-5">
      <h1 className="text-2xl font-semibold text-zinc-950">Customers</h1>
      <AnalyticsSectionSwitcher current="customers" />
      <CustomersDashboard />
    </div>
  );
}
