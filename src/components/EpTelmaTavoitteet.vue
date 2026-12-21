<template>
  <VueDraggable
    v-model="rivit"
    v-bind="dragOptions"
    tag="div"
  >
    <div
      v-for="(rivi, index) in rivit"
      :key="rivi.key"
      class="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 pb-2"
      :class="{
        'valiotsikko-rivi': rivi.type === 'otsikko',
        'tavoite-rivi': rivi.type === 'tavoite',
      }"
    >
      <span
        v-if="rivi.type === 'tavoite'"
        aria-hidden="true"
        class="tavoite-merkki"
      >&bull;</span>
      <div
        v-if="rivi.type === 'otsikko'"
        class="col-span-2 mb-1"
      >
        {{ $t('tavoitteen-valiotsikko') }}
      </div>
      <EpInput
        :model-value="rivi.type === 'otsikko' ? rivi.ryhma.otsikko : rivi.tavoite"
        :is-editing="true"
        :disabled="rivi.type === 'tavoite' && rivi.tavoite.uri !== undefined"
        :placeholder="rivi.type === 'otsikko' ? $t('tavoitteen-valiotsikko') : ''"
        :aria-label="$t(rivi.type === 'otsikko' ? 'tavoitteen-valiotsikko' : 'tavoite-otsikko')"
        @update:model-value="paivitaRivi(rivi, $event)"
      >
        <template #left>
          <div class="order-handle m-1">
            <EpMaterialIcon>drag_indicator</EpMaterialIcon>
          </div>
        </template>
      </EpInput>
      <button
        type="button"
        class="default-icon clickable flex items-center justify-center"
        :disabled="index === 0 && rivit[1]?.type === 'tavoite'"
        :aria-label="$t(rivi.type === 'otsikko' ? 'poista-valiotsikko' : 'poista-tavoite')"
        @click="poistaRivi(rivi)"
      >
        <EpMaterialIcon icon-shape="outlined">
          delete
        </EpMaterialIcon>
      </button>
    </div>
  </VueDraggable>
  <div class="flex flex-wrap gap-2">
    <EpButton
      variant="outline"
      icon="add"
      @click="lisaaOtsikko"
    >
      {{ $t('lisaa-valiotsikko') }}
    </EpButton>
    <EpButton
      variant="outline"
      icon="add"
      :disabled="rivit.length === 0"
      @click="lisaaTavoite"
    >
      {{ $t('lisaa-tavoite') }}
    </EpButton>
  </div>
</template>
<script setup lang="ts">
import { computed, toRaw } from 'vue';
import { VueDraggable, type MoveEvent } from 'vue-draggable-plus';
import type { KoulutuksenOsaDto } from '@shared/api/eperusteet';
import EpInput from '@shared/components/forms/EpInput.vue';
import EpButton from '@shared/components/EpButton/EpButton.vue';
import EpMaterialIcon from '@shared/components/EpMaterialIcon/EpMaterialIcon.vue';

type Ryhma = NonNullable<NonNullable<KoulutuksenOsaDto['tavoiteryhmat']>[number]>;
type Tavoite = NonNullable<Ryhma['tavoitteet']>[number];
type Rivi = { key: string; type: 'tavoite'; tavoite: Tavoite }
  | { key: string; type: 'otsikko'; ryhma: Ryhma };

const tavoiteryhmat = defineModel<Ryhma[]>({ required: true });

const riviavaimet = new WeakMap<object, string>();

function tempKey(obj: object) {
  const data = toRaw(obj);
  const key = riviavaimet.get(data) ?? crypto.randomUUID();
  riviavaimet.set(data, key);
  return key;
}

const dragOptions = {
  animation: 300,
  handle: '.order-handle',
  ghostClass: 'dragged',
  onMove({ from, dragged, related, willInsertAfter }: MoveEvent) {
    const ensimmainen = from.firstElementChild === dragged ? dragged.nextElementSibling : from.firstElementChild;
    const uusiEnsimmainen = related === ensimmainen && !willInsertAfter ? dragged : ensimmainen;
    return !uusiEnsimmainen?.classList.contains('tavoite-rivi');
  },
};

const rivit = computed<Rivi[]>({
  get: () => tavoiteryhmat.value.flatMap(ryhma => [
    { key: tempKey(ryhma), type: 'otsikko' as const, ryhma },
    ...(ryhma.tavoitteet || []).map(tavoite => ({ key: tempKey(tavoite), type: 'tavoite' as const, tavoite })),
  ]),
  set: (value) => {
    const ryhmat: (Ryhma & { tavoitteet: Tavoite[] })[] = [];
    for (const rivi of value) {
      if (rivi.type === 'otsikko') {
        const ryhma = { ...rivi.ryhma, tavoitteet: [] };
        riviavaimet.set(ryhma, rivi.key || crypto.randomUUID());
        ryhmat.push(ryhma);
      }
      else {
        riviavaimet.set(toRaw(rivi.tavoite), rivi.key || crypto.randomUUID());
        ryhmat[ryhmat.length - 1].tavoitteet.push(rivi.tavoite);
      }
    }
    tavoiteryhmat.value = ryhmat;
  },
});

function paivitaRivi(rivi: Rivi, value: Tavoite) {
  rivit.value = rivit.value.map((r): Rivi => {
    if (r.key !== rivi.key) {
      return r;
    }
    return r.type === 'otsikko'
      ? { ...r, ryhma: { ...r.ryhma, otsikko: value } }
      : { ...r, tavoite: value };
  });
}

function poistaRivi(rivi: Rivi) {
  rivit.value = rivit.value.filter(r => r.key !== rivi.key);
}

function lisaaTavoite() {
  rivit.value = [...rivit.value, { key: '', type: 'tavoite', tavoite: {} }];
}

function lisaaOtsikko() {
  rivit.value = [...rivit.value, { key: '', type: 'otsikko', ryhma: { otsikko: {}, tavoitteet: [] } }];
}
</script>

<style scoped lang="scss">
@import '@shared/styles/_variables.scss';

.valiotsikko-rivi {
  margin: 1rem 0 0.5rem;
  padding: 0.75rem;
  border-left: 4px solid $blue3;
  background-color: rgba($lightBlue2, 0.45);
}

.tavoite-rivi {
  position: relative;
  padding-right: 0.75rem;
  padding-left: 1.75rem;
}

.tavoite-merkki {
  position: absolute;
  top: 0.5rem;
  left: 0.5rem;
}
</style>
