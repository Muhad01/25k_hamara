-- =============================================================================
-- CLEANUP: KEEP ONLY 100 MOST RECENT CASES
-- =============================================================================

-- Delete all cases that are NOT in the top 100 most recently created/filed.
DELETE FROM public.cases
WHERE id NOT IN (
    SELECT id
    FROM public.cases
    ORDER BY created_at DESC, filing_date DESC
    LIMIT 100
);

-- Optional: Verify count
-- SELECT COUNT(*) FROM public.cases;
