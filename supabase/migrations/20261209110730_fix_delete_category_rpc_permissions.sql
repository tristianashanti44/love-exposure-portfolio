-- The public invoker RPC delegates to this SECURITY DEFINER helper. The
-- authenticated invoker still needs EXECUTE permission to reach the helper;
-- the helper's own active-admin check remains the authorization boundary.
GRANT EXECUTE ON FUNCTION private.delete_category_confirmed(uuid, text) TO authenticated;
