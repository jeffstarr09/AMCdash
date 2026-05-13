-- Workflow: experian_matchback
-- Joins AMC ad-exposure data against Experian Vehicle Purchase Insights
-- (paid feature, table: experian_vehicle_purchase) to compute exposed vs
-- unexposed conversion rates and lift. No upload pipeline required.
--
-- Pre-req: Experian Vehicle Purchase Insights paid feature is enabled on
-- the AMC instance. Engage AMC Paid Features Product Enablement to enable.
--
-- Params:
--   :lookback_days  default 30
WITH exposed AS (
  SELECT
    user_id,
    MIN(impression_dt) AS first_exposure_dt
  FROM (
    SELECT user_id, impression_dt FROM dsp_impressions
    UNION ALL
    SELECT user_id, event_dt AS impression_dt FROM sponsored_ads_traffic
  )
  GROUP BY user_id
),
buyers AS (
  SELECT user_id, vehicle_purchase_dt
  FROM experian_vehicle_purchase
),
exposed_buyers AS (
  SELECT COUNT(DISTINCT b.user_id) AS n
  FROM buyers b
  JOIN exposed e
    ON e.user_id = b.user_id
   AND b.vehicle_purchase_dt BETWEEN e.first_exposure_dt
                                 AND DATE_ADD('day', :lookback_days, e.first_exposure_dt)
),
unexposed_buyers AS (
  SELECT COUNT(DISTINCT b.user_id) AS n
  FROM buyers b
  LEFT JOIN exposed e ON e.user_id = b.user_id
  WHERE e.user_id IS NULL
),
exposed_total   AS (SELECT COUNT(DISTINCT user_id) AS n FROM exposed),
total_buyers    AS (SELECT COUNT(DISTINCT user_id) AS n FROM buyers),
unexposed_total AS (
  SELECT (SELECT n FROM total_buyers) - (SELECT n FROM exposed_total) AS n
)
SELECT
  eb.n                                                AS exposed_buyers,
  ub.n                                                AS unexposed_buyers,
  100.0 * eb.n / NULLIF(et.n, 0)                      AS exposed_conversion_rate,
  100.0 * ub.n / NULLIF(ut.n, 0)                      AS unexposed_conversion_rate,
  100.0 * ((CAST(eb.n AS DOUBLE) / NULLIF(et.n, 0)) /
           NULLIF(CAST(ub.n AS DOUBLE) / NULLIF(ut.n, 0), 0) - 1) AS lift_pct
FROM exposed_buyers eb, unexposed_buyers ub, exposed_total et, unexposed_total ut;
