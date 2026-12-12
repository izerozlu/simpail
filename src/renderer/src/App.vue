<script setup lang="ts">
import { ref } from 'vue';
import InboxView from '@renderer/components/InboxView.vue';
import MessageView from '@renderer/components/MessageView.vue';

// The inbox stays mounted (hidden) while a message is open, so its pages and
// position are kept when the user goes back.
const openMessageId = ref<string | null>(null);
</script>

<template>
  <InboxView v-show="openMessageId === null" @open-message="openMessageId = $event" />
  <MessageView
    v-if="openMessageId !== null"
    :message-id="openMessageId"
    @back="openMessageId = null"
  />
</template>
