// supabase/functions/initiate-spray/index.ts
// Called by the spray page frontend.
// Creates a dynamic Anchor virtual account for the guest to pay into.
// Returns bank name + account number + reference to poll against.

import { serve } from 'https://deno.land/std@0.177.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const ANCHOR_API_KEY = Deno.env.get('ANCHOR_API_KEY')!
const ANCHOR_BASE_URL = 'https://api.sandbox.getanchor.co'
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SUPABASE_SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  try {
    const { eventId, amount, guestName, shoutout } = await req.json()

    if (!eventId || !amount || amount < 100) {
      return new Response(JSON.stringify({ error: 'Invalid payload' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    // Fetch the event + celebrant anchor account from Supabase
    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY)
    const { data: event, error: eventError } = await supabase
      .from('events')
      .select('*, profiles!events_owner_id_fkey(first_name, last_name, anchor_account_id)')
      .eq('id', eventId)
      .eq('is_active', true)
      .single()

    if (eventError || !event) {
      return new Response(JSON.stringify({ error: 'Event not found' }), {
        status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    // Generate a unique reference for this spray attempt
    const reference = `odogwu_${eventId.slice(0, 8)}_${Date.now()}`

    // Create a pending spray record in Supabase (status: pending)
    const { data: spray, error: sprayError } = await supabase
      .from('sprays')
      .insert({
        event_id: eventId,
        celebrant_id: event.owner_id,
        guest_name: guestName || 'Anonymous',
        shoutout: shoutout || null,
        amount: amount,
        anchor_reference: reference,
        status: 'pending',
      })
      .select()
      .single()

    if (sprayError) throw new Error(sprayError.message)

    // Call Anchor Pay with Transfer to generate a dynamic virtual account
    const anchorRes = await fetch(`${ANCHOR_BASE_URL}/pay/pay-with-transfer`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-anchor-key': ANCHOR_API_KEY,
      },
      body: JSON.stringify({
        data: {
          type: 'PayWithTransfer',
          attributes: {
            reference,
            customer: {
              fullName: guestName || 'Odogwu Guest',
              email: 'guest@odogwu.online',
            },
            expiryTime: 3600, // 1 hour
            provider: 'ninepsb', // 9PSB - works in sandbox
            amount: amount * 100, // kobo
            metadata: {
              eventId,
              sprayId: spray.id,
              celebrantAccountId: event.profiles?.anchor_account_id || event.celebrant_anchor_id,
            },
          },
        },
      }),
    })

    const anchorData = await anchorRes.json()

    if (!anchorRes.ok || anchorData?.errors) {
      // If Pay with Transfer not available in sandbox, fall back to showing
      // the celebrant's permanent virtual account number
      const celebrantAccountId = event.profiles?.anchor_account_id || event.celebrant_anchor_id
      const vaRes = await fetch(
        `${ANCHOR_BASE_URL}/api/v1/virtual-nubans?accountId=${celebrantAccountId}`,
        { headers: { 'x-anchor-key': ANCHOR_API_KEY } }
      )
      const vaData = await vaRes.json()
      const va = vaData?.data?.[0]

      // Update spray record with fallback reference
      await supabase.from('sprays').update({
        anchor_reference: reference,
        anchor_pwt_id: 'fallback',
        payment_method: 'bank_transfer',
      }).eq('id', spray.id)

      return new Response(JSON.stringify({
        sprayId: spray.id,
        reference,
        paymentMethod: 'bank_transfer',
        bankName: va?.attributes?.bank?.name || 'Providus Bank',
        accountNumber: va?.attributes?.accountNumber || null,
        accountName: `${event.profiles?.first_name || ''} ${event.profiles?.last_name || ''}`.trim(),
        amount,
        expiresAt: null,
        fallback: true,
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    const pwt = anchorData?.data?.attributes

    // Update spray with Anchor pay-with-transfer ID
    await supabase.from('sprays').update({
      anchor_pwt_id: anchorData?.data?.id,
      payment_method: 'bank_transfer',
    }).eq('id', spray.id)

    return new Response(JSON.stringify({
      sprayId: spray.id,
      reference,
      paymentMethod: 'bank_transfer',
      bankName: pwt?.bank?.name || '9 Payment Service Bank',
      accountNumber: pwt?.accountNumber || pwt?.accountName,
      accountName: pwt?.accountName || guestName || 'Odogwu Guest',
      amount,
      expiresAt: pwt?.expiry?.expiryDate || null,
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })

  } catch (err) {
    console.error('initiate-spray error:', err)
    return new Response(JSON.stringify({ error: err.message || 'Internal error' }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }
})
