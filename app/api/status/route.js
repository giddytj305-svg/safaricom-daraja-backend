import { supabase } from "@/lib/supabase";

export async function GET(req) {
  const { searchParams } = new URL(req.url);
  const checkoutId = searchParams.get("checkoutRequestID");
  if (!checkoutId) return new Response("Missing ID", { status: 400 });

  const { data, error } = await supabase
    .from("payments")
    .select("*")
    .eq("checkout_request_id", checkoutId)
    .single();

  if (error) return new Response(JSON.stringify({ error }), { status: 500 });
  return new Response(JSON.stringify(data), { status: 200 });
    }
