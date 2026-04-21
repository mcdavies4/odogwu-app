#!/bin/bash
# ============================================
# ODOGWU — Deploy Edge Functions to Supabase
# Run this from the odogwu/ root directory
# ============================================

# 1. Install Supabase CLI if not already installed
# npm install -g supabase

# 2. Login
# supabase login

# 3. Link to your project
# supabase link --project-ref mnmneogcgxxxuaoafnri

# 4. Set secrets (do this before deploying)
supabase secrets set ANCHOR_API_KEY="82IwY.609aa2b83857606c598dd58ffa8f078d637bc207e8ce5e98b938ac7f257986e836c81b928600f6125b4a1dccf7cfaa8b105c"
supabase secrets set ANCHOR_COLLECTION_ACCOUNT_ID="YOUR_ANCHOR_DEPOSIT_ACCOUNT_ID"
# SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are injected automatically by Supabase

# 5. Deploy all three functions
supabase functions deploy initiate-spray --no-verify-jwt
supabase functions deploy anchor-webhook --no-verify-jwt
supabase functions deploy check-spray-status --no-verify-jwt

echo ""
echo "✅ Edge functions deployed!"
echo ""
echo "Now set up your Anchor webhook:"
echo "  1. Go to Anchor Dashboard → Webhooks → Add Webhook"
echo "  2. URL: https://mnmneogcgxxxuaoafnri.supabase.co/functions/v1/anchor-webhook"
echo "  3. Events to subscribe: payin.received, book.transfer.successful"
echo "  4. Save and test"
echo ""
echo "Your spray flow is live. Test it at:"
echo "  https://odogwu.online/spray/[your-event-id]"
