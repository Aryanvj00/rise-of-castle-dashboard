BEGIN;
REVOKE SELECT, INSERT ON ledger.members FROM castleledger;
GRANT SELECT(id, enabled, is_admin) ON ledger.members TO castleledger;
REVOKE INSERT ON ledger.validation FROM castleledger;
COMMIT;
