<script setup lang="ts">
import { computed } from 'vue';
import { buildEmailDocument } from '@renderer/helpers/email-document.helper';
import type { InlineImageView } from '@shared/ipc/mail/types/inline-image-view';
import type { RemoteImageView } from '@shared/ipc/mail/types/remote-image-view';

// Shows untrusted email HTML. The HTML is sanitized, and the iframe sandbox
// blocks scripts and gives the email an opaque origin, so it cannot reach the
// app page or `window.mail`. Only popups are allowed, for links.
const props = defineProps<{
  html: string;
  inlineImages: ReadonlyArray<InlineImageView>;
  remoteImages: ReadonlyArray<RemoteImageView>;
}>();

const emailDocument = computed(() =>
  buildEmailDocument(props.html, props.inlineImages, props.remoteImages),
);
</script>

<template>
  <iframe
    :srcdoc="emailDocument"
    sandbox="allow-popups"
    referrerpolicy="no-referrer"
    title="Email content"
    class="size-full border-0 bg-white"
  />
</template>
