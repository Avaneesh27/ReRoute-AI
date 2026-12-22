import { z } from "zod";

export const SupportedLanguageSchema = z.enum(["en", "hi", "hinglish", "ta"]);
export type SupportedLanguage = z.infer<typeof SupportedLanguageSchema>;

export const IntentNameSchema = z.enum([
  "schedule_reattempt",
  "update_address",
  "switch_prepaid",
  "confirm_rto",
  "confirm_yes",
  "deny_no",
  "opt_out",
  "request_refund_or_discount",
  "abusive",
  "off_topic",
  "request_human",
  "unclear",
]);
export type IntentName = z.infer<typeof IntentNameSchema>;

export const ExtractedEntitiesSchema = z.object({
  preferred_date: z.string().nullable().optional(),
  day_offset: z.number().int().min(0).max(14).nullable().optional(),
  preferred_slot: z.enum(["morning", "afternoon", "evening"]).nullable().optional(),
  line1: z.string().nullable().optional(),
  landmark: z.string().nullable().optional(),
  city: z.string().nullable().optional(),
  state: z.string().nullable().optional(),
  pincode: z.string().nullable().optional(),
  rto_reason: z.string().nullable().optional(),
});
export type ExtractedEntities = z.infer<typeof ExtractedEntitiesSchema>;

export const IntentExtractionSchema = z.object({
  intent: IntentNameSchema,
  language: SupportedLanguageSchema,
  confidence: z.number().min(0).max(1),
  entities: ExtractedEntitiesSchema,
  requires_clarification: z.boolean(),
  reply_text: z.string().min(1).max(1000).optional(),
});
export type IntentExtraction = z.infer<typeof IntentExtractionSchema>;

export type ConversationState =
  | "ndr_received"
  | "awaiting_customer"
  | "collecting_details"
  | "awaiting_confirmation"
  | "resolved"
  | "rto_confirmed"
  | "opted_out"
  | "human_takeover"
  | "closed_politely";

export interface CollectedRecoveryFields {
  preferred_date?: string | null;
  preferred_slot?: "morning" | "afternoon" | "evening" | null;
  line1?: string | null;
  landmark?: string | null;
  city?: string | null;
  state?: string | null;
  pincode?: string | null;
  pincode_serviceable?: boolean | null;
  prepaid_confirmed?: boolean | null;
  rto_confirmed?: boolean | null;
  rto_reason?: string | null;
  pending_action?: "reattempt" | "address_update" | "prepaid" | "rto" | null;
}
