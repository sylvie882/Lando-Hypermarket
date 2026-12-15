This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Supermarket administration

The admin workspace includes:
- Supermarket dashboard with store/date filters, sales, gross/net profit (only when cost data is complete), expenses, purchase dues, low/out-of-stock counts and sales trends.
- POS product lookup, checkout, payment tender capture, receipt history and cashier till opening/closing.
- Inventory adjustments, purchase orders, receiving, supplier directory and supplier payment recording.
- Customer directory, credit invoices and collections, receipt details and returns/refunds.
- Expense entry, bank/cash/M-Pesa account ledgers, transaction recording and reconciliation.
- Store management and staff management with module permissions and per-store assignments.

### Build and pull
```bash
npm ci
npm run build
```

Pull the frontend from the existing `main` branch. The backend must be migrated and deployed before using the new operations pages.
