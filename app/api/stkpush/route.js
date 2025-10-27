import axios from "axios";
import { supabase } from "@/lib/supabase";

function getTimestamp() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}${p(
    d.getHours()
  )}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

function getPassword(code, key, ts) {
  return Buffer.from(`${code}${key}${ts}`).toString("base64");
}

async function getToken() {
  const url =
    "https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials";
  const auth = Buffer.from(
    `${process.env.CONSUMER_KEY}:${process.env.CONSUMER_SECRET}`
  ).toString("base64");
  const res = await axios.get(url, {
    headers: { Authorization: `Basic ${auth}` },
  });
  return res.data.access_token;
}

export async function POST(req) {
  try {
    const { phoneNumber, amount } = await req.json();
    if (!phoneNumber || !amount)
      return new Response("Missing fields", { status: 400 });

    let phone = phoneNumber.startsWith("0")
      ? `254${phoneNumber.slice(1)}`
      : phoneNumber.replace("+", "");

    const token = await getToken();
    const ts = getTimestamp();
    const pwd = getPassword(process.env.BUSINESS_SHORT_CODE, process.env.PASSKEY, ts);

    const payload = {
      BusinessShortCode: process.env.BUSINESS_SHORT_CODE,
      Password: pwd,
      Timestamp: ts,
      TransactionType: "CustomerPayBillOnline",
      Amount: amount,
      PartyA: phone,
      PartyB: process.env.BUSINESS_SHORT_CODE,
      PhoneNumber: phone,
      CallBackURL: process.env.CALLBACK_URL,
      AccountReference: "Order123",
      TransactionDesc: "Online payment",
    };

    const { data } = await axios.post(
      "https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest",
      payload,
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );

    // store initial record
    await supabase.from("payments").insert([
      {
        phone,
        amount,
        merchant_request_id: data.MerchantRequestID,
        checkout_request_id: data.CheckoutRequestID,
      },
    ]);

    return new Response(JSON.stringify(data), { status: 200 });
  } catch (e) {
    console.error(e.response?.data || e.message);
    return new Response(JSON.stringify({ error: e.message }), { status: 500 });
  }
}
