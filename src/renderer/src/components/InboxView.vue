<script setup lang="ts">
import { onMounted } from 'vue';
import { useInbox } from '@renderer/composables/useInbox';
import type { EmailAddressView } from '@shared/ipc/mail/types/email-address-view';

const inbox = useInbox();

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

const formatSender = (from: EmailAddressView | null): string =>
  from === null ? '(unknown sender)' : (from.name ?? from.address);

const formatDate = (isoDate: string): string => dateFormat.format(new Date(isoDate));

onMounted(() => {
  void inbox.start();
});
</script>

<template>
  <main class="flex h-screen flex-col bg-white text-neutral-900">
    <header class="flex items-center gap-3 border-b border-neutral-200 px-4 py-3">
      <h1 class="text-lg font-semibold">Inbox</h1>
      <template v-if="inbox.state.value === 'ready'">
        <span class="text-sm text-neutral-500">Page {{ inbox.pageIndex.value + 1 }}</span>
        <div class="ml-auto flex gap-2">
          <button
            class="rounded border border-neutral-200 px-3 py-1 text-sm hover:bg-neutral-100 disabled:opacity-40"
            :disabled="inbox.isLoading.value"
            @click="inbox.refresh"
          >
            Refresh
          </button>
          <button
            class="rounded border border-neutral-200 px-3 py-1 text-sm hover:bg-neutral-100 disabled:opacity-40"
            :disabled="!inbox.hasPreviousPage.value || inbox.isLoading.value"
            @click="inbox.previousPage"
          >
            Previous
          </button>
          <button
            class="rounded border border-neutral-200 px-3 py-1 text-sm hover:bg-neutral-100 disabled:opacity-40"
            :disabled="!inbox.hasNextPage.value || inbox.isLoading.value"
            @click="inbox.nextPage"
          >
            Next
          </button>
        </div>
      </template>
    </header>

    <p
      v-if="inbox.errorMessage.value"
      class="border-b border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700"
    >
      {{ inbox.errorMessage.value }}
    </p>

    <section
      v-if="inbox.state.value !== 'ready'"
      class="flex flex-1 flex-col items-center justify-center gap-4"
    >
      <p class="text-neutral-500">
        {{
          inbox.state.value === 'checking'
            ? 'Checking account…'
            : inbox.state.value === 'connecting'
              ? 'Finish sign-in in your browser.'
              : 'Connect a Gmail account to see your inbox.'
        }}
      </p>
      <button
        v-if="inbox.state.value === 'disconnected'"
        class="rounded-full bg-neutral-900 px-5 py-2 text-sm font-semibold text-white hover:bg-neutral-700"
        @click="inbox.connect"
      >
        Connect Gmail
      </button>
    </section>

    <ul v-else class="flex-1 overflow-y-auto">
      <li
        v-if="inbox.isLoading.value && inbox.currentPage.value === null"
        class="p-4 text-neutral-500"
      >
        Loading…
      </li>
      <li v-else-if="inbox.currentPage.value?.items.length === 0" class="p-4 text-neutral-500">
        No messages.
      </li>
      <li
        v-for="message in inbox.currentPage.value?.items ?? []"
        :key="message.id"
        class="grid grid-cols-[12rem_1fr_auto] gap-3 border-b border-neutral-100 px-4 py-2 hover:bg-neutral-50"
      >
        <span
          class="truncate"
          :class="message.isUnread ? 'font-semibold text-neutral-900' : 'text-neutral-600'"
        >
          {{ formatSender(message.from) }}
        </span>
        <span class="truncate">
          <span :class="message.isUnread ? 'font-semibold' : ''">
            {{ message.subject || '(no subject)' }}
          </span>
          <span class="text-neutral-400"> · {{ message.snippet }}</span>
        </span>
        <time class="text-sm whitespace-nowrap text-neutral-500" :datetime="message.receivedAt">
          {{ formatDate(message.receivedAt) }}
        </time>
      </li>
    </ul>
  </main>
</template>
