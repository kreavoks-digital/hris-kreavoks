<template>
  <div class="max-w-4xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
    <!-- Header Section -->
    <div class="flex items-center justify-between">
      <div class="flex items-center gap-4">
        <Button variant="ghost" size="icon" @click="navigateTo('/employee')" class="rounded-full w-10 text-slate-400 hover:text-kv-black hover:bg-slate-100">
          <ArrowLeft class="h-5 w-5" />
        </Button>
        <div>
          <h1 class="text-2xl font-semibold text-kv-black">Tambah Karyawan</h1>
          <p class="text-slate-400 text-sm">Lengkapi formulir di bawah untuk mendaftarkan karyawan baru.</p>
        </div>
      </div>
    </div>

    <form @submit.prevent="submitForm" class="space-y-8">
      <!-- Data Pribadi -->
      <Card class="border border-slate-100 overflow-hidden bg-white/50 backdrop-blur-sm rounded-3xl">
        <CardHeader class="bg-slate-50/50 border-b border-slate-100">
          <div class="flex items-center gap-2">
            <UserCircle class="h-5 w-5 text-kv-primary" />
            <CardTitle class="text-lg font-semibold text-kv-black">Data Pribadi</CardTitle>
          </div>
          <CardDescription class="text-slate-400">Informasi identitas dan kontak personil karyawan.</CardDescription>
        </CardHeader>
        <CardContent class="p-6">
          <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div class="space-y-2">
              <Label for="npk" class="text-slate-600 font-medium ml-1">NPK (Nomor Pegawai Kreavoks)</Label>
              <Input id="npk" v-model="formData.npk" placeholder="Contoh: KV-0016 (opsional)" class="border-slate-200 focus:ring-kv-primary" />
            </div>
            <div class="space-y-2">
              <Label for="name" class="text-slate-600 font-medium ml-1">Nama Lengkap</Label>
              <Input id="name" v-model="formData.name" required placeholder="Nama lengkap sesuai KTP" class="border-slate-200 focus:ring-kv-primary" />
            </div>
            <div class="space-y-2">
              <Label for="email" class="text-slate-600 font-medium ml-1">Alamat Email</Label>
              <Input id="email" v-model="formData.email" type="email" required placeholder="email@kreavoks.com" class="border-slate-200 focus:ring-kv-primary" />
            </div>
            <div class="space-y-2">
              <Label for="phone" class="text-slate-600 font-medium ml-1">No. Telepon / WhatsApp</Label>
              <Input id="phone" v-model="formData.phone" required placeholder="08xxxxxxxxxx" class="border-slate-200 focus:ring-kv-primary" />
            </div>
            <div v-if="formData.roleName === 'INTERN'" class="space-y-2">
              <Label for="institution" class="text-slate-600 font-medium ml-1">Institusi / Universitas</Label>
              <Input id="institution" v-model="formData.institution" placeholder="Asal kampus atau sekolah (opsional)" class="border-slate-200 focus:ring-kv-primary" />
            </div>
            <div class="space-y-2 md:col-span-2">
              <Label for="address" class="text-slate-600 font-medium ml-1">Alamat Domisili</Label>
              <Input id="address" v-model="formData.address" required placeholder="Alamat lengkap saat ini" class="border-slate-200 focus:ring-kv-primary" />
            </div>
          </div>
        </CardContent>
      </Card>

      <!-- Data Pekerjaan -->
      <Card class="border border-slate-100 overflow-hidden bg-white/50 backdrop-blur-sm rounded-3xl">
        <CardHeader class="bg-slate-50/50 border-b border-slate-100">
          <div class="flex items-center gap-2">
            <Briefcase class="h-5 w-5 text-kv-primary" />
            <CardTitle class="text-lg font-semibold text-kv-black">Data Pekerjaan</CardTitle>
          </div>
          <CardDescription class="text-slate-400">Detail penempatan departemen dan status kepegawaian.</CardDescription>
        </CardHeader>
        <CardContent class="p-6">
          <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div class="space-y-2">
              <Label for="roleName" class="text-slate-600 font-medium ml-1">Role Sistem</Label>
              <Select v-model="formData.roleName">
                <SelectTrigger class="rounded-3xl h-11 border-slate-200 focus:ring-kv-primary">
                  <SelectValue placeholder="Pilih Role" />
                </SelectTrigger>
                <SelectContent class="rounded-3xl">
                  <SelectItem value="INTERN">Intern / Magang</SelectItem>
                  <SelectItem value="MENTOR">Mentor / Karyawan</SelectItem>
                  <SelectItem value="ADMIN">Admin</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div class="space-y-2">
              <Label for="department" class="text-slate-600 font-medium ml-1">Departemen</Label>
              <Select v-model="formData.department">
                <SelectTrigger class="rounded-3xl h-11 border-slate-200 focus:ring-kv-primary">
                  <SelectValue placeholder="Pilih Departemen" />
                </SelectTrigger>
                <SelectContent class="rounded-3xl">
                  <SelectItem v-for="dept in departments" :key="dept.value" :value="dept.value">
                    {{ dept.label }}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div class="space-y-2">
              <Label for="position" class="text-slate-600 font-medium ml-1">Jabatan / Posisi</Label>
              <Select v-if="availablePositions.length > 0" v-model="formData.position">
                <SelectTrigger class="rounded-3xl h-11 border-slate-200 focus:ring-kv-primary">
                  <SelectValue placeholder="Pilih Posisi" />
                </SelectTrigger>
                <SelectContent class="rounded-3xl">
                  <SelectItem v-for="pos in availablePositions" :key="pos.value" :value="pos.value">
                    {{ pos.label }}
                  </SelectItem>
                </SelectContent>
              </Select>
              <Input v-else id="position" v-model="formData.position" required placeholder="Jabatan spesifik" class="border-slate-200 focus:ring-kv-primary rounded-3xl h-11" />
            </div>
            <div class="space-y-2">
              <Label for="joinDate" class="text-slate-600 font-medium ml-1">Tanggal Mulai Kontrak</Label>
              <Input id="joinDate" v-model="formData.joinDate" type="date" class="border-slate-200 focus:ring-kv-primary" />
            </div>
            <div class="space-y-2">
              <Label for="endDate" class="text-slate-600 font-medium ml-1">Tanggal Selesai Kontrak</Label>
              <Input id="endDate" v-model="formData.endDate" type="date" class="border-slate-200 focus:ring-kv-primary" />
              <p class="text-xs text-slate-400 ml-1">Kosongkan bila karyawan tetap (lifetime). Isi keduanya agar persentase kehadiran di dashboard terhitung.</p>
            </div>
            <div class="space-y-2 md:col-span-2">
              <Label for="password" class="text-slate-600 font-medium ml-1">Password Awal</Label>
              <div class="flex flex-wrap items-center gap-2">
                <div class="relative flex-1 min-w-[220px]">
                  <Input id="password" v-model="formData.password" :type="showPassword ? 'text' : 'password'" required minlength="8" autocomplete="new-password" placeholder="Minimal 8 karakter" class="border-slate-200 focus:ring-kv-primary pr-11" />
                  <Button type="button" variant="ghost" size="icon" class="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8 text-slate-400" :aria-label="showPassword ? 'Sembunyikan password' : 'Tampilkan password'" @click="showPassword = !showPassword">
                    <EyeOff v-if="showPassword" class="h-4 w-4" />
                    <Eye v-else class="h-4 w-4" />
                  </Button>
                </div>
                <Button type="button" variant="outline" class="gap-2 border-slate-200" @click="generatePassword">
                  <RefreshCw class="h-4 w-4" /> Buat Acak
                </Button>
                <Button type="button" variant="outline" class="gap-2 border-slate-200" :disabled="!formData.password" @click="copyPassword">
                  <Copy class="h-4 w-4" /> Salin
                </Button>
              </div>
              <p class="text-xs text-slate-400 ml-1">Sampaikan password awal ini ke karyawan baru dan minta ia menggantinya setelah login pertama.</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <!-- Form Actions -->
      <div class="flex items-center justify-end gap-4 p-4">
        <Button type="button" variant="ghost" class="px-6 text-slate-500 hover:text-kv-black" @click="navigateTo('/employee')">Batal</Button>
        <Button type="submit" class="w-full sm:w-48 gap-2 bg-kv-primary hover:bg-kv-primary/90 text-white border-none" :disabled="loading">
          <Save v-if="!loading" class="h-4 w-4" />
          <RefreshCw v-else class="h-4 w-4 animate-spin" />
          {{ loading ? "Menyimpan..." : "Simpan Data" }}
        </Button>
      </div>
    </form>
  </div>
