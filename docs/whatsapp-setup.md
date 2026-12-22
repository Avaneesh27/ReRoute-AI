# WhatsApp Business Cloud API Setup Guide

## 1. Prerequisites (Meta for Developers)
1. Create an App in [Meta for Developers](https://developers.facebook.com/) and add the **WhatsApp** product.
2. In **WhatsApp > API Setup**, copy:
   - `WHATSAPP_PHONE_NUMBER_ID`
   - `WHATSAPP_BUSINESS_ACCOUNT_ID`
   - Permanent System User Access Token (`WHATSAPP_ACCESS_TOKEN`)
3. In **App Settings > Basic**, copy `WHATSAPP_APP_SECRET` (used to verify `x-hub-signature-256`).
4. Choose a random string for `WHATSAPP_VERIFY_TOKEN`.

## 2. Configure Webhook
1. Expose your local server (e.g. `ngrok http 3000`) or deploy to Vercel.
2. Set the Callback URL in Meta App Dashboard -> WhatsApp -> Configuration to:
   `https://<your-domain>/api/whatsapp/webhook`
3. Enter your `WHATSAPP_VERIFY_TOKEN` and click **Verify and Save**.
4. Subscribe to the **`messages`** webhook field.

## 3. Safety & Sandbox Rules
- Demo shipments (`isDemo: true`) are blocked from sending real WhatsApp messages unless you explicitly configure a **Sandbox Test Phone** in **Brand & System Config (`/settings`)**.
- Customers who send `STOP` are immediately marked `optedOut: true` and receive zero further outbound messages.
