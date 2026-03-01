import { supabase } from '@/lib/supabase';

/**
 * GET /api/product-groups
 * Returns all active product groups.
 *
 * POST /api/product-groups
 * Body: { name, description, email }
 * Creates a new product group.
 */

export async function GET() {
    const { data, error } = await supabase
        .from('product_groups')
        .select('*')
        .eq('active', true)
        .order('created_at', { ascending: false });

    if (error) return Response.json({ error: error.message }, { status: 500 });
    return Response.json({ data });
}

export async function POST(request) {
    const body = await request.json();
    const { name, description, email } = body;

    if (!name || !email) {
        return Response.json({ error: 'name and email are required' }, { status: 400 });
    }

    const { data, error } = await supabase
        .from('product_groups')
        .insert([{ name, description, email }])
        .select()
        .single();

    if (error) return Response.json({ error: error.message }, { status: 500 });
    return Response.json({ data }, { status: 201 });
}
