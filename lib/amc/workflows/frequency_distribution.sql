-- Workflow: frequency_distribution
-- Bins exposed users by ad frequency and measures conversion rate per bin.
-- Reveals the diminishing-returns / sweet-spot frequency.
--
-- Params:
--   :start_date  inclusive
--   :end_date    exclusive
WITH user_freq AS (
  SELECT
    user_id,
    SUM(impressions) AS impressions
  FROM (
    SELECT user_id, impressions FROM dsp_impressions
      WHERE impression_dt >= :start_date AND impression_dt < :end_date
    UNION ALL
    SELECT user_id, impressions FROM sponsored_ads_traffic
      WHERE event_dt >= :start_date AND event_dt < :end_date
  )
  GROUP BY user_id
),
converters AS (
  SELECT DISTINCT user_id
  FROM amazon_attributed_events_by_traffic_time
  WHERE conversion_event_dt >= :start_date AND conversion_event_dt < :end_date
    AND total_units_sold > 0
),
bucketed AS (
  SELECT
    CASE
      WHEN impressions = 1                       THEN '1'
      WHEN impressions BETWEEN 2  AND 3          THEN '2-3'
      WHEN impressions BETWEEN 4  AND 6          THEN '4-6'
      WHEN impressions BETWEEN 7  AND 10         THEN '7-10'
      WHEN impressions BETWEEN 11 AND 15         THEN '11-15'
      ELSE '16+'
    END AS frequency_bucket,
    uf.user_id,
    CASE WHEN c.user_id IS NOT NULL THEN 1 ELSE 0 END AS converted
  FROM user_freq uf
  LEFT JOIN converters c ON c.user_id = uf.user_id
)
SELECT
  frequency_bucket,
  COUNT(DISTINCT user_id)                              AS users,
  SUM(converted)                                        AS converters,
  100.0 * SUM(converted) / NULLIF(COUNT(DISTINCT user_id), 0) AS conversion_rate
FROM bucketed
GROUP BY frequency_bucket
ORDER BY
  CASE frequency_bucket
    WHEN '1' THEN 1 WHEN '2-3' THEN 2 WHEN '4-6' THEN 3
    WHEN '7-10' THEN 4 WHEN '11-15' THEN 5 ELSE 6
  END;
