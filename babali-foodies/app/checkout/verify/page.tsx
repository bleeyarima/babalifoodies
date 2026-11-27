import type { Metadata } from "next";
import { PaymentVerification } from "@/components/payment-verification";
export const metadata: Metadata = { title: "Payment status" };
type Props = { searchParams: Promise<{ reference?: string }> };
export default async function VerifyPaymentPage({ searchParams }: Props) {
  const params = await searchParams;
  return <PaymentVerification reference={params.reference ?? null} />;
}
