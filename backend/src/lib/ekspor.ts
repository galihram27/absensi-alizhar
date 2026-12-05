import type { Response } from "express";
import ExcelJS from "exceljs";
import PDFDocument from "pdfkit";

export type KolomEkspor = {
  judul: string;
  kunci: string;
  /** Lebar kolom Excel (karakter) sekaligus perbandingan lebar kolom di PDF. */
  lebar?: number;
  /** Rata kanan untuk angka (PDF). */
  rataKanan?: boolean;
};

export type BarisEkspor = Record<string, string | number | null>;

export type FormatEkspor = "pdf" | "xlsx";

const NAMA_SEKOLAH = "SMP Islam Al-Izhar Pondok Labu";
const LEBAR_BAWAAN = 18;

/**
 * Buat file Excel (.xlsx) sederhana: satu sheet, judul di atas, baris judul tebal, lalu data.
 * `baris` berisi objek dengan kunci sesuai `kolom[].kunci`.
 */
export async function buatExcel(opsi: {
  namaSheet: string;
  judul?: string;
  keterangan?: string;
  kolom: KolomEkspor[];
  baris: BarisEkspor[];
}): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = `Sistem Absensi ${NAMA_SEKOLAH}`;
  // Nama sheet Excel maksimal 31 karakter dan tidak boleh memuat karakter tertentu.
  const sheet = workbook.addWorksheet(opsi.namaSheet.replace(/[\\/*?:[\]]/g, "-").slice(0, 31));

  if (opsi.judul) {
    sheet.addRow([opsi.judul]).font = { bold: true, size: 13 };
    if (opsi.keterangan) sheet.addRow([opsi.keterangan]).font = { italic: true, size: 10 };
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
    sheet.getColumn(i + 1).width = k.lebar ?? LEBAR_BAWAAN;
  });

  return Buffer.from(await workbook.xlsx.writeBuffer());
}

/**
 * Buat file PDF berisi tabel (A4 landscape) dengan judul, keterangan, dan nomor halaman.
 * TODO(desain): kop surat resmi sekolah (PLAN.md Pertanyaan Terbuka #10).
 */
export function buatPdf(opsi: { judul: string; keterangan?: string; kolom: KolomEkspor[]; baris: BarisEkspor[] }): Promise<Buffer> {
  return new Promise((selesai, gagal) => {
    const doc = new PDFDocument({ size: "A4", layout: "landscape", margin: 36, bufferPages: true });
    const potongan: Buffer[] = [];
    doc.on("data", (p: Buffer) => potongan.push(p));
    doc.on("end", () => selesai(Buffer.concat(potongan)));
    doc.on("error", gagal);

    const kiri = doc.page.margins.left;
    const lebarHalaman = doc.page.width - doc.page.margins.left - doc.page.margins.right;
    const batasBawah = doc.page.height - doc.page.margins.bottom - 20;

    // Lebar kolom PDF sebanding dengan `lebar` (Excel).
    const totalLebar = opsi.kolom.reduce((jumlah, k) => jumlah + (k.lebar ?? LEBAR_BAWAAN), 0);
    const lebarKolom = opsi.kolom.map((k) => ((k.lebar ?? LEBAR_BAWAAN) / totalLebar) * lebarHalaman);
    const TINGGI_BARIS = 20;
    const PADDING = 4;

    // ── Kepala dokumen ──
    doc.font("Helvetica-Bold").fontSize(14).text(NAMA_SEKOLAH, kiri, doc.y);
    doc.font("Helvetica-Bold").fontSize(12).text(opsi.judul);
    if (opsi.keterangan) doc.font("Helvetica").fontSize(9).fillColor("#555555").text(opsi.keterangan).fillColor("#000000");
    doc.moveDown(0.8);

    function gambarBaris(nilai: string[], tebal: boolean, latar?: string) {
      const y = doc.y;
      if (latar) doc.rect(kiri, y, lebarHalaman, TINGGI_BARIS).fill(latar).fillColor("#000000");
      doc.font(tebal ? "Helvetica-Bold" : "Helvetica").fontSize(8.5);
      let x = kiri;
      nilai.forEach((teks, i) => {
        const lebar = lebarKolom[i]!;
        doc.text(teks, x + PADDING, y + 6, {
          width: lebar - PADDING * 2,
          height: TINGGI_BARIS - 6,
          ellipsis: true,
          lineBreak: false,
          align: opsi.kolom[i]?.rataKanan ? "right" : "left",
        });
        x += lebar;
      });
      doc.moveTo(kiri, y + TINGGI_BARIS).lineTo(kiri + lebarHalaman, y + TINGGI_BARIS).lineWidth(0.4).strokeColor("#DDDDDD").stroke();
      doc.x = kiri;
      doc.y = y + TINGGI_BARIS;
    }

    const judulKolom = opsi.kolom.map((k) => k.judul);
    gambarBaris(judulKolom, true, "#E8F5EC");

    if (opsi.baris.length === 0) {
      doc.moveDown(0.5).font("Helvetica-Oblique").fontSize(9).text("Tidak ada data untuk filter yang dipilih.", kiri);
    }

    for (const data of opsi.baris) {
      if (doc.y + TINGGI_BARIS > batasBawah) {
        doc.addPage();
        gambarBaris(judulKolom, true, "#E8F5EC"); // ulangi judul kolom di halaman baru
      }
      gambarBaris(
        opsi.kolom.map((k) => String(data[k.kunci] ?? "")),
        false,
      );
    }

    // ── Nomor halaman di setiap halaman ──
    const jangkauan = doc.bufferedPageRange();
    for (let i = 0; i < jangkauan.count; i++) {
      doc.switchToPage(jangkauan.start + i);
      // Nomor halaman ditulis di area margin bawah. pdfkit otomatis menambah halaman baru bila teks
      // melewati margin, jadi margin bawah dinolkan sementara agar tidak muncul halaman kosong.
      const marginBawahAsli = doc.page.margins.bottom;
      doc.page.margins.bottom = 0;
      doc
        .font("Helvetica")
        .fontSize(8)
        .fillColor("#777777")
        .text(`Halaman ${i + 1} dari ${jangkauan.count}`, kiri, doc.page.height - marginBawahAsli - 8, {
          width: lebarHalaman,
          align: "right",
          lineBreak: false,
        });
      doc.page.margins.bottom = marginBawahAsli;
    }

    doc.end();
  });
}

/** Satu pintu untuk ekspor laporan: data yang sama menjadi PDF atau Excel. */
export async function buatBerkasLaporan(opsi: {
  format: FormatEkspor;
  judul: string;
  keterangan: string;
  namaSheet: string;
  namaFileDasar: string;
  kolom: KolomEkspor[];
  baris: BarisEkspor[];
}): Promise<{ isi: Buffer; namaFile: string; tipeKonten: string }> {
  if (opsi.format === "pdf") {
    const isi = await buatPdf({ judul: opsi.judul, keterangan: opsi.keterangan, kolom: opsi.kolom, baris: opsi.baris });
    return { isi, namaFile: `${opsi.namaFileDasar}.pdf`, tipeKonten: "application/pdf" };
  }
  const isi = await buatExcel({
    namaSheet: opsi.namaSheet,
    judul: opsi.judul,
    keterangan: opsi.keterangan,
    kolom: opsi.kolom,
    baris: opsi.baris,
  });
  return {
    isi,
    namaFile: `${opsi.namaFileDasar}.xlsx`,
    tipeKonten: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  };
}

/** Kirim berkas PDF/Excel hasil ekspor sebagai unduhan (dipakai controller). */
export function kirimBerkas(res: Response, berkas: { isi: Buffer; namaFile: string; tipeKonten: string }) {
  res.setHeader("Content-Type", berkas.tipeKonten);
  res.setHeader("Content-Disposition", `attachment; filename="${berkas.namaFile}"`);
  res.status(200).send(berkas.isi);
}
