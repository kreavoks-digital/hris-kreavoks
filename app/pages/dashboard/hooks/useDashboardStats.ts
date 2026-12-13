import type { DashboardStats } from '../types'

// Keadaan awal dan saat fetch gagal harus jujur kosong, bukan angka dummy.
const emptyStats = (): DashboardStats => ({
  totalHadir: '—',
  kehadiranRate: '—',
  tidakHadir: '—',
  tidakHadirTrend: '—',
  logbookTerisi: '—',
  logbookTrend: '—',
  sisaMasaKerja: '—',
  sisaMasaKerjaLabel: '',
  totalHadirCount: 0,
  totalIzinCount: 0
})

export const useDashboardStats = () => {
  const stats = ref<DashboardStats>(emptyStats())
  const statsError = ref<string | null>(null)

  const fetchStats = async () => {
    try {
      const api = useApi()
      const res: any = await api('/dashboard/stats')
      if (!res?.data) throw new Error('Respons statistik kosong')
      const data: DashboardStats = { ...emptyStats(), ...res.data }

      // Backend menginisialisasi kehadiranRate dan logbookTerisi ke 100%
      // dan hanya menghitungnya bila profil punya startDate + endDate.
      // Penanda tanpa tanggal kontrak: sisaMasaKerja "Lifetime" tanpa label.
      // Sembunyikan angka 100% itu dan tampilkan keadaan belum ada data.
      const hasContractDates = !(data.sisaMasaKerja === 'Lifetime' && !data.sisaMasaKerjaLabel)
      if (!hasContractDates) {
        data.kehadiranRate = 'Belum ada data'
        data.logbookTerisi = 'Belum ada data'
        data.logbookTrend = '—'
        data.tidakHadir = '—'
        data.tidakHadirTrend = '—'
      }

      stats.value = data
      statsError.value = null
    } catch (err: any) {
      console.error('Failed to fetch stats', err)
      stats.value = emptyStats()
      statsError.value = err?.data?.message || 'Gagal memuat statistik dashboard.'
    }
  }

  return { stats, statsError, fetchStats }
}
