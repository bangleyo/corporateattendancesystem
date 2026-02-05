export interface QrToken {
  id?: number;
  tokenCode: string; // Kode unik, misal: "OFFICE-X82J9A"
  validUntil?: string; // Tanggal kadaluarsa
  createdAt?: string;
}
