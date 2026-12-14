-- 0024_core_runtime_permissions.sql
-- AUTH-1, AUTH-2, AUTH-5, MEM-1, MEM-2:
-- Grant the shared application role the table operations used by the API.
-- Row-level security remains the tenant boundary for these tables.

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.users TO lms_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.groups TO lms_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.member_profiles TO lms_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.sessions TO lms_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.otp_codes TO lms_app;
