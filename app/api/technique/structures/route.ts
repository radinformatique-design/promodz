import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { requireApiSession } from '@/lib/apiAuth';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const chantierId = searchParams.get('chantier_id');

    let query = supabaseAdmin.from('structure_chantier').select('*').order('created_at', { ascending: true });
    if (chantierId) query = query.eq('chantier_id', chantierId);

    const { data, error } = await query;
    if (error) throw error;
    return NextResponse.json(data ?? []);
  } catch (err: unknown) {
    console.warn('[Supabase] structure_chantier GET:', err instanceof Error ? err.message : err);
    return NextResponse.json([]);
  }
}

export async function POST(req: Request) {
  const authError = await requireApiSession(req);
  if (authError) return authError;

  try {
    const body = await req.json();
    const { data, error } = await supabaseAdmin.from('structure_chantier').insert([body]).select().single();
    if (error) throw error;
    return NextResponse.json(data, { status: 201 });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: 'Erreur création structure chantier', details: err instanceof Error ? err.message : String(err) },
      { status: 500 }
    );
  }
}
