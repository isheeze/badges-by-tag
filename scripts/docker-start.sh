#!/bin/sh
# Render can't reach Supabase's direct database host (db.<ref>.supabase.co is IPv6-only).
# When DATABASE_URL points at the Supabase pooler, use the same pooler in session mode
# (port 5432) for Prisma migrations instead.
case "$DATABASE_URL" in
  *pooler.supabase.com*)
    case "$DIRECT_URL" in
      *pooler.supabase.com*) ;;
      *)
        DIRECT_URL=$(printf '%s' "$DATABASE_URL" | sed -e 's/:6543\//:5432\//' -e 's/[?&]pgbouncer=true//')
        export DIRECT_URL
        echo "Using Supabase session pooler for DIRECT_URL"
        ;;
    esac
    ;;
esac
exec npm run setup-and-start
