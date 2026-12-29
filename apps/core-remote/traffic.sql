-- Optional additive migration for the existing v2 ledger, run as its owner.
-- This does not replace or call admit, change grants on quota tables, or reset usage.
BEGIN;
SET LOCAL lock_timeout = '2s';
CREATE TABLE aas_quota_v2.daily_traffic (
  day integer NOT NULL,
  method text NOT NULL CHECK (method IN (
    'initialize', 'notifications/initialized', 'server/discover', 'ping',
    'tools/list', 'tools/call', 'resources/list', 'resources/templates/list',
    'resources/read', 'prompts/list', 'prompts/get', 'notifications/cancelled',
    'http-delete', 'other'
  )),
  decision text NOT NULL CHECK (decision IN (
    'admitted', 'global-day', 'storage-day', 'ip-day', 'minute', 'init-minute', 'session'
  )),
  calls bigint NOT NULL,
  PRIMARY KEY (day, method, decision)
);
REVOKE ALL ON aas_quota_v2.daily_traffic FROM PUBLIC, aas_admission;

-- A separate write with no address tag, receipt or other join key.
CREATE FUNCTION aas_quota_v2.record_traffic(requested_day integer, bucket text, verdict text)
RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, aas_quota_v2, pg_temp
SET lock_timeout = '250ms'
AS $$
DECLARE
  today integer := floor(extract(epoch FROM clock_timestamp()) / 86400)::integer;
BEGIN
  -- Allow observations still in flight at midnight, never future or arbitrary days.
  IF requested_day IS NULL OR requested_day NOT BETWEEN today - 1 AND today THEN RETURN 0; END IF;
  INSERT INTO daily_traffic AS t(day,method,decision,calls)
    VALUES(requested_day,bucket,verdict,1)
    ON CONFLICT(day,method,decision) DO UPDATE SET calls=t.calls+1;
  DELETE FROM daily_traffic WHERE day < today - 29;
  RETURN 1;
END
$$;
REVOKE ALL ON FUNCTION aas_quota_v2.record_traffic(integer,text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION aas_quota_v2.record_traffic(integer,text,text) TO aas_admission;
COMMIT;