</template>

<script setup lang="ts">
import {
  ArrowLeft,
  Save,
  RefreshCw,
  UserCircle,
  Briefcase,
  Eye,
  EyeOff,
  Copy
} from 'lucide-vue-next'
import { Button } from '~/components/ui/button'
import { Input } from '~/components/ui/input'
import { Label } from '~/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '~/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '~/components/ui/select'
import { toast } from 'vue-sonner'

definePageMeta({
  layout: "default",
  middleware: ["auth", "admin"],
});

const loading = ref(false);

const showPassword = ref(false);

const formData = ref({
  npk: "",
  name: "",
  email: "",
  phone: "",
  institution: "",
  address: "",
  roleName: "",
  department: "",
  position: "",
  joinDate: "",
  endDate: "",
  password: "",
});

const departmentGroups: Record<string, string[]> = {
  "Kreavoks Development Team (KDT)": ["UI/UX Designer", "Web Developer", "Wordpress Developer", "Project Manager"],
  "Kreavoks Creative Team (KCT)": ["Design Graphis", "Content Creator", "Sosmed Specialist", "Video Editor"],
  "Kreavoks Management Team (KMT)": ["HR/HC"],
  "Kreavoks Collaboration Mentor (KCM)": ["Mentor"],
  "Lainnya": []
};

