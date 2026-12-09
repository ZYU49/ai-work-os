# Sales Desk Customers

1. Read the production SalesRecord table without writes. Inventory available
   months and compare November team, customer, and SKU totals against the
   workbooks used for the November-only append.
2. Add a protected Analytics endpoint using monthly customer/SKU/category
   aggregates. Reuse the existing customer grouping and monthly sales imports.
   Return source month coverage separately from the selected customer's totals.
3. Add Customers to Analytics. Share customer, category, search, SKU, and
   period controls across the revenue and quantity charts. Keep absent months
   null and record no-sale months as zero only when source data is present.
4. Test the aggregation and navigation, reconcile API values against production
   and the workbook, and verify the responsive page before deploying.
