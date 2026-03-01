import { supabase } from '@/lib/supabase';

/**
 * PATCH /api/product-groups/[id]
 * Partial update — accepts any subset of { name, description, email, active }
 *
 * DELETE /api/product-groups/[id]
 * Deletes the group (cascades to scan_results and scan_logs via FK)
 */

export async function PATCH(request, { params }) {
    const { id } = await params;
    const body = await request.json();

    // Whitelist updatable fields
    const allowed = ['name', 'description', 'email', 'active'];
    const updates = Object.fromEntries(
        Object.entries(body).filter(([k]) => allowed.includes(k))
    );

    if (Object.keys(updates).length === 0) {
        return Response.json({ error: 'No valid fields to update.' }, { status: 400 });
    }

    const { data, error } = await supabase
        .from('product_groups')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

    if (error) return Response.json({ error: error.message }, { status: 500 });
    return Response.json({ data });
}

export async function DELETE(_request, { params }) {
    const { id } = await params;

    const { error } = await supabase
        .from('product_groups')
        .delete()
        .eq('id', id);

    if (error) return Response.json({ error: error.message }, { status: 500 });
    return Response.json({ success: true });
}
