<script setup lang="ts">
import {
  Search,
  X,
  Loader2,
  FolderKanban,
  CheckSquare,
  CalendarDays,
  FileText,
} from 'lucide-vue-next'
import { useColleagueSearch, type ContentSearchKind } from '~/composables/useColleagueSearch'
import { getStatusConfig } from '~/composables/usePresence'
import StatusIndicator from '~/components/shared/StatusIndicator.vue'

const {
  searchQuery,
  searchResults,
  contentResults,
  isSearching,
  isSearchModalOpen,
  closeSearchModal,
  handleQueryInput,
  viewProfile,
} = useColleagueSearch()

const router = useRouter()
const inputRef = ref<HTMLInputElement | null>(null)

const hasResults = computed(() => searchResults.value.length > 0 || contentResults.value.length > 0)

const contentGroups = computed(() => {
  const definitions: { kind: ContentSearchKind; label: string; icon: any }[] = [
    { kind: 'project', label: 'Proyek', icon: FolderKanban },
    { kind: 'task', label: 'Tugas', icon: CheckSquare },
    { kind: 'event', label: 'Agenda', icon: CalendarDays },
    { kind: 'letter', label: 'Surat', icon: FileText },
  ]
  return definitions
    .map((definition) => ({
      ...definition,
      items: contentResults.value.filter((item) => item.kind === definition.kind),
    }))
    .filter((group) => group.items.length > 0)
})

const openContent = (route: string) => {
  closeSearchModal()
  router.push(route)
}

// Focus input saat modal dibuka
watch(isSearchModalOpen, (isOpen) => {
  if (isOpen) {
    nextTick(() => {
      inputRef.value?.focus()
    })
  }
})

// Shortcut Keyboard: Ctrl+K / Cmd+K & Escape
onMounted(() => {
  const onKeyDown = (e: KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault()
      isSearchModalOpen.value = !isSearchModalOpen.value
    } else if (e.key === 'Escape' && isSearchModalOpen.value) {
      closeSearchModal()
    }
  }
  window.addEventListener('keydown', onKeyDown)
  onUnmounted(() => {
    window.removeEventListener('keydown', onKeyDown)
  })
})
</script>

