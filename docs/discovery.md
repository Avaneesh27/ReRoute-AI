# Discovery note — Dellivery NDR Rescue

## Users
- Customers receiving a failed-delivery notification.
- NDR desk agents who resolve exceptions and take over complex conversations.
- Head of Last-Mile Operations who monitors recovery performance and cost.
- TMS system that must receive validated outcomes for courier execution.

## Current process
Dellivery's 40-person NDR desk works from spreadsheets and calls customers manually. The client brief says the team reaches approximately 35% of customers, often after a shipment has already been marked for return. An RTO costs the brand approximately ₹150–₹200 in two-way freight.

## Pilot workflow
1. Poll the TMS NDR feed (webhooks may supplement but cannot replace polling).
2. Contact the customer within 30 minutes in their language.
3. Resolve the failure by scheduling a valid re-attempt, correcting a serviceable address, switching COD to prepaid, or confirming RTO when the customer insists.
4. Write the confirmed outcome to the TMS and append a shipment timeline event.
5. Send one reminder for no response, then hand the case to an agent.
6. Honor STOP immediately and never message that customer again.

## Success metrics
- Four-week RTO rate: below 24%, from a 31% pilot-brand baseline.
- Re-attempt success: above 70%.
- Median time to resolve: below two hours.
- Contact rate and rescue rate tracked separately.
- Cost per rescued shipment tracked against the ₹10 operating target raised in kickoff.

## Scope
Multilingual chat in English, Hindi, Hinglish and Tamil; reason-specific recovery; date/slot validation; address correction with pincode serviceability; prepaid switch; RTO confirmation; one reminder; opt-out; human takeover; operations metrics; idempotent TMS write-back.

## Non-scope for the first cut
Voice calling, automatic refunds/discounts, unrestricted autonomous agent actions, replacing the TMS, and complex brand-specific workflow builders.

## Risks and controls
- Duplicate courier bookings: deterministic idempotency keys and write reconciliation.
- TMS instability/rate limits: shared limiter, bounded retries, pagination and polling checkpoints.
- Incorrect address: collect house number, landmark and pincode; verify serviceability before write.
- PII leakage: encrypt stored phone numbers; mask PII before any LLM prompt/log; never expose secrets client-side.
- Customer harm/brand risk: no refund/discount promises; STOP takes precedence; close abuse politely; uncertain cases go to humans.
- Incorrect operational KPI: distinguish action accepted by TMS from final delivery success.
