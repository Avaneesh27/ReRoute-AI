export type NdrReason =
  | "CUSTOMER_NOT_REACHABLE"
  | "ADDRESS_ISSUE"
  | "FUTURE_DELIVERY_REQUESTED"
  | "CUSTOMER_REFUSED"
  | "COD_NOT_READY"
  | string;

export interface TmsNdr {
  ndr_id: string;
  awb: string;
  brand: string;
  reason_code: NdrReason;
  courier_remark?: string | null;
  attempt_no?: number;
  attempted_at?: string;
  payment_mode?: string;
  cod_amount?: number;
  customer?: { name?: string; phone?: string; preferred_language?: string | null };
  address?: { line1?: string; landmark?: string; city?: string; state?: string; pincode?: string };
  [key: string]: unknown;
}

export interface NdrPage {
  data?: TmsNdr[];
  items?: TmsNdr[];
  ndrs?: TmsNdr[];
  next_page: number | null;
  [key: string]: unknown;
}

export type DeliverySlot = "morning" | "afternoon" | "evening";

export interface PincodeResponse {
  pincode?: string;
  serviceable?: boolean;
  is_serviceable?: boolean;
  deliverable?: boolean;
  city?: string;
  state?: string;
  [key: string]: unknown;
}
