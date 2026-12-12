<script setup lang="ts">
import { computed, watch } from 'vue';
import EmailBodyFrame from '@renderer/components/EmailBodyFrame.vue';
import { useMessage } from '@renderer/composables/useMessage';
import { findRemoteImageUrls } from '@renderer/helpers/email-document.helper';
import { formatDate, formatSender } from '@renderer/helpers/message-format.helper';

const props = defineProps<{ messageId: string }>();
const emit = defineEmits<{ back: [] }>();

const messageState = useMessage();

const remoteImageUrls = computed(() => {
  const htmlBody = messageState.message.value?.htmlBody ?? null;
  return htmlBody === null ? [] : findRemoteImageUrls(htmlBody);
});

const showRemoteImagesBar = computed(
  () => remoteImageUrls.value.length > 0 && !messageState.hasLoadedRemoteImages.value,
);

watch(
  () => props.messageId,
  (messageId) => {
    void messageState.load(messageId);
  },
  { immediate: true },
);
</script>

<template>
  <main class="flex h-screen flex-col bg-white text-neutral-900">
    <header class="border-b border-neutral-200 px-6 py-4">
      <button
        type="button"
        class="text-sm text-neutral-500 hover:text-neutral-900"
        @click="emit('back')"
      >
        ← Inbox
      </button>
      <template v-if="messageState.message.value">
        <h1 class="mt-3 text-xl font-semibold">
          {{ messageState.message.value.subject || '(no subject)' }}
        </h1>
        <div class="mt-1 flex items-baseline gap-2 text-sm">
          <span class="font-medium">{{ formatSender(messageState.message.value.from) }}</span>
          <span v-if="messageState.message.value.from?.name" class="truncate text-neutral-500">
            {{ messageState.message.value.from.address }}
          </span>
          <time
            class="ml-auto whitespace-nowrap text-neutral-500"
            :datetime="messageState.message.value.receivedAt"
          >
            {{ formatDate(messageState.message.value.receivedAt) }}
          </time>
        </div>
      </template>
    </header>

    <p
      v-if="messageState.errorMessage.value"
      class="border-b border-red-200 bg-red-50 px-6 py-2 text-sm text-red-700"
    >
      {{ messageState.errorMessage.value }}
    </p>

    <div
      v-if="showRemoteImagesBar"
      class="flex items-center gap-3 border-b border-neutral-200 bg-neutral-50 px-6 py-2 text-sm text-neutral-600"
    >
      <span
        >Images from the web are hidden. Loading them tells the sender you opened this email.</span
      >
      <button
        type="button"
        class="ml-auto font-medium whitespace-nowrap text-neutral-900 hover:underline disabled:text-neutral-400"
        :disabled="messageState.isLoadingRemoteImages.value"
        @click="messageState.loadRemoteImages(remoteImageUrls)"
      >
        {{ messageState.isLoadingRemoteImages.value ? 'Loading images…' : 'Load images' }}
      </button>
    </div>

    <section class="min-h-0 flex-1">
      <p v-if="messageState.isLoading.value" class="p-6 text-neutral-500">Loading…</p>
      <EmailBodyFrame
        v-else-if="messageState.message.value?.htmlBody"
        :html="messageState.message.value.htmlBody"
        :inline-images="messageState.message.value.inlineImages"
        :remote-images="messageState.remoteImages.value"
      />
      <pre
        v-else-if="messageState.message.value?.textBody"
        class="h-full overflow-y-auto p-6 font-sans text-sm whitespace-pre-wrap"
        >{{ messageState.message.value.textBody }}</pre>
      <p v-else-if="messageState.message.value" class="p-6 text-neutral-500">
        This message has no content.
      </p>
    </section>
  </main>
</template>
