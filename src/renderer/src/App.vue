<script setup lang="ts">
import Versions from '@renderer/components/Versions.vue';
</script>

<template>
  <main
    class="flex h-screen flex-col items-center justify-center gap-4 bg-neutral-950 text-neutral-100 select-none"
  >
    <img alt="logo" class="size-32" src="@renderer/assets/electron.svg" draggable="false" />
    <p class="text-sm font-semibold text-neutral-400">Powered by electron-vite</p>
    <h1 class="text-center text-3xl font-bold">
      Build an Electron app with
      <span class="text-emerald-400">Vue</span>
      and
      <span class="text-sky-400">TypeScript</span>
    </h1>
    <p class="text-neutral-400">
      Press <code class="rounded bg-neutral-800 px-1.5 py-0.5 font-mono text-sm">F12</code> to open
      DevTools
    </p>
    <a
      href="https://electron-vite.org/"
      target="_blank"
      rel="noreferrer"
      class="rounded-full bg-neutral-800 px-5 py-2 text-sm font-semibold hover:bg-neutral-700"
    >
      Documentation
    </a>
    <Versions />
  </main>
</template>
