-- Workflow: channel_overlap
-- Measures unique users reached by DSP only, Sponsored Ads only, and both.
-- Cross-channel users typically convert at 2-4x the rate of single-channel.
--
-- Params:
--   :start_date  inclusive
--   :end_date    exclusive
WITH dsp_users AS (
  SELECT DISTINCT user_id
  FROM dsp_impressions
  WHERE impression_dt >= :start_date AND impression_dt < :end_date
),
sponsored_users AS (
  SELECT DISTINCT user_id
  FROM sponsored_ads_traffic
  WHERE event_dt >= :start_date AND event_dt < :end_date
)
SELECT
  (SELECT COUNT(*) FROM dsp_users d       WHERE d.user_id NOT IN (SELECT user_id FROM sponsored_users)) AS dsp_only_users,
  (SELECT COUNT(*) FROM sponsored_users s WHERE s.user_id NOT IN (SELECT user_id FROM dsp_users))        AS sponsored_only_users,
  (SELECT COUNT(*) FROM dsp_users d       WHERE d.user_id IN     (SELECT user_id FROM sponsored_users))  AS both_channels_users;
