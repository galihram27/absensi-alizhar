import ExcelJS from "exceljs";

export type KolomExcel = { judul: string; kunci: string; lebar?: number };

/**
 * Buat file Excel (.xlsx) sederhana: satu sheet, baris judul tebal, lalu data.
 * `baris` berisi objek dengan kunci sesuai `kolom[].kunci`.
 */
export async function buatExcel(opsi: {
  namaSheet: string;
  judul?: string;
  kolom: KolomExcel[];
  baris: Record<string, string | number | null>[];
}): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Sistem Absensi SMP Islam Al-Izhar";
  const sheet = workbook.addWorksheet(opsi.namaSheet);

  // Judul laporan di baris pertama (opsional), tabel mulai setelahnya.
  if (opsi.judul) {
    sheet.addRow([opsi.judul]).font = { bold: true, size: 13 };
    sheet.addRow([]);
  }

  const barisJudul = sheet.addRow(opsi.kolom.map((k) => k.judul));
  barisJudul.font = { bold: true };
  barisJudul.eachCell((sel) => {
    sel.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE8F5EC" } };
    sel.border = { bottom: { style: "thin" } };
  });

  for (const data of opsi.baris) {
    sheet.addRow(opsi.kolom.map((k) => data[k.kunci] ?? ""));
  }

  opsi.kolom.forEach((k, i) => {
    sheet.getColumn(i + 1).width = k.lebar ?? 18;
  });

  const hasil = await workbook.xlsx.writeBuffer();
  return Buffer.from(hasil);
}