<template>
  <Transition name="fade">
    <div
      v-if="isSearchModalOpen"
      class="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 bg-background/80 backdrop-blur-sm"
      @click.self="closeSearchModal"
    >
      <div
        class="w-full max-w-xl bg-card border border-border rounded-3xl overflow-hidden flex flex-col"
        role="dialog"
        aria-modal="true"
      >
        <!-- Search Input Bar -->
        <div class="flex items-center px-4 py-3 border-b border-border gap-3">
          <Search class="w-6 h-6 text-muted-foreground shrink-0" />
          <input
            ref="inputRef"
            :value="searchQuery"
            type="text"
            placeholder="Cari karyawan, proyek, tugas, agenda, atau surat..."
            class="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
            @input="handleQueryInput(($event.target as HTMLInputElement).value)"
          />
          <Loader2 v-if="isSearching" class="w-6 h-6 text-kv-primary animate-spin shrink-0" />
          <button
            @click="closeSearchModal"
            class="p-1 rounded-full text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
            aria-label="Tutup pencarian"
          >
            <X class="w-6 h-6" />
          </button>
        </div>

        <!-- Results / Suggestions List -->
        <div class="max-h-[480px] overflow-y-auto p-2">
          <!-- Loading state -->
          <div v-if="isSearching && !hasResults" class="py-10 text-center">
            <Loader2 class="w-6 h-6 text-kv-primary animate-spin mx-auto mb-2" />
            <p class="text-sm text-muted-foreground">Mencari...</p>
          </div>

          <!-- Empty search input state -->
          <div
            v-else-if="!searchQuery.trim()"
            class="py-10 text-center px-4 text-muted-foreground space-y-1"
          >
            <Search class="w-8 h-8 mx-auto opacity-30 mb-2" />
            <p class="text-sm font-medium text-foreground">Cari apa saja di HRIS</p>
            <p class="text-sm text-muted-foreground">
              Karyawan, proyek, tugas, agenda, dan surat dalam satu pencarian.
            </p>
          </div>

          <!-- No results found -->
          <div
            v-else-if="!hasResults"
            class="py-10 text-center px-4 text-muted-foreground space-y-1"
          >
            <Search class="w-8 h-8 mx-auto opacity-30 mb-2" />
            <p class="text-sm font-medium text-foreground">Tidak ditemukan</p>
            <p class="text-sm text-muted-foreground">
              Coba kata kunci lain atau periksa ejaannya.
            </p>
          </div>

          <template v-else>
            <!-- Karyawan -->
            <div v-if="searchResults.length > 0">
              <p class="px-3 pt-2 pb-1 text-xs font-semibold text-muted-foreground">Karyawan</p>
              <div class="space-y-1">
                <button
                  v-for="colleague in searchResults"
                  :key="colleague.id"
                  class="w-full flex items-center justify-between p-3 rounded-2xl hover:bg-accent text-left transition-colors"
                  @click="viewProfile(colleague.id)"
                >
                  <div class="flex items-center gap-3 min-w-0">
                    <!-- Avatar with status dot, satu-satunya badge status -->
                    <div class="relative shrink-0">
                      <div
                        class="w-12 h-12 rounded-full border border-border flex items-center justify-center bg-muted text-foreground text-sm font-semibold overflow-hidden"
                      >
                        <img
                          :src="`https://api.dicebear.com/7.x/avataaars/svg?seed=${colleague.fullName}`"
                          :alt="colleague.fullName"
                          class="w-full h-full object-cover"
                        />
                      </div>
                      <div class="absolute -bottom-0.5 -right-0.5">
                        <StatusIndicator :status="colleague.effectiveStatus" size="xl" />
                      </div>
                    </div>

                    <div class="min-w-0">
                      <div class="flex items-center gap-2">
                        <span class="text-sm font-semibold text-foreground truncate">
                          {{ colleague.fullName }}
                        </span>
                        <span
                          v-if="colleague.isSelf"
                          class="px-2 py-0.5 rounded-full bg-kv-primary/10 text-kv-primary text-xs font-medium shrink-0"
                        >
                          Anda
                        </span>
                      </div>
                      <div class="flex items-center gap-2 text-xs text-muted-foreground truncate mt-0.5">
    <span>{{ colleague.position }}</span>
                        <span>•</span>
    <span>{{ colleague.department }}</span>
                      </div>
                    </div>
                  </div>

                  <!-- Label status teks saja, ikonnya cukup di avatar -->
                  <span
                    :class="[
                      'shrink-0 text-right ml-3 hidden sm:block text-xs font-medium',
                      getStatusConfig(colleague.effectiveStatus).text,
                    ]"
                  >
                    {{ getStatusConfig(colleague.effectiveStatus).label }}
                  </span>
                </button>
              </div>
            </div>

            <!-- Konten: proyek, tugas, agenda, surat -->
            <div v-for="group in contentGroups" :key="group.kind">
              <p class="px-3 pt-3 pb-1 text-xs font-semibold text-muted-foreground">
                {{ group.label }}
              </p>
              <div class="space-y-1">
                <button
                  v-for="item in group.items"
                  :key="`${item.kind}-${item.id}`"
                  class="w-full flex items-center gap-3 p-3 rounded-2xl hover:bg-accent text-left transition-colors"
                  @click="openContent(item.route)"
                >
                  <span
                    class="w-12 h-12 rounded-full border border-border bg-muted flex items-center justify-center shrink-0"
                  >
                    <component :is="group.icon" class="w-6 h-6 text-muted-foreground" />
                  </span>
                  <span class="min-w-0">
                    <span class="block text-sm font-semibold text-foreground truncate">
                      {{ item.title }}
                    </span>
                    <span v-if="item.subtitle" class="block text-xs text-muted-foreground truncate mt-0.5">
                      {{ item.subtitle }}
                    </span>
                  </span>
                </button>
              </div>
            </div>
          </template>
        </div>

        <!-- Footer / Keyboard hint -->
        <div class="px-4 py-2.5 bg-muted/30 border-t border-border flex items-center justify-end text-xs text-muted-foreground">
          <div class="flex items-center gap-1">
            <kbd class="px-1.5 py-0.5 rounded bg-muted border border-border text-xs">Esc</kbd>
            <span>untuk menutup</span>
          </div>
        </div>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.15s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
