-- Run as the database owner in a fresh database. The runtime role never owns tables.
BEGIN;
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
CREATE SCHEMA ledger;
REVOKE ALL ON SCHEMA ledger FROM PUBLIC;
GRANT USAGE ON SCHEMA ledger TO castleledger;
ALTER DEFAULT PRIVILEGES IN SCHEMA ledger REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;
CREATE TABLE ledger.members (
  id uuid PRIMARY KEY,
  verifier bytea NOT NULL UNIQUE CHECK(octet_length(verifier)=32),
  name_index bytea NOT NULL UNIQUE CHECK(octet_length(name_index)=32),
  display_name bytea NOT NULL,
  is_admin boolean NOT NULL DEFAULT false,
  enabled boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  signins bigint NOT NULL DEFAULT 0,
  last_login timestamptz
);
CREATE TABLE ledger.documents (
  member_id uuid NOT NULL REFERENCES ledger.members(id),
  kind text NOT NULL CHECK(kind IN ('accounts','history','plan')),
  payload bytea NOT NULL CHECK(octet_length(payload)>=29),
  PRIMARY KEY (member_id,kind)
);
ALTER TABLE ledger.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE ledger.documents FORCE ROW LEVEL SECURITY;
CREATE POLICY self_only ON ledger.documents FOR ALL TO castleledger
  USING(member_id=nullif(current_setting('ledger.member',true),'')::uuid)
  WITH CHECK(member_id=nullif(current_setting('ledger.member',true),'')::uuid);
GRANT SELECT, INSERT, UPDATE(payload) ON ledger.documents TO castleledger;
GRANT SELECT(id,enabled,is_admin) ON ledger.members TO castleledger;
CREATE TABLE ledger.validation(singleton boolean PRIMARY KEY CHECK(singleton),proof bytea NOT NULL);
GRANT SELECT ON ledger.validation TO castleledger;
CREATE TABLE ledger.traffic(day date PRIMARY KEY, views bigint NOT NULL DEFAULT 0);
CREATE TABLE ledger.events (
  at timestamptz NOT NULL DEFAULT now(),actor uuid NOT NULL REFERENCES ledger.members,
  action text NOT NULL, target uuid REFERENCES ledger.members
);
CREATE FUNCTION ledger.login(token bytea) RETURNS TABLE(id uuid,display_name bytea,is_admin boolean)
LANGUAGE sql SECURITY DEFINER SET search_path = pg_catalog AS $$
  UPDATE ledger.members AS m SET signins=signins+1,last_login=now()
    WHERE m.verifier=token AND m.enabled
    RETURNING m.id,m.display_name,m.is_admin;
$$;
CREATE FUNCTION ledger.visit() RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = pg_catalog AS $$
  INSERT INTO ledger.traffic AS t VALUES ((now() AT TIME ZONE 'UTC')::date,1)
  ON CONFLICT(day) DO UPDATE SET views=t.views+1;
$$;
CREATE FUNCTION ledger.add_member(actor_id uuid,new_id uuid,key_digest bytea,lookup bytea,encrypted bytea)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM ledger.members WHERE id=actor_id AND is_admin AND enabled) THEN
   RAISE insufficient_privilege;
 END IF;
 INSERT INTO ledger.members(id,verifier,name_index,display_name) VALUES(new_id,key_digest,lookup,encrypted);
 INSERT INTO ledger.events(actor,action,target) VALUES(actor_id,'member.create',new_id);
END; $$;
CREATE FUNCTION ledger.directory(actor_id uuid)
RETURNS TABLE(id uuid,display_name bytea,is_admin boolean,signins bigint,last_login timestamptz)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM ledger.members m WHERE m.id=actor_id AND m.is_admin AND m.enabled) THEN
   RAISE insufficient_privilege;
 END IF;
 INSERT INTO ledger.events(actor,action) VALUES(actor_id,'directory.view');
 RETURN QUERY SELECT m.id,m.display_name,m.is_admin,m.signins,m.last_login FROM ledger.members m
   WHERE m.enabled ORDER BY m.is_admin DESC,m.created_at,m.id;
END; $$;
REVOKE EXECUTE ON ALL FUNCTIONS IN SCHEMA ledger FROM PUBLIC;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA ledger TO castleledger;
GRANT SELECT ON ledger.traffic TO castleledger;
COMMIT;
