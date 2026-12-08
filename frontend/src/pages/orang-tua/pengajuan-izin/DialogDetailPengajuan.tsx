import { RincianPengajuan } from '@/components/bersama/izin/RincianPengajuan'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import type { PengajuanIzin } from '@/services/izinService'

// TODO(desain): dialog rincian permohonan tidak ada di mockup.
export function DialogDetailPengajuan({ pengajuan, onTutup }: { pengajuan: PengajuanIzin | null; onTutup: () => void }) {
  return (
    <Dialog open={pengajuan !== null} onOpenChange={(buka) => !buka && onTutup()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-lg">
        <DialogTitle className="text-lg font-semibold">Rincian Permohonan Izin</DialogTitle>
        <DialogDescription>Status verifikasi dan catatan dari wali kelas.</DialogDescription>
        {pengajuan && <RincianPengajuan pengajuan={pengajuan} />}
      </DialogContent>
    </Dialog>
  )
}
