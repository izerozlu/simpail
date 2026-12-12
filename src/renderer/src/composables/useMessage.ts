import { ref, shallowRef } from 'vue';
import type { MessageDetailView } from '@shared/ipc/mail/types/message-detail-view';
import type { RemoteImageView } from '@shared/ipc/mail/types/remote-image-view';

// One full message for the detail page. Remote images load only when the user
// asks, because loading them tells the sender that the message was opened.
export const useMessage = () => {
  const message = shallowRef<MessageDetailView | null>(null);
  const errorMessage = ref<string | null>(null);
  const isLoading = ref(false);
  const remoteImages = shallowRef<ReadonlyArray<RemoteImageView>>([]);
  const isLoadingRemoteImages = ref(false);
  const hasLoadedRemoteImages = ref(false);

  const load = async (messageId: string): Promise<void> => {
    isLoading.value = true;
    message.value = null;
    remoteImages.value = [];
    hasLoadedRemoteImages.value = false;
    const ipcResult = await window.mail.getMessage({ messageId });
    message.value = ipcResult.ok ? ipcResult.value : null;
    errorMessage.value = ipcResult.ok ? null : ipcResult.error.message;
    isLoading.value = false;
  };

  const loadRemoteImages = async (urls: ReadonlyArray<string>): Promise<void> => {
    const messageId = message.value?.id;
    isLoadingRemoteImages.value = true;
    const ipcResult = await window.mail.loadRemoteImages({ urls });
    // The user can open another message while the images load.
    const isSameMessage = message.value?.id === messageId;
    remoteImages.value = ipcResult.ok && isSameMessage ? ipcResult.value : remoteImages.value;
    hasLoadedRemoteImages.value = ipcResult.ok && isSameMessage;
    errorMessage.value = ipcResult.ok ? errorMessage.value : ipcResult.error.message;
    isLoadingRemoteImages.value = false;
  };

  return {
    message,
    errorMessage,
    isLoading,
    remoteImages,
    isLoadingRemoteImages,
    hasLoadedRemoteImages,
    load,
    loadRemoteImages,
  };
};
