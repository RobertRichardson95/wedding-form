import Stripe from "stripe";
import { NextRequest, NextResponse } from "next/server";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

export async function POST(req: NextRequest) {
  try {
    const {
      amountDecimal, // e.g. 253.50 (GBP)
      currency = "GBP",
      customer,
      metadata = {},
      lineItemName = "Deposit",
    } = await req.json();

    if (!amountDecimal || amountDecimal <= 0) {
      return new NextResponse("Invalid amount", { status: 400 });
    }

    const unitAmount = Math.round(Number(amountDecimal) * 100); // convert to pence/cents

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      payment_method_types: ["card"],
      line_items: [
        {
          price_data: {
            currency: currency.toLowerCase(),
            product_data: {
              name: lineItemName,
            },
            unit_amount: unitAmount,
          },
          quantity: 1,
        },
      ],
      customer_email: customer?.email,
      metadata,
      success_url: `${process.env.NEXT_PUBLIC_BASE_URL}/thank-you?status=success`,
      cancel_url: `${process.env.NEXT_PUBLIC_BASE_URL}/wedding-booking?status=cancelled`,
    });

    return NextResponse.json({ url: session.url });
  } catch (err: any) {
    console.error("Stripe checkout error:", err);
    return new NextResponse(err.message || "Stripe error", { status: 500 });
  }
}
