import { getCustomerTrends } from "@/services/analytics/customer-trends";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  const customer = new URL(request.url).searchParams.get("customer")?.trim();
  if (customer != null && (!customer || customer.length > 300)) {
    return Response.json({ error: "Invalid customer." }, { status: 400 });
  }
  try {
    const data = await getCustomerTrends(customer);
    if (!data) return Response.json({ error: "Customer not found." }, { status: 404 });
    return Response.json(data, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("Unable to load customer analytics", error);
    return Response.json({ error: "Unable to load customer analytics." }, { status: 503 });
  }
}
