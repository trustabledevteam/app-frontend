import { supabase } from './supabase';

export async function joinSchemeRequest(schemeId: string, subscriberId: string) {
  const { data, error } = await supabase
    .from('scheme_join_requests')
    .insert([
      { scheme_id: schemeId, subscriber_id: subscriberId, status: 'PENDING' },
    ]);

  if (error) {
    if (error.code === '23505') {
      throw new Error('You have already requested to join this scheme.');
    }
    throw error;
  }
  return data;
}

export async function hasRequested(schemeId: string, subscriberId: string) {
  const { data, error } = await supabase
    .from('scheme_join_requests')
    .select('status')
    .eq('scheme_id', schemeId)
    .eq('subscriber_id', subscriberId)
    .maybeSingle();

  if (error) return false;
  return !!data;
}
