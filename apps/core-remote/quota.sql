-- Dedicated, empty Neon Free Extended project. Run once as the database owner.
-- aas_admission is a separate login with no table privileges or role memberships.
-- Only this procedure may change a counter. Never connect the Worker as the owner.
BEGIN;
CREATE SCHEMA aas_quota_v1;
REVOKE ALL ON SCHEMA aas_quota_v1 FROM PUBLIC;
CREATE TABLE aas_quota_v1.daily (
  day integer PRIMARY KEY,
  prior integer NOT NULL DEFAULT 0,
  admitted integer NOT NULL DEFAULT 0,
  modern integer NOT NULL DEFAULT 0,
  handshakes integer NOT NULL DEFAULT 0,
  discoveries integer NOT NULL DEFAULT 0,
  tools integer NOT NULL DEFAULT 0,
  audit_calls integer NOT NULL DEFAULT 0,
  audit_starts integer NOT NULL DEFAULT 0,
  units integer NOT NULL DEFAULT 0
);
CREATE TABLE aas_quota_v1.windows (
  day integer NOT NULL,
  tag bytea NOT NULL,
  hits integer NOT NULL,
  minute integer NOT NULL,
  minute_hits integer NOT NULL,
  starts integer NOT NULL,
  PRIMARY KEY (day, tag)
);
-- The random attempt ID comes from the Worker, never from an MCP client.
-- Bind it to the tag and class, storing only the combined digest. This
-- protects an in-flight retry even across minute changes and concurrent calls.
CREATE TABLE aas_quota_v1.receipts (
  day integer NOT NULL,
  digest bytea NOT NULL,
  PRIMARY KEY (day, digest)
);

-- Flags convey operation classes only. No raw address, path, tool name,
-- arguments, credentials, response or selection state enter these tables.
-- The caller derives a fresh HMAC tag each UTC day. The database clock is
-- authoritative. A missing seed on the migration day is a read-only challenge.
CREATE FUNCTION aas_quota_v1.admit(
  requested_day integer, day_tag text, flags integer, transition boolean, attempt uuid,
  seed_total integer DEFAULT NULL, seed_hits integer DEFAULT NULL,
  seed_minute integer DEFAULT NULL, seed_minute_hits integer DEFAULT NULL,
  seed_starts integer DEFAULT NULL
) RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, aas_quota_v1, pg_temp
AS $$
DECLARE
  bucket integer;
  tick integer;
  digest bytea;
  receipt bytea;
  daily_row daily%ROWTYPE;
  ip_row windows%ROWTYPE;
  modern_call integer := flags & 1;
  handshake integer := (flags >> 1) & 1;
  discovery integer := (flags >> 2) & 1;
  tool_call integer := (flags >> 3) & 1;
  audit integer := (flags >> 4) & 1;
  audit_start integer := (flags >> 5) & 1;
  starting integer := handshake + discovery + audit_start;
  -- Each stored session or audit touches one object. Include two alarm
  -- schedules and both expiry updates. Leave headroom for chunks/recovery.
  charge integer := 1 - modern_call + audit + tool_call + 4 * (handshake + audit_start);
