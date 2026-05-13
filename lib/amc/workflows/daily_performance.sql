-- Workflow: daily_performance
-- Returns daily aggregated AMC-attributed performance for an advertiser.
-- Used to power the top KPI tiles and the sales-trend chart.
--
-- Params:
--   :start_date  inclusive   YYYY-MM-DD
--   :end_date    exclusive   YYYY-MM-DD
--   :brand       string      Vehicle brand, for first-party VDP/lead join
WITH dsp_perf AS (
  SELECT
    DATE_TRUNC('day', impression_dt) AS event_date,
    SUM(impressions)                  AS impressions,
    SUM(click_throughs)               AS click_throughs,
    SUM(total_cost) / 100000.0        AS spend
  FROM dsp_impressions
  WHERE impression_dt >= :start_date
    AND impression_dt <  :end_date
  GROUP BY 1
),
sp_perf AS (
  SELECT
    DATE_TRUNC('day', event_dt) AS event_date,
    SUM(impressions)             AS impressions,
    SUM(clicks)                  AS click_throughs,
    SUM(spend) / 100000.0        AS spend
  FROM sponsored_ads_traffic
  WHERE event_dt >= :start_date
    AND event_dt <  :end_date
  GROUP BY 1
),
reach AS (
  SELECT
    DATE_TRUNC('day', impression_dt) AS event_date,
    COUNT(DISTINCT user_id)           AS unique_reach
  FROM dsp_impressions
  WHERE impression_dt >= :start_date
    AND impression_dt <  :end_date
  GROUP BY 1
),
-- Off-Amazon site signals are uploaded as a custom event source.
-- Each advertiser registers a feed key during onboarding; we filter by brand.
first_party_events AS (
  SELECT
    DATE_TRUNC('day', event_dt) AS event_date,
    SUM(CASE WHEN event_type = 'vdp_view'    THEN 1 ELSE 0 END) AS vdp_views,
    SUM(CASE WHEN event_type = 'lead_submit' THEN 1 ELSE 0 END) AS leads,
    SUM(CASE WHEN event_type = 'test_drive'  THEN 1 ELSE 0 END) AS test_drives
  FROM custom_advertiser_events
  WHERE event_dt >= :start_date
    AND event_dt <  :end_date
    AND brand = :brand
  GROUP BY 1
),
attributed AS (
  SELECT
    DATE_TRUNC('day', conversion_event_dt) AS event_date,
    SUM(total_units_sold)                   AS attributed_sales,
    SUM(total_product_sales)                AS attributed_revenue,
    SUM(new_to_brand_total_units_sold)      AS ntb_sales
  FROM amazon_attributed_events_by_traffic_time
  WHERE conversion_event_dt >= :start_date
    AND conversion_event_dt <  :end_date
  GROUP BY 1
)
SELECT
  COALESCE(d.event_date, s.event_date, r.event_date, f.event_date, a.event_date) AS date,
  COALESCE(d.impressions, 0)     + COALESCE(s.impressions, 0)     AS impressions,
  COALESCE(d.click_throughs, 0)  + COALESCE(s.click_throughs, 0)  AS click_throughs,
  COALESCE(r.unique_reach, 0)                                      AS unique_reach,
  COALESCE(f.vdp_views, 0)                                         AS vdp_views,
  COALESCE(f.leads, 0)                                             AS leads,
  COALESCE(f.test_drives, 0)                                       AS test_drives,
  COALESCE(a.attributed_sales, 0)                                  AS attributed_sales,
  COALESCE(a.attributed_revenue, 0)                                AS attributed_revenue,
  COALESCE(a.ntb_sales, 0)                                         AS ntb_sales,
  COALESCE(d.spend, 0)           + COALESCE(s.spend, 0)            AS spend
FROM dsp_perf d
FULL OUTER JOIN sp_perf  s ON d.event_date = s.event_date
FULL OUTER JOIN reach    r ON COALESCE(d.event_date, s.event_date) = r.event_date
FULL OUTER JOIN first_party_events f
       ON COALESCE(d.event_date, s.event_date, r.event_date) = f.event_date
FULL OUTER JOIN attributed a
       ON COALESCE(d.event_date, s.event_date, r.event_date, f.event_date) = a.event_date
ORDER BY date;
