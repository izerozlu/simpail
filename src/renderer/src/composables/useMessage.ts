import { ref, shallowRef } from 'vue';
import type { MessageDetailView } from '@shared/ipc/mail/types/message-detail-view';

// One full message for the detail page.
export const useMessage = () => {
  const message = shallowRef<MessageDetailView | null>(null);
  const errorMessage = ref<string | null>(null);
  const isLoading = ref(false);

  const load = async (messageId: string): Promise<void> => {
    isLoading.value = true;
    message.value = null;
    const ipcResult = await window.mail.getMessage({ messageId });
    message.value = ipcResult.ok ? ipcResult.value : null;
    errorMessage.value = ipcResult.ok ? null : ipcResult.error.message;
    isLoading.value = false;
  };

  return { message, errorMessage, isLoading, load };
};
