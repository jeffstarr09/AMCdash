-- Workflow: your_garage_intent
-- On-Amazon intent signals from Amazon Your Garage (paid feature).
-- Surfaces high-intent in-market shoppers and their exposure rate.
--
-- Pre-req: Amazon Your Garage in AMC paid feature enabled on the instance.
-- Engage AMC Paid Features Product Enablement to enable.
--
-- Params:
--   :brand     vehicle brand to filter Your Garage signals
WITH garage_users AS (
  SELECT
    user_id,
    MIN(event_dt) AS first_intent_dt,
    MAX(intent_score) AS peak_intent_score
  FROM amazon_your_garage
  WHERE vehicle_brand = :brand
  GROUP BY user_id
),
exposed AS (
  SELECT DISTINCT user_id FROM dsp_impressions
  UNION
  SELECT DISTINCT user_id FROM sponsored_ads_traffic
),
buckets AS (
  SELECT
    CASE
      WHEN peak_intent_score >= 80 THEN 'High'
      WHEN peak_intent_score >= 50 THEN 'Medium'
      ELSE 'Low'
    END AS intent_tier,
    g.user_id,
    CASE WHEN e.user_id IS NOT NULL THEN 1 ELSE 0 END AS exposed
  FROM garage_users g
  LEFT JOIN exposed e ON e.user_id = g.user_id
)
SELECT
  intent_tier,
  COUNT(DISTINCT user_id)                                         AS in_market_users,
  SUM(exposed)                                                     AS exposed_users,
  100.0 * SUM(exposed) / NULLIF(COUNT(DISTINCT user_id), 0)        AS exposure_rate
FROM buckets
GROUP BY intent_tier
ORDER BY
  CASE intent_tier WHEN 'High' THEN 1 WHEN 'Medium' THEN 2 ELSE 3 END;