BEGIN
  IF requested_day IS NULL OR attempt IS NULL OR day_tag IS NULL OR day_tag !~ '^[a-f0-9]{64}$'
    OR flags IS NULL OR flags NOT BETWEEN 0 AND 63 OR transition IS NULL
    OR starting > 1 OR handshake + modern_call > 1 OR discovery > modern_call
    OR audit_start > audit OR audit > tool_call OR tool_call + handshake + discovery > 1
  THEN RAISE EXCEPTION 'Invalid admission class'; END IF;
  digest := decode(day_tag, 'hex');
  receipt := sha256(digest || int4send(flags) || uuid_send(attempt));
  -- A single lock also orders day creation, pruning and requests arriving on
  -- either side of midnight. The transaction contains no external operations.
  PERFORM pg_advisory_xact_lock(725119, 1);
  tick := floor(extract(epoch FROM clock_timestamp()) / 60)::integer;
  bucket := tick / 1440;
  IF requested_day <> bucket THEN RETURN 6; END IF;
  IF EXISTS (SELECT FROM receipts r WHERE r.day = bucket AND r.digest = receipt) THEN
    RETURN 0;
  END IF;
  SELECT * INTO daily_row FROM daily WHERE day = bucket;
  SELECT * INTO ip_row FROM windows WHERE day = bucket AND tag = digest;
  IF transition AND ip_row.day IS NULL THEN
    IF seed_total IS NULL THEN RETURN 5; END IF;
    IF seed_hits IS NULL OR seed_minute IS NULL OR seed_minute_hits IS NULL OR seed_starts IS NULL
      OR seed_total NOT BETWEEN 0 AND 90000 OR seed_hits NOT BETWEEN 0 AND 2000
      OR seed_starts NOT BETWEEN 0 AND 5 OR seed_minute_hits NOT BETWEEN 0 AND 80
      OR seed_starts > seed_minute_hits OR seed_minute_hits > seed_hits OR seed_hits > seed_total
      OR seed_minute / 1440 <> bucket
    THEN RAISE EXCEPTION 'Invalid prior window'; END IF;
    ip_row.hits := seed_hits;
    ip_row.minute := seed_minute;
    ip_row.minute_hits := seed_minute_hits;
    ip_row.starts := seed_starts;
  END IF;
  IF daily_row.day IS NULL THEN
    DELETE FROM receipts WHERE day < bucket;
    DELETE FROM windows WHERE day < bucket;
    DELETE FROM daily WHERE day < bucket - 29;
    -- Reserve the largest ordinary per-request charge for any carried traffic.
    INSERT INTO daily(day, prior, units) VALUES (bucket, CASE WHEN transition THEN seed_total ELSE 0 END,
      CASE WHEN transition THEN seed_total * 7 ELSE 0 END)
      RETURNING * INTO daily_row;
  END IF;
  IF daily_row.prior + daily_row.admitted >= 90000 THEN RETURN 1; END IF;
  IF coalesce(ip_row.hits, 0) >= 2000 THEN RETURN 2; END IF;
  IF ip_row.minute IS DISTINCT FROM tick THEN
    ip_row.minute_hits := 0;
    ip_row.starts := 0;
  END IF;
  IF ip_row.minute_hits >= 80 THEN RETURN 3; END IF;
  IF starting = 1 AND ip_row.starts >= 5 THEN RETURN 4; END IF;
  IF charge > 0 AND daily_row.units + charge > 90000 THEN RETURN 7; END IF;
  INSERT INTO receipts VALUES (bucket, receipt);
  INSERT INTO windows VALUES (bucket, digest, coalesce(ip_row.hits, 0) + 1,
    tick, ip_row.minute_hits + 1, ip_row.starts + starting)
    ON CONFLICT (day, tag) DO UPDATE SET hits = excluded.hits, minute = excluded.minute,
      minute_hits = excluded.minute_hits, starts = excluded.starts;
  UPDATE daily SET admitted = admitted + 1, modern = modern + modern_call,
    handshakes = handshakes + handshake, discoveries = discoveries + discovery,
    tools = tools + tool_call, audit_calls = audit_calls + audit,
    audit_starts = audit_starts + audit_start, units = units + charge
    WHERE day = bucket;
  RETURN 0;
END
$$;
REVOKE ALL ON FUNCTION aas_quota_v1.admit(integer, text, integer, boolean, uuid, integer, integer, integer, integer, integer) FROM PUBLIC;
GRANT USAGE ON SCHEMA aas_quota_v1 TO aas_admission;
GRANT EXECUTE ON FUNCTION aas_quota_v1.admit(integer, text, integer, boolean, uuid, integer, integer, integer, integer, integer) TO aas_admission;
COMMIT;
