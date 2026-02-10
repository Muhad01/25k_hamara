import { NextRequest } from "next/server"
import { supabase } from "@/lib/supabase/client"

export async function POST(req: NextRequest) {
  const body = await req.json()
  const judgeId = String(body?.judge_id || "").trim()
  const caseId = String(body?.case_id || "").trim()
  if (!judgeId || !caseId) {
    return Response.json({ error: "Missing judge_id or case_id" }, { status: 400 })
  }

  const { data: recusal, error: recusalErr } = await supabase
    .from("judge_recusals")
    .select("id, reason")
    .eq("judge_id", judgeId)
    .eq("case_id", caseId)
    .maybeSingle()

  if (recusalErr) return Response.json({ error: recusalErr.message }, { status: 500 })

  // Placeholder: financial interest match is handled by manual linkage in UI
  const { data: interests, error: interestErr } = await supabase
    .from("judge_financial_interests")
    .select("id, entity_name")
    .eq("judge_id", judgeId)

  if (interestErr) return Response.json({ error: interestErr.message }, { status: 500 })

  return Response.json({
    recusal: recusal || null,
    financial_interests: interests || [],
  })
}
