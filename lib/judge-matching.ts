export type JudgeProfile = {
  id: string
  full_name?: string | null
  specialization?: string[] | null
  assigned_court_id?: string | null
  judge_metrics?: {
    disposal_rate?: number | null
    experience_years?: number | null
    current_workload?: number | null
    avg_complexity_handled?: number | null
    performance_score?: number | null
  } | null
}

export type CaseProfile = {
  id: string
  case_type: string
  complexity_score: number
  court_id?: string | null
}

const CASE_TYPES = ["criminal", "civil", "family", "corporate", "constitutional", "labor"]

function toVector(types: string[], base: string[]) {
  return base.map((t) => (types.includes(t) ? 1 : 0))
}

function cosine(a: number[], b: number[]) {
  let dot = 0
  let na = 0
  let nb = 0
  for (let i = 0; i < a.length; i += 1) {
    dot += a[i] * b[i]
    na += a[i] * a[i]
    nb += b[i] * b[i]
  }
  if (na === 0 || nb === 0) return 0
  return dot / (Math.sqrt(na) * Math.sqrt(nb))
}

function clamp(v: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, v))
}

export function rankJudges(caseProfile: CaseProfile, judges: JudgeProfile[]) {
  const caseVec = toVector([caseProfile.case_type], CASE_TYPES)

  return judges.map((j) => {
    const judgeTypes = (j.specialization || []).map((s) => s.toLowerCase())
    const judgeVec = toVector(judgeTypes, CASE_TYPES)
    const specializationSimilarity = cosine(caseVec, judgeVec)

    const metrics = j.judge_metrics || {}
    const disposalRate = Number(metrics.disposal_rate || 0)
    const workload = Number(metrics.current_workload || 0)
    const avgComplexity = Number(metrics.avg_complexity_handled || 5)
    const performance = Number(metrics.performance_score || 0)

    const disposalNorm = clamp(disposalRate / 25, 0, 1)
    const complexityFit = 1 - clamp(Math.abs(avgComplexity - caseProfile.complexity_score) / 10, 0, 1)
    const workloadPenalty = clamp(workload / 100, 0, 1)
    const performanceNorm = clamp(performance / 10, 0, 1)

    const score =
      0.45 * specializationSimilarity +
      0.2 * disposalNorm +
      0.2 * complexityFit +
      0.1 * performanceNorm -
      0.15 * workloadPenalty

    const reasons = [
      specializationSimilarity >= 0.6 ? "Strong specialization match" : "Weak specialization match",
      disposalNorm >= 0.6 ? "High disposal rate" : "Moderate disposal rate",
      complexityFit >= 0.6 ? "Complexity aligned" : "Complexity mismatch",
      workloadPenalty > 0.7 ? "High workload penalty" : "Manageable workload",
    ]

    return {
      judge_id: j.id,
      judge_name: j.full_name || "Unknown Judge",
      score: Number(score.toFixed(3)),
      predicted_duration_proxy: Number((1 / clamp(score, 0.1, 1)) * 60).toFixed(1),
      factors: {
        specialization_similarity: Number(specializationSimilarity.toFixed(3)),
        disposal_rate: disposalRate,
        complexity_fit: Number(complexityFit.toFixed(3)),
        workload_penalty: Number(workloadPenalty.toFixed(3)),
        performance_score: performance,
      },
      reasons,
    }
  }).sort((a, b) => b.score - a.score)
}
