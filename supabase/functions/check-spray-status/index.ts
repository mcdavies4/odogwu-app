// supabase/functions/check-spray-status/index.ts
// Frontend polls this every 5 seconds after showing the bank account number.
// Returns the current status of the spray: pending | completed | expired

import { serve } from 'https://deno.land/std@0.177.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SUPABASE_SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  try {
    const url = new URL(req.url)
    const sprayId = url.searchParams.get('sprayId')

    if (!sprayId) {
      return new Response(JSON.stringify({ error: 'Missing sprayId' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY)
    const { data: spray, error } = await supabase
      .from('sprays')
      .select('id, status, amount, guest_name, shoutout, paid_at, created_at')
      .eq('id', sprayId)
      .single()

    if (error || !spray) {
      return new Response(JSON.stringify({ error: 'Spray not found' }), {
        status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    // Auto-expire pending sprays older than 90 minutes
    if (spray.status === 'pending') {
      const ageMinutes = (Date.now() - new Date(spray.created_at).getTime()) / 60000
      if (ageMinutes > 90) {
        await supabase.from('sprays').update({ status: 'expired' }).eq('id', sprayId)
        return new Response(JSON.stringify({ status: 'expired' }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        })
      }
    }

    return new Response(JSON.stringify({
      status: spray.status,
      amount: spray.amount,
      guestName: spray.guest_name,
      shoutout: spray.shoutout,
      paidAt: spray.paid_at,
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })

  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }
})
