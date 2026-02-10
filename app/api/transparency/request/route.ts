import { NextRequest } from "next/server"
import { supabase } from "@/lib/supabase/client"

export async function POST(req: NextRequest) {
  const body = await req.json()
  const caseId = String(body?.case_id || "").trim()
  const justification = String(body?.justification || "").trim()
  const requesterName = String(body?.requester_name || "").trim()
  const requesterContact = String(body?.requester_contact || "").trim()

  if (!caseId || !justification) {
    return Response.json({ error: "Missing case_id or justification" }, { status: 400 })
  }

  const { data, error } = await supabase
    .from("priority_requests")
    .insert({
      case_id: caseId,
      justification,
      requester_name: requesterName || null,
      requester_contact: requesterContact || null,
    })
    .select()
    .single()

  if (error) {
    return Response.json({ error: error.message }, { status: 500 })
  }

  return Response.json({ ok: true, request: data })
}
