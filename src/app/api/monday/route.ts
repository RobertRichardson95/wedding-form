import { NextRequest, NextResponse } from "next/server";

const MONDAY_API = "https://api.monday.com/v2";

/** Build readable add-ons summary */
function buildAddOnsSummary(form: any) {
  const a = form?.addons || {};
  const items: string[] = [];
  if (a.secondShooter) items.push("Second Shooter");
  if (a.expressTurnaround) items.push("Express Turnaround (14 days)");
  if (a.individualSpeech) items.push("Individual Speech");
  if (a.additionalHours && Number(a.additionalHours) > 0) {
    items.push(`${a.additionalHours}x Additional Hour(s)`);
  }
  if (a.photography) items.push("Photography");
  return items.length ? items.join(", ") : "None";
}

/** Convert "HH:MM" → Monday { hour, minute } */
function toHourColumn(timeStr?: string) {
  if (!timeStr) return null;
  const [h, m] = timeStr.split(":").map(Number);
  if (Number.isFinite(h) && Number.isFinite(m)) return { hour: h, minute: m };
  return null;
}

/** Generate readable package name */
function packageLabel(form: any) {
  if (form.pkgType === "uk") {
    if (form.ukPackage === "lets_get_social") return "Let’s Get Social";
    if (form.ukPackage === "movie_night") return "Movie Night";
    if (form.ukPackage === "movie_night_plus") return "Movie Night +";
  } else {
    if (form.destPackage === "movie_night") return "Movie Night (Destination)";
    if (form.destPackage === "movie_night_plus") return "Movie Night + (Destination)";
  }
  return "";
}

export async function POST(req: NextRequest) {
  try {
    const { form, pricing } = await req.json();

    const token = process.env.MONDAY_API_TOKEN;
    const boardId = Number(process.env.MONDAY_BOARD_ID);
    const groupId = process.env.MONDAY_GROUP_ID || undefined;

    if (!token) return new NextResponse("Missing MONDAY_API_TOKEN", { status: 500 });
    if (!boardId) return new NextResponse("Missing MONDAY_BOARD_ID", { status: 500 });

    // ---- Map form fields to your exact column IDs ----
const columnValues: Record<string, any> = {
  "text_mkwp9hdj": form.yourName,
  "email_mkwp5508": { email: form.email, text: form.email },
  "phone_mkwpe3hk": form.phone
    ? { phone: form.phone, countryShortName: "GB", text: form.phone }
    : null,
  "date_mkwp930e": { date: form.weddingDate },
  "text_mkwpdqdq": form.venue,
  "text_mkwpygr": form.bridalPrep || "",
  "text_mkwpn8t9": form.ceremonyLocation || "",
  ...(toHourColumn(form.ceremonyTime)
    ? { "hour_mkwpfmaj": toHourColumn(form.ceremonyTime) }
    : {}),
  "dropdown_mkwp61wv": {
    labels: [form.pkgType === "uk" ? "UK" : "Destination"],
  },
  "text_mkwpx7n8": packageLabel(form),
  "text_mkwp35pr": buildAddOnsSummary(form),
  "numeric_mkwp6nnz": Number(pricing?.grandTotal ?? 0),
  "boolean_mkwpbpqs": {
    checked: form.acceptedTerms ? "true" : "false",
  },
};



    // The item name (main "Name" column)
    const itemName = `${form.yourName} + ${form.partnersName} — ${form.weddingDate}`;

    const mutation = `
      mutation CreateItem($boardId: ID!, $groupId: String, $itemName: String!, $columnVals: JSON!) {
        create_item(board_id: $boardId, group_id: $groupId, item_name: $itemName, column_values: $columnVals) {
          id
          name
        }
      }
    `;

    const res = await fetch(MONDAY_API, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`, // ✅ use Bearer prefix
      },
      body: JSON.stringify({
        query: mutation,
        variables: {
          boardId,
          groupId,
          itemName,
          columnVals: JSON.stringify(columnValues),
        },
      }),
    });

    const text = await res.text();
    if (!res.ok || text.includes("error")) {
      return new NextResponse(`Monday.com error: ${text}`, { status: 500 });
    }

    const data = JSON.parse(text);
    return NextResponse.json({ ok: true, data });
  } catch (err: any) {
    return new NextResponse(err.message || "Monday error", { status: 500 });
  }
}
