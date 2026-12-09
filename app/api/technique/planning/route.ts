import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { requireApiSession } from '@/lib/apiAuth';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const chantierId = searchParams.get('chantier_id');

    let query = supabaseAdmin.from('taches_planning').select('*').order('date_debut', { ascending: true });
    if (chantierId) query = query.eq('chantier_id', chantierId);

    const { data, error } = await query;
    if (error) throw error;
    return NextResponse.json(data ?? []);
  } catch (err: unknown) {
    console.warn('[Supabase] taches_planning GET:', err instanceof Error ? err.message : err);
    return NextResponse.json([]);
  }
}

export async function POST(req: Request) {
  const authError = await requireApiSession(req);
  if (authError) return authError;

  try {
    const body = await req.json();
    const { data, error } = await supabaseAdmin.from('taches_planning').insert([body]).select().single();
    if (error) throw error;
    return NextResponse.json(data, { status: 201 });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: 'Erreur création tâche planning', details: err instanceof Error ? err.message : String(err) },
      { status: 500 }
    );
  }
}

export async function PUT(req: Request) {
  const authError = await requireApiSession(req);
  if (authError) return authError;

  try {
    const body = await req.json();
    const { id, ...updates } = body as { id?: string; [key: string]: unknown };
    if (!id) return NextResponse.json({ error: 'id requis' }, { status: 400 });

    const { data, error } = await supabaseAdmin
      .from('taches_planning')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return NextResponse.json(data);
  } catch (err: unknown) {
    return NextResponse.json(
      { error: 'Erreur mise à jour tâche planning', details: err instanceof Error ? err.message : String(err) },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  const authError = await requireApiSession(req);
  if (authError) return authError;

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'id requis' }, { status: 400 });

    const { error } = await supabaseAdmin.from('taches_planning').delete().eq('id', id);
    if (error) throw error;
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: 'Erreur suppression tâche planning', details: err instanceof Error ? err.message : String(err) },
      { status: 500 }
    );
  }
}
