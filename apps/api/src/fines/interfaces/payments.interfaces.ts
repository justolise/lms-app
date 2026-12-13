export interface PaymentRecordResult {
  paymentId: string;
  tenantId: string;
  userId: string;
  amountMinorUnits: number;
  currency: string;
  method: string;
  status: string;
  reference: string | null;
  mpesaCheckoutRequestId: string | null;
  mpesaReceiptNumber: string | null;
  fineEntryId: string | null;
}

export interface MpesaStkCallbackItem {
  Name: string;
  Value?: string | number;
}

export interface MpesaStkCallbackPayload {
  Body?: {
    stkCallback?: {
      MerchantRequestID?: string;
      CheckoutRequestID?: string;
      ResultCode?: number;
      ResultDesc?: string;
      CallbackMetadata?: {
        Item?: MpesaStkCallbackItem[];
      };
    };
  };
}
