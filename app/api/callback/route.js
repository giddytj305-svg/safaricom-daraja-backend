import { supabase } from "@/lib/supabase";

export async function POST(req) {
  const body = await req.json();
  console.log("MPESA CALLBACK:", JSON.stringify(body, null, 2));

  const cb = body.Body.stkCallback;
  const checkoutId = cb.CheckoutRequestID;
  const resultCode = cb.ResultCode;
  const resultDesc = cb.ResultDesc;
  const meta = cb.CallbackMetadata?.Item || [];

  await supabase
    .from("payments")
    .update({
      status: resultCode === 0 ? "SUCCESS" : "FAILED",
      result_code: resultCode,
      result_desc: resultDesc,
      metadata: meta,
    })
    .eq("checkout_request_id", checkoutId);

  return new Response(JSON.stringify({ ResultCode: 0, ResultDesc: "Accepted" }), {
    status: 200,
  });
}
