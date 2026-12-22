export type IntegrationStatus =
  | "connected"
  | "not_configured"
  | "auth_failed"
  | "webhook_not_verified"
  | "error";

export interface WhatsAppSendResult {
  ok: boolean;
  externalMessageId?: string;
  error?: string;
  mode: "live" | "sandbox_blocked" | "not_configured";
}

export interface IncomingWhatsAppMessage {
  externalMessageId: string;
  fromPhone: string;
  timestamp: string;
  text: string;
}

export interface WhatsAppStatusUpdate {
  externalMessageId: string;
  status: "sent" | "delivered" | "read" | "failed";
  errorReason?: string;
}

export interface WhatsAppProvider {
  readonly name: string;
  verifyConnection(): Promise<{ status: IntegrationStatus; detail: string; displayPhone?: string }>;
  verifySignature(rawBody: string, signatureHeader: string | null): boolean;
  sendText(toPhone: string, text: string): Promise<WhatsAppSendResult>;
  sendTemplate(toPhone: string, templateName: string, langCode: string, params: string[]): Promise<WhatsAppSendResult>;
}
