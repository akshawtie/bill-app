export type DrawerParamList = {
  GenerateQuotation: { documentId?: string; nonce?: number } | undefined;
  GenerateBill: { documentId?: string; nonce?: number } | undefined;
  SavedDocuments: undefined;
  Presets: undefined;
  FirmProfiles: undefined;
};
