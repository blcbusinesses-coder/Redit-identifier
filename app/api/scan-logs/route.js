import { supabase } from '@/lib/supabase';

/**
 * GET /api/scan-logs?group_id=<uuid>
 * Returns scan logs, optionally filtered by group_id.
 *
 * POST /api/scan-logs
 * Body: { group_id, queries_generated, hits_found, email_sent }
 * Creates a new scan log entry.
 */

export async function GET(request) {
    const { searchParams } = new URL(request.url);
    const groupId = searchParams.get('group_id');

    let query = supabase
        .from('scan_logs')
        .select('*')
        .order('created_at', { ascending: false });

    if (groupId) {
        query = query.eq('group_id', groupId);
    }

    const { data, error } = await query;
    if (error) return Response.json({ error: error.message }, { status: 500 });
    return Response.json({ data });
}

export async function POST(request) {
    const body = await request.json();
    const { group_id, queries_generated, hits_found, email_sent } = body;

    if (!group_id) {
        return Response.json({ error: 'group_id is required' }, { status: 400 });
    }

    const { data, error } = await supabase
        .from('scan_logs')
        .insert([{
            group_id,
            queries_generated: queries_generated ?? 0,
            hits_found: hits_found ?? 0,
            email_sent: email_sent ?? false,
        }])
        .select()
        .single();

    if (error) return Response.json({ error: error.message }, { status: 500 });
    return Response.json({ data }, { status: 201 });
}
