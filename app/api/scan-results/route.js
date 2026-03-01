import { supabase } from '@/lib/supabase';

/**
 * GET /api/scan-results?group_id=<uuid>
 * Returns scan results, optionally filtered by group_id.
 *
 * POST /api/scan-results
 * Body: { group_id, post_url, post_title, subreddit, drafted_reply }
 * Saves a new scan result.
 */

export async function GET(request) {
    const { searchParams } = new URL(request.url);
    const groupId = searchParams.get('group_id');

    let query = supabase
        .from('scan_results')
        .select('*')
        .order('scan_date', { ascending: false });

    if (groupId) {
        query = query.eq('group_id', groupId);
    }

    const { data, error } = await query;
    if (error) return Response.json({ error: error.message }, { status: 500 });
    return Response.json({ data });
}

export async function POST(request) {
    const body = await request.json();
    const { group_id, post_url, post_title, subreddit, drafted_reply } = body;

    if (!group_id || !post_url) {
        return Response.json({ error: 'group_id and post_url are required' }, { status: 400 });
    }

    const { data, error } = await supabase
        .from('scan_results')
        .insert([{ group_id, post_url, post_title, subreddit, drafted_reply }])
        .select()
        .single();

    if (error) return Response.json({ error: error.message }, { status: 500 });
    return Response.json({ data }, { status: 201 });
}
