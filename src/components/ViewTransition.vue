<script setup>
import { flushPendingScroll } from '../router/scroll'

defineProps({
  transitionKey: {
    type: [String, Number],
    required: true,
  },
  appear: {
    type: Boolean,
    default: false,
  },
  mode: {
    type: String,
    default: 'out-in',
  },
  tag: {
    type: String,
    default: 'div',
  },
})
</script>

<template>
  <Transition
    name="view-fade"
    :appear="appear"
    :mode="mode"
    @after-leave="flushPendingScroll"
  >
    <component
      :is="tag"
      :key="transitionKey"
    >
      <slot />
    </component>
  </Transition>
</template>
