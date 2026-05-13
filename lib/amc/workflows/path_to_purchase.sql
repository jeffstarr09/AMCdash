-- Workflow: path_to_purchase
-- Sequences ad touchpoints leading to attributed vehicle purchase or
-- first-party lead submission. Outputs ranked converting paths.
--
-- Params:
--   :start_date  inclusive
--   :end_date    exclusive
--   :max_path_length  default 5
WITH touchpoints AS (
  SELECT
    user_id,
    impression_dt AS event_dt,
    CASE
      WHEN ad_product_type = 'DSP_VIDEO'      THEN 'DSP Video'
      WHEN ad_product_type = 'DSP_DISPLAY'    THEN 'DSP Display'
      WHEN ad_product_type IN ('STREAMING_TV','OTT') THEN 'Streaming TV'
      ELSE 'DSP Other'
    END AS channel
  FROM dsp_impressions
  WHERE impression_dt >= :start_date AND impression_dt < :end_date
  UNION ALL
  SELECT
    user_id,
    event_dt,
    CASE ad_product
      WHEN 'sponsored_products' THEN 'Sponsored Products'
      WHEN 'sponsored_brands'   THEN 'Sponsored Brands'
      WHEN 'sponsored_display'  THEN 'Sponsored Display'
    END AS channel
  FROM sponsored_ads_traffic
  WHERE event_dt >= :start_date AND event_dt < :end_date
),
converters AS (
  SELECT DISTINCT user_id, conversion_event_dt AS converted_at
  FROM amazon_attributed_events_by_traffic_time
  WHERE conversion_event_dt >= :start_date AND conversion_event_dt < :end_date
    AND total_units_sold > 0
  UNION
  SELECT DISTINCT user_id, event_dt AS converted_at
  FROM custom_advertiser_events
  WHERE event_dt >= :start_date AND event_dt < :end_date
    AND event_type IN ('lead_submit','test_drive','purchase')
),
ordered_paths AS (
  SELECT
    c.user_id,
    LISTAGG(DISTINCT t.channel, ' → ') WITHIN GROUP (ORDER BY t.event_dt) AS path
  FROM converters c
  JOIN touchpoints t
    ON t.user_id = c.user_id
   AND t.event_dt <= c.converted_at
   AND t.event_dt >= c.converted_at - INTERVAL '30 days'
  GROUP BY c.user_id
),
exposed_only AS (
  SELECT DISTINCT user_id FROM touchpoints
)
SELECT
  p.path,
  COUNT(DISTINCT p.user_id)                                    AS conversions,
  COUNT(DISTINCT eo.user_id)                                   AS users,
  100.0 * COUNT(DISTINCT p.user_id) / NULLIF(COUNT(DISTINCT eo.user_id), 0) AS conversion_rate
FROM ordered_paths p
LEFT JOIN exposed_only eo ON eo.user_id = p.user_id
GROUP BY p.path
HAVING COUNT(DISTINCT p.user_id) >= 100  -- AMC privacy threshold
ORDER BY conversions DESC
LIMIT 25;
