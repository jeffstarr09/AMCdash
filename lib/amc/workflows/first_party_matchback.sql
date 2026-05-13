-- Workflow: first_party_matchback
-- Same shape as polk_matchback but joins against a dealer-uploaded
-- first-party sales audience instead of Polk registrations.
--
-- Pre-req: Dealer DMS export (or dashboard CSV upload) has been hashed
-- and uploaded to AMC as audience `audience_first_party_buyers`.
--
-- Params:
--   :start_date
--   :end_date
--   :lookback_days  default 14 (1P data is more timely than Polk)
WITH exposed AS (
  SELECT DISTINCT user_id, MIN(impression_dt) AS first_exposure_dt
  FROM (
    SELECT user_id, impression_dt FROM dsp_impressions
      WHERE impression_dt >= :start_date AND impression_dt < :end_date
    UNION ALL
    SELECT user_id, event_dt AS impression_dt FROM sponsored_ads_traffic
      WHERE event_dt >= :start_date AND event_dt < :end_date
  )
  GROUP BY user_id
),
buyers AS (
  SELECT user_id, sale_dt
  FROM audience_first_party_buyers
  WHERE sale_dt >= :start_date
    AND sale_dt <  :end_date + INTERVAL :lookback_days DAY
),
exposed_buyers AS (
  SELECT COUNT(DISTINCT b.user_id) AS n
  FROM buyers b JOIN exposed e ON e.user_id = b.user_id
   AND b.sale_dt BETWEEN e.first_exposure_dt
                     AND e.first_exposure_dt + INTERVAL :lookback_days DAY
),
total_buyers   AS (SELECT COUNT(*) AS n FROM buyers),
exposed_total  AS (SELECT COUNT(*) AS n FROM exposed)
SELECT
  CAST(:end_date AS DATE) AS date,
  eb.n                                AS exposed_buyers,
  (tb.n - eb.n)                       AS unexposed_buyers,
  100.0 * eb.n / NULLIF(et.n, 0)      AS exposed_conversion_rate,
  NULL::FLOAT                         AS unexposed_conversion_rate,  -- no control universe in 1P
  NULL::FLOAT                         AS lift_pct
FROM exposed_buyers eb, total_buyers tb, exposed_total et;
