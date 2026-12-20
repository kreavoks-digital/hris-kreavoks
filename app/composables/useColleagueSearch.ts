export interface ColleagueSearchResult {
  id: number
  email: string
  role: string
  fullName: string
  phone: string | null
  department: string
  position: string
  npk: string
  lastActiveAt: string | null
  customStatus: string | null
  statusMessage: string | null
  effectiveStatus: 'AVAILABLE' | 'BUSY' | 'DND' | 'BE_RIGHT_BACK' | 'AWAY' | 'OFFLINE'
  isSelf: boolean
}

export type ContentSearchKind = 'project' | 'task' | 'event' | 'letter'

export interface ContentSearchResult {
  kind: ContentSearchKind
  id: string
  title: string
  subtitle: string
  route: string
}

interface ContentIndexItem extends ContentSearchResult {
  haystack: string
}

let searchDebounceTimeout: any = null
let searchSequence = 0

// Indeks konten (proyek, tugas, agenda, surat) diambil sekali lalu
// difilter di klien, supaya global search tidak memanggil empat
// endpoint di setiap ketikan. Di-refresh paling cepat tiap 60 detik.
let contentIndex: ContentIndexItem[] = []
let contentIndexFetchedAt = 0
let contentIndexInFlight: Promise<ContentIndexItem[]> | null = null
const CONTENT_INDEX_TTL_MS = 60_000
const CONTENT_LIMIT_PER_GROUP = 5

const normalize = (value: unknown) => String(value ?? '').toLowerCase()

const matchesQuery = (haystack: string, query: string) =>
  query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((term) => haystack.includes(term))

const formatEventDate = (value: unknown) => {
  if (!value) return ''
  const date = new Date(String(value))
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
}

export const useColleagueSearch = () => {
  const api = useApi()

  const searchQuery = useState<string>('colleague_search_query', () => '')
  const searchResults = useState<ColleagueSearchResult[]>('colleague_search_results', () => [])
  const contentResults = useState<ContentSearchResult[]>('global_search_content_results', () => [])
  const isSearching = useState<boolean>('colleague_is_searching', () => false)
  const isSearchModalOpen = useState<boolean>('colleague_search_modal_open', () => false)

  const activeProfileUserId = useState<number | null>('active_profile_user_id', () => null)
  const isProfileModalOpen = useState<boolean>('colleague_profile_modal_open', () => false)

  const fetchContentIndex = async (): Promise<ContentIndexItem[]> => {
    if (contentIndex.length > 0 && Date.now() - contentIndexFetchedAt < CONTENT_INDEX_TTL_MS) {
      return contentIndex
    }
    if (contentIndexInFlight) return contentIndexInFlight

    contentIndexInFlight = (async () => {
      // Endpoint yang tidak boleh diakses role tertentu (mis. surat)
      // cukup menghasilkan grup kosong, bukan menggagalkan pencarian.
      const [projects, tasks, events, letters] = await Promise.allSettled([
        api('/projects'),
        api('/tasks'),
        api('/events'),
        api('/letters'),
      ])

      const items: ContentIndexItem[] = []
      const listOf = (result: PromiseSettledResult<any>) =>
        result.status === 'fulfilled' && Array.isArray(result.value?.data) ? result.value.data : []

      for (const project of listOf(projects)) {
        items.push({
          kind: 'project',
          id: String(project.id),
          title: project.name || 'Proyek tanpa nama',
          subtitle: [project.clientName, project.category].filter(Boolean).join(' • '),
          route: `/projects?q=${encodeURIComponent(project.name || '')}`,
          haystack: normalize(
            [project.name, project.clientName, project.description, project.category, project.code].join(' ')
          ),
        })
      }

      for (const task of listOf(tasks)) {
        items.push({
          kind: 'task',
          id: String(task.id),
          title: task.title || 'Tugas tanpa judul',
          subtitle: [task.status, ...(Array.isArray(task.tags) ? task.tags : [])].filter(Boolean).join(' • '),
          route: task.projectId ? `/kanban?project=${encodeURIComponent(task.projectId)}` : '/kanban',
          haystack: normalize(
            [task.title, task.description, task.status, ...(Array.isArray(task.tags) ? task.tags : [])].join(' ')
          ),
        })
      }

      for (const event of listOf(events)) {
        items.push({
          kind: 'event',
          id: String(event.id),
          title: event.title || 'Agenda tanpa judul',
          subtitle: [formatEventDate(event.startDate), event.location].filter(Boolean).join(' • '),
          route: '/calendar',
          haystack: normalize([event.title, event.description, event.location, event.type].join(' ')),
        })
      }

      for (const letter of listOf(letters)) {
        items.push({
          kind: 'letter',
          id: String(letter.id),
          title: letter.title || 'Surat tanpa judul',
          subtitle: letter.type || '',
          route: '/letters/template',
          haystack: normalize([letter.title, letter.type].join(' ')),
        })
      }

      contentIndex = items
      contentIndexFetchedAt = Date.now()
      return items
    })()

    try {
      return await contentIndexInFlight
    } finally {
      contentIndexInFlight = null
    }
  }

  const executeSearch = async (q: string) => {
    const trimmed = (q || '').trim()
    const sequence = ++searchSequence
    if (!trimmed) {
      searchResults.value = []
      contentResults.value = []
      isSearching.value = false
      return
    }

    isSearching.value = true
    try {
      const [people, index] = await Promise.all([
        api(`/users/search?q=${encodeURIComponent(trimmed)}`).catch(() => null),
        fetchContentIndex().catch(() => [] as ContentIndexItem[]),
      ])
      // Abaikan respons lama kalau user sudah mengetik query berikutnya.
      if (sequence !== searchSequence) return

      searchResults.value = people?.success && Array.isArray(people.data) ? people.data : []

      const perGroup = new Map<ContentSearchKind, number>()
      contentResults.value = index
        .filter((item) => matchesQuery(item.haystack, trimmed))
        .filter((item) => {
          const count = perGroup.get(item.kind) || 0
          if (count >= CONTENT_LIMIT_PER_GROUP) return false
          perGroup.set(item.kind, count + 1)
          return true
        })
        .map(({ haystack, ...item }) => item)
    } catch {
      if (sequence === searchSequence) {
        searchResults.value = []
        contentResults.value = []
      }
    } finally {
      if (sequence === searchSequence) {
        isSearching.value = false
      }
    }
  }

  const handleQueryInput = (q: string) => {
    searchQuery.value = q
    if (searchDebounceTimeout) {
      clearTimeout(searchDebounceTimeout)
    }
    searchDebounceTimeout = setTimeout(() => {
      executeSearch(q)
    }, 300)
  }

  const openSearchModal = () => {
    isSearchModalOpen.value = true
  }

  const closeSearchModal = () => {
    isSearchModalOpen.value = false
  }

  const viewProfile = (userId: number) => {
    activeProfileUserId.value = userId
    isProfileModalOpen.value = true
    isSearchModalOpen.value = false
  }

  const closeProfileModal = () => {
    isProfileModalOpen.value = false
    activeProfileUserId.value = null
  }

  return {
    searchQuery,
    searchResults,
    contentResults,
    isSearching,
    isSearchModalOpen,
    activeProfileUserId,
    isProfileModalOpen,
    handleQueryInput,
    executeSearch,
    openSearchModal,
    closeSearchModal,
    viewProfile,
    closeProfileModal,
  }
}
