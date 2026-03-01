import { supabase } from '@/lib/supabase';

/**
 * POST /api/setup-db
 *
 * Creates the required tables in Supabase using raw SQL via rpc or
 * direct table operations. Because the JS client doesn't support
 * DDL directly, we use supabase.rpc to call a raw SQL exec helper,
 * OR — more portably — we just verify connectivity here and rely on
 * the SQL migration below for table creation.
 *
 * For actual table creation, run the SQL in /lib/migrations/001_initial.sql
 * against your Supabase project via the SQL editor or CLI.
 *
 * This endpoint confirms the Supabase connection is alive.
 */
export async function POST() {
    try {
        // Verify connectivity by listing rows from product_groups
        // (will 404 gracefully if table doesn't exist yet)
        const { error } = await supabase.from('product_groups').select('id').limit(1);

        if (error && error.code !== 'PGRST116') {
            // PGRST116 = table not found, expected before migration runs
            return Response.json({ success: false, error: error.message }, { status: 500 });
        }

        return Response.json({
            success: true,
            message: 'Supabase connection verified. Run the SQL migration to create tables.',
            migration: '/lib/migrations/001_initial.sql',
        });
    } catch (err) {
        return Response.json({ success: false, error: err.message }, { status: 500 });
    }
}