const departments = Object.keys(departmentGroups).map(k => ({ value: k, label: k }));

const availablePositions = computed(() => {
  if (!formData.value.department) return [];
  return departmentGroups[formData.value.department]?.map(p => ({ value: p, label: p })) ?? [];
});

watch(() => formData.value.department, () => {
  formData.value.position = ""; // Reset position when department changes
});

const generatePassword = () => {
  // Password awal acak yang kuat; ditampilkan agar admin bisa menyampaikannya.
  const groups = ["ABCDEFGHJKLMNPQRSTUVWXYZ", "abcdefghijkmnpqrstuvwxyz", "23456789", "!@#$%*?"]
  const all = groups.join("")
  const pick = (chars: string) => {
    const buf = new Uint32Array(1)
    crypto.getRandomValues(buf)
    return chars[buf[0] % chars.length]
  }
  const chars = groups.map(pick)
  while (chars.length < 14) chars.push(pick(all))
  // Fisher-Yates dengan sumber acak kriptografis
  for (let i = chars.length - 1; i > 0; i--) {
    const buf = new Uint32Array(1)
    crypto.getRandomValues(buf)
    const j = buf[0] % (i + 1)
    ;[chars[i], chars[j]] = [chars[j], chars[i]]
  }
  formData.value.password = chars.join("")
  showPassword.value = true
}

const copyPassword = async () => {
  try {
    await navigator.clipboard.writeText(formData.value.password)
    toast.success("Password awal tersalin")
  } catch {
    toast.warning("Gagal menyalin", { description: "Salin password awal secara manual dari kolomnya." })
  }
}

const submitForm = async () => {
  if (!formData.value.roleName || !formData.value.department) {
    toast.warning("Peringatan", {
      description: "Mohon pilih role sistem dan departemen"
    })
    return
  }
  if (formData.value.password.length < 8) {
    toast.warning("Peringatan", {
      description: "Password awal minimal 8 karakter"
    })
    return
  }
  if (formData.value.joinDate && formData.value.endDate && formData.value.endDate < formData.value.joinDate) {
    toast.warning("Peringatan", {
      description: "Tanggal selesai kontrak tidak boleh sebelum tanggal mulai"
    })
    return
  }

  loading.value = true;
  try {
    const api = useApi();
    // Kontrak POST /users: email, password, roleName, fullName wajib;
    // phone/institution/address/department/position/status opsional.
    const res: any = await api("/users", {
      method: "POST",
      body: {
        email: formData.value.email.trim(),
        password: formData.value.password,
        roleName: formData.value.roleName,
        fullName: formData.value.name.trim(),
        phone: formData.value.phone || undefined,
        institution: formData.value.roleName === "INTERN" ? (formData.value.institution || undefined) : undefined,
        address: formData.value.address || undefined,
        department: formData.value.department,
        position: formData.value.position || undefined,
        status: "ACTIVE",
      },
    });

    // NPK dan tanggal kontrak tidak diterima POST /users; simpan lewat PUT /users/:id.
    const newId = res?.data?.id
    const profilePatch: Record<string, string> = {}
    if (formData.value.npk) profilePatch.npk = formData.value.npk
    if (formData.value.joinDate) profilePatch.startDate = formData.value.joinDate
    if (formData.value.endDate) profilePatch.endDate = formData.value.endDate
    if (newId && Object.keys(profilePatch).length > 0) {
      try {
        await api(`/users/${newId}`, { method: "PUT", body: profilePatch })
      } catch (patchError) {
        console.error("User created but profile patch failed:", patchError)
        toast.warning("Akun dibuat, detail belum tersimpan", {
          description: `Akun ${formData.value.name} berhasil dibuat, tetapi NPK/tanggal kontrak gagal disimpan. Lengkapi lewat halaman Edit.`
        })
        navigateTo("/employee")
        return
      }
    }

    toast.success("Berhasil", {
      description: `Karyawan ${formData.value.name} berhasil ditambahkan!`
    });
    navigateTo("/employee");
  } catch (error: any) {
    console.error("Error adding employee:", error);
    toast.error("Gagal", {
      description: error?.data?.message || "Terjadi kesalahan saat menambahkan karyawan"
    });
  } finally {
    loading.value = false;
  }
};
</script>
