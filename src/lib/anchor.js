const ANCHOR_API_KEY = '82IwY.609aa2b83857606c598dd58ffa8f078d637bc207e8ce5e98b938ac7f257986e836c81b928600f6125b4a1dccf7cfaa8b105c'
const ANCHOR_BUSINESS_ID = '17764355486311-anc_og'
const ANCHOR_BASE_URL = 'https://api.sandbox.getanchor.co'

const anchorHeaders = {
  'Content-Type': 'application/json',
  'x-anchor-key': ANCHOR_API_KEY,
}

export const anchor = {
  // Create a sub-account (wallet) for a user
  async createAccount(data) {
    const res = await fetch(`${ANCHOR_BASE_URL}/api/v1/accounts`, {
      method: 'POST',
      headers: anchorHeaders,
      body: JSON.stringify({
        businessId: ANCHOR_BUSINESS_ID,
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        phone: data.phone,
        bvn: data.bvn || null,
      }),
    })
    return res.json()
  },

  // Get account/wallet balance
  async getBalance(accountId) {
    const res = await fetch(`${ANCHOR_BASE_URL}/api/v1/accounts/${accountId}/balance`, {
      headers: anchorHeaders,
    })
    return res.json()
  },

  // Get account details
  async getAccount(accountId) {
    const res = await fetch(`${ANCHOR_BASE_URL}/api/v1/accounts/${accountId}`, {
      headers: anchorHeaders,
    })
    return res.json()
  },

  // Transfer (spray) money from guest wallet to celebrant wallet
  async transfer({ fromAccountId, toAccountId, amount, narration }) {
    const res = await fetch(`${ANCHOR_BASE_URL}/api/v1/transfers`, {
      method: 'POST',
      headers: anchorHeaders,
      body: JSON.stringify({
        debitAccountId: fromAccountId,
        creditAccountId: toAccountId,
        amount: amount * 100, // kobo
        narration: narration || 'Odogwu Spray',
        currency: 'NGN',
      }),
    })
    return res.json()
  },

  // Generate a virtual account (for funding wallet)
  async getVirtualAccount(accountId) {
    const res = await fetch(`${ANCHOR_BASE_URL}/api/v1/accounts/${accountId}/virtual-accounts`, {
      headers: anchorHeaders,
    })
    return res.json()
  },

  // Get transactions for an account
  async getTransactions(accountId) {
    const res = await fetch(`${ANCHOR_BASE_URL}/api/v1/accounts/${accountId}/transactions`, {
      headers: anchorHeaders,
    })
    return res.json()
  },
}
