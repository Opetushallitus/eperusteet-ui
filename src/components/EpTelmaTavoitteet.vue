<template>
  <VueDraggable
    v-model="rivit"
    v-bind="dragOptions"
    tag="div"
  >
    <div
      v-for="(rivi, index) in rivit"
      :key="rivi.key"
      class="flex flex-wrap gap-4 pb-2"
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
      <div class="flex-[11] min-w-0">
        <div
          v-if="rivi.type === 'otsikko'"
          class="mb-1"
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
      </div>
      <div class="w-1/12 self-end">
        <button
          type="button"
          class="default-icon clickable mt-1"
          :disabled="index === 0 && rivit[1]?.type === 'tavoite'"
          :aria-label="$t(rivi.type === 'otsikko' ? 'poista-valiotsikko' : 'poista-tavoite')"
          @click="poistaRivi(rivi)"
        >
          <EpMaterialIcon icon-shape="outlined">
            delete
          </EpMaterialIcon>
        </button>
      </div>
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
import { computed, ref } from 'vue';
import { VueDraggable, type MoveEvent } from 'vue-draggable-plus';
import type { KoulutuksenOsaDto } from '@shared/api/eperusteet';
import EpInput from '@shared/components/forms/EpInput.vue';
import EpButton from '@shared/components/EpButton/EpButton.vue';
import EpMaterialIcon from '@shared/components/EpMaterialIcon/EpMaterialIcon.vue';

type Ryhma = NonNullable<NonNullable<KoulutuksenOsaDto['tavoiteryhmat']>[number]>;
type Tavoite = NonNullable<Ryhma['tavoitteet']>[number];
type Rivi = { key: number; type: 'tavoite'; tavoite: Tavoite }
  | { key: number; type: 'otsikko'; ryhma: Ryhma };

const props = defineProps<{
  tavoiteryhmat: Ryhma[];
}>();
const emit = defineEmits<{
  update: [tavoiteryhmat: Ryhma[]];
}>();

let nextKey = 0;
const tavoiteRivi = (tavoite: Tavoite): Rivi => ({ key: nextKey++, type: 'tavoite', tavoite });
const otsikkoRivi = (ryhma: Ryhma): Rivi => ({ key: nextKey++, type: 'otsikko', ryhma });
const state = ref<Rivi[]>(props.tavoiteryhmat.flatMap(ryhma => [
  otsikkoRivi(ryhma),
  ...(ryhma.tavoitteet || []).map(tavoiteRivi),
]));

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

function tallennaRivit() {
  const ryhmat: (Ryhma & { tavoitteet: Tavoite[] })[] = [];
  for (const rivi of state.value) {
    if (rivi.type === 'otsikko') {
      ryhmat.push({ ...rivi.ryhma, tavoitteet: [] });
    }
    else {
      ryhmat[ryhmat.length - 1].tavoitteet.push(rivi.tavoite);
    }
  }
  emit('update', ryhmat);
}

const rivit = computed({
  get: () => state.value,
  set: (value: Rivi[]) => {
    state.value = value;
    tallennaRivit();
  },
});

function paivitaRivi(rivi: Rivi, value: Tavoite) {
  if (rivi.type === 'otsikko') {
    rivi.ryhma = { ...rivi.ryhma, otsikko: value };
  }
  else {
    rivi.tavoite = value;
  }
  tallennaRivit();
}

function poistaRivi(rivi: Rivi) {
  rivit.value = state.value.filter(item => item.key !== rivi.key);
}

function lisaaTavoite() {
  rivit.value = [...state.value, tavoiteRivi({})];
}

function lisaaOtsikko() {
  rivit.value = [...state.value, otsikkoRivi({ otsikko: {}, tavoitteet: [] })];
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
  padding-left: 1.75rem;
}

.tavoite-merkki {
  position: absolute;
  top: 0.5rem;
  left: 0.5rem;
}
</style>
