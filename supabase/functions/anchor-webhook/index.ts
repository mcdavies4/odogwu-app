// supabase/functions/anchor-webhook/index.ts
// Receives webhook events from Anchor.
// On payin.received: validates → book transfer to celebrant → marks spray complete → updates event totals

import { serve } from 'https://deno.land/std@0.177.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const ANCHOR_API_KEY = Deno.env.get('ANCHOR_API_KEY')!
const ANCHOR_BASE_URL = 'https://api.sandbox.getanchor.co'
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SUPABASE_SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const ANCHOR_COLLECTION_ACCOUNT_ID = Deno.env.get('ANCHOR_COLLECTION_ACCOUNT_ID')! // Your main Anchor account that receives Pay with Transfer settlements

serve(async (req) => {
  // Anchor sends POST with JSON body
  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 })
  }

  try {
    const payload = await req.json()
    console.log('Anchor webhook received:', JSON.stringify(payload))

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY)
    const eventType = payload?.data?.type || payload?.type

    // ── Handle Pay with Transfer payment received ──
    if (eventType === 'payin.received' || payload?.event === 'payin.received') {
      const attrs = payload?.data?.attributes || payload?.attributes || {}
      const reference = attrs?.reference || attrs?.customerReference
      const amountInKobo = attrs?.amount
      const amountInNaira = Math.floor(amountInKobo / 100)

      if (!reference || !amountInKobo) {
        console.log('Missing reference or amount in webhook')
        return new Response('ok', { status: 200 })
      }

      // Find the pending spray by reference
      const { data: spray, error: sprayError } = await supabase
        .from('sprays')
        .select('*, events(owner_id, name, total_received, spray_count, profiles!events_owner_id_fkey(anchor_account_id, first_name, last_name))')
        .eq('anchor_reference', reference)
        .eq('status', 'pending')
        .single()

      if (sprayError || !spray) {
        console.log('Spray not found for reference:', reference)
        return new Response('ok', { status: 200 })
      }

      // Idempotency: skip if already processed
      if (spray.status === 'completed') {
        return new Response('ok', { status: 200 })
      }

      const celebrantAccountId = spray.events?.profiles?.anchor_account_id

      // Do the book transfer: collection account → celebrant wallet
      if (celebrantAccountId && ANCHOR_COLLECTION_ACCOUNT_ID) {
        const transferRes = await fetch(`${ANCHOR_BASE_URL}/api/v1/transfers`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-anchor-key': ANCHOR_API_KEY,
          },
          body: JSON.stringify({
            data: {
              type: 'BookTransfer',
              attributes: {
                amount: amountInKobo,
                currency: 'NGN',
                reason: `Odogwu spray from ${spray.guest_name || 'Anonymous'} at ${spray.events?.name}`,
                reference: `book_${reference}`,
              },
              relationships: {
                account: {
                  data: { type: 'DepositAccount', id: ANCHOR_COLLECTION_ACCOUNT_ID }
                },
                destinationAccount: {
                  data: { type: 'DepositAccount', id: celebrantAccountId }
                },
              },
            },
          }),
        })
        const transferData = await transferRes.json()
        console.log('Book transfer result:', JSON.stringify(transferData))
      }

      // Mark spray as completed
      await supabase.from('sprays').update({
        status: 'completed',
        amount: amountInNaira,
        paid_at: new Date().toISOString(),
      }).eq('id', spray.id)

      // Update event totals
      await supabase.from('events').update({
        total_received: (spray.events?.total_received || 0) + amountInNaira,
        spray_count: (spray.events?.spray_count || 0) + 1,
      }).eq('id', spray.event_id)

      console.log(`Spray completed: ₦${amountInNaira} from ${spray.guest_name} → event ${spray.event_id}`)
      return new Response(JSON.stringify({ received: true }), {
        status: 200, headers: { 'Content-Type': 'application/json' }
      })
    }

    // ── Handle book transfer completed ──
    if (eventType === 'book.transfer.successful' || payload?.event === 'book.transfer.successful') {
      const reference = payload?.data?.attributes?.reference || ''
      if (reference.startsWith('book_odogwu_')) {
        console.log('Book transfer confirmed:', reference)
      }
      return new Response('ok', { status: 200 })
    }

    // All other events — acknowledge and ignore
    console.log('Unhandled webhook event type:', eventType)
    return new Response('ok', { status: 200 })

  } catch (err) {
    console.error('Webhook error:', err)
    // Always return 200 to Anchor so it doesn't retry infinitely
    return new Response(JSON.stringify({ error: err.message }), {
      status: 200, headers: { 'Content-Type': 'application/json' }
    })
  }
})
