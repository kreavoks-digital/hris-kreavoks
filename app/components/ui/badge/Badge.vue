<script setup lang="ts">
import { Badge as KreaBadge } from "@kreavoks/kreaui"

defineOptions({
  inheritAttrs: false
})

interface BadgeWrapperProps {
  type?: 'label' | 'notification' | 'hint'
  variant?: string
  size?: 'sm' | 'md' | 'lg'
  rounded?: 'sm' | 'md' | 'lg' | 'full'
  appearance?: 'soft' | 'solid'
  iconOnly?: boolean
  class?: string
}

const props = withDefaults(defineProps<BadgeWrapperProps>(), {
  variant: 'primary',
  size: 'sm'
})
</script>

<template>
  <KreaBadge
    v-bind="$attrs"
    :type="props.type"
    :variant="props.variant === 'destructive' ? 'error' : props.variant"
    :size="props.size"
    :rounded="props.rounded"
    :appearance="props.appearance"
    :icon-only="props.iconOnly"
    :class="props.class"
  >
    <slot />
  </KreaBadge>
</template>
