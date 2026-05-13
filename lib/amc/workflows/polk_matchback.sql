-- Workflow: polk_matchback
-- Joins AMC ad-exposure data against a Polk-derived registration audience
-- to compute exposed vs unexposed conversion rates and lift.
--
-- Pre-req: Polk weekly registration feed has been hashed (SHA256, salted)
-- and uploaded to AMC as a custom audience via the AMC Audiences API.
-- The audience is registered under the table name `audience_polk_buyers`
-- and contains user_id of hashed registrants for the lookback window.
--
-- Params:
--   :start_date     inclusive   campaign exposure window start
--   :end_date       exclusive   campaign exposure window end
--   :lookback_days  default 30  exposure-to-registration window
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
  SELECT user_id, registration_dt
  FROM audience_polk_buyers
  WHERE registration_dt >= :start_date
    AND registration_dt <  :end_date + INTERVAL :lookback_days DAY
),
-- Control universe: in-market shoppers per Polk who were NOT exposed to any ad
control_pool AS (
  SELECT user_id
  FROM audience_polk_in_market
  WHERE user_id NOT IN (SELECT user_id FROM exposed)
),
exposed_buyers AS (
  SELECT COUNT(DISTINCT b.user_id) AS n
  FROM buyers b JOIN exposed e ON e.user_id = b.user_id
   AND b.registration_dt BETWEEN e.first_exposure_dt
                             AND e.first_exposure_dt + INTERVAL :lookback_days DAY
),
unexposed_buyers AS (
  SELECT COUNT(DISTINCT b.user_id) AS n
  FROM buyers b JOIN control_pool c ON c.user_id = b.user_id
),
exposed_total   AS (SELECT COUNT(*) AS n FROM exposed),
unexposed_total AS (SELECT COUNT(*) AS n FROM control_pool)
SELECT
  CAST(:end_date AS DATE) AS date,
  eb.n                                                AS exposed_buyers,
  ub.n                                                AS unexposed_buyers,
  100.0 * eb.n / NULLIF(et.n, 0)                      AS exposed_conversion_rate,
  100.0 * ub.n / NULLIF(ut.n, 0)                      AS unexposed_conversion_rate,
  100.0 * ((eb.n::FLOAT / NULLIF(et.n, 0)) /
           NULLIF(ub.n::FLOAT / NULLIF(ut.n, 0), 0) - 1) AS lift_pct
FROM exposed_buyers eb, unexposed_buyers ub, exposed_total et, unexposed_total ut;
