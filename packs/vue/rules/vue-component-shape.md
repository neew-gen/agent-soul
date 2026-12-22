---
description: "Shape of a Vue component: order, props, computed, handler names"
paths:
  - "**/*.vue"
---

# Vue component shape

1. `<script setup lang="ts">` → `<template>` → `<style scoped>`. One component per file.
2. Props: `const { id, title } = defineProps<{ … }>()`, inline type. A reused type moves to the project's types folder.
3. Functions in `<script setup>` are arrow functions only: `const save = () => {}`.
   Order in the script: imports → constants → `defineModel` → props → emits → composables → `ref` → `computed` → methods → lifecycle hooks.
   An empty line between these blocks, none inside a block.
4. A derived value is `computed`, not `watch`. `watch` is only for a side effect.
5. Handler names are verbs: `selectGroup`, no `on` or `handle`. A one-liner goes straight into the template.
6. `v-for` has a stable `:key` and does not share an element with `v-if`. No `v-html`.
7. Conditional classes through `:class`, no libraries.
8. A number field: while the person types, do not insert the maximum, minimum, 0 or a neighbour's value.
   On input only filter characters, bounds apply on blur or submit.
9. A page has one root element, otherwise transitions break.

More: the `vue-best-practices` skill.
