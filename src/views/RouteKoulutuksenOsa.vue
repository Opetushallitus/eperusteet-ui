<template>
  <EpEditointi
    v-if="store"
    :store="store"
    :versionumero="versionumero"
  >
    <template #header="{ data }">
      <h2 class="!m-0">
        {{ $kaanna(data.nimiKoodi ? data.nimiKoodi.nimi : data.nimi) || $t('nimeton-koulutuksen-osa') }}
      </h2>
    </template>
    <template #default="{ data, isEditing, validation }">
      <div class="flex flex-wrap gap-4 mb-4">
        <div class="w-full">
          <EpFormGroup
            :label="$t('koulutustyyppi')"
            required
          >
            <p
              v-if="isEditing"
              class="font-size-08"
            >
              {{ $t('koulutustyyppi-info') }}
            </p>
            <template v-if="isEditing">
              <EpRadio
                v-for="type in koulutusOsanKoulutustyypit"
                :key="type"
                v-model="data.koulutusOsanKoulutustyyppi"
                class="ml-1"
                :value="type"
                name="koulutustyyppi"
                :validation="validation.koulutusOsanKoulutustyyppi"
              >
                {{ $t(koulutustyyppiLabel(type)) }}
              </EpRadio>
            </template>
            <template v-else>
              {{ $t(koulutustyyppiLabel(data.koulutusOsanKoulutustyyppi)) }}
            </template>
            <p
              v-if="!isEditing && !data.koulutusOsanKoulutustyyppi"
              class="font-italic"
            >
              {{ $t('ei-asetettu') }}
            </p>
          </EpFormGroup>
        </div>
      </div>
      <div class="flex flex-wrap gap-4 mb-4">
        <div class="md:w-1/2">
          <EpFormGroup
            :label="$t('koulutuksen-osan-nimi')"
            required
          >
            <EpKoodistoSelect
              v-model="data.nimiKoodi"
              :store="koodisto"
              :is-editing="isEditing"
              :nayta-arvo="false"
              @add="onNimiKoodiAdd()"
            >
              <template #default="{ open }">
                <EpInputGroup>
                  <ep-input
                    :model-value="data.nimi && !data.nimiKoodi ? $kaanna(data.nimi) : (data.nimiKoodi ? $kaanna(data.nimiKoodi.nimi) : '')"
                    :is-editing="true"
                    :class="{ 'font-italic': data.nimi && !data.nimiKoodi }"
                    disabled
                  />
                  <template #append>
                    <ep-button
                      variant="primary"
                      @click="open"
                    >
                      {{ $t('hae-koodistosta') }}
                    </ep-button>
                  </template>
                </EpInputGroup>
              </template>
              <template #empty>
                <div v-if="data.nimi">
                  {{ $kaanna(data.nimi) }}
                </div>
              </template>
            </EpKoodistoSelect>
          </EpFormGroup>
        </div>
        <div class="md:w-1/3">
          <EpFormGroup
            :label="$t('laajuus')"
            required
          >
            <div
              v-if="isEditing || !isEditing && laajuusAnnettu"
              class="flex items-center"
            >
              <EpInput
                v-model="data.laajuusMinimi"
                :is-editing="isEditing"
                :validation="validation.laajuusMinimi"
                type="number"
                :min="0"
              />
              <span :class="isEditing ? 'mx-3' : 'mx-1'">-</span>
              <EpInput
                v-model="data.laajuusMaksimi"
                :is-editing="isEditing"
                :validation="validation.laajuusMaksimi"
                type="number"
                :min="data.laajuusMinimi"
              />
              <span class="ml-2">{{ $t(koulutuksenOsaLaajuusYksikko(koulutustyyppi)) }}</span>
            </div>
            <p
              v-else-if="!isEditing"
              class="font-italic"
            >
              {{ $t('ei-asetettu') }}
            </p>
          </EpFormGroup>
        </div>
      </div>
      <div class="flex flex-wrap gap-4 mb-4">
        <div class="w-full">
          <EpFormGroup
            :label="$t('opintojen-tyyppi')"
            required
          >
            <template v-if="isEditing">
              <EpRadio
                v-for="type in koulutusOsanTyypit"
                :key="type"
                v-model="data.koulutusOsanTyyppi"
                class="ml-1"
                :value="type"
                name="koulutusOsanTyyppi"
                :validation="validation.koulutusOsanTyyppi"
              >
                {{ $t(type) }}
              </EpRadio>
            </template>
            <template v-else>
              {{ $t(data.koulutusOsanTyyppi) }}
            </template>
            <p
              v-if="!isEditing && !data.koulutusOsanTyyppi"
              class="font-italic"
            >
              {{ $t('ei-asetettu') }}
            </p>
          </EpFormGroup>
        </div>
      </div>
      <div class="flex flex-wrap gap-4 mb-4">
        <div class="md:w-5/6">
          <EpFormGroup :label="$t('kuvaus')">
            <EpContent
              v-if="isEditing || !isEditing && data.kuvaus"
              v-model="data.kuvaus"
              layout="normal"
              :is-editable="isEditing"
              :kuva-handler="kuvaHandler"
            />
            <EpAlert
              v-if="!isEditing && !data.kuvaus"
              :text="$t('ei-sisaltoa')"
            />
          </EpFormGroup>
        </div>
      </div>
      <hr>
      <div class="flex flex-wrap gap-4">
        <div class="md:w-5/6">
          <h3 class="mb-4">
            {{ $t(koulutuksenOsaTavoitteetOtsikko(koulutustyyppi)) }}
          </h3>
          <EpFormGroup :label="$t('opiskelija')">
            <EpTelmaTavoitteet
              v-if="isEditing && koulutustyyppi === Koulutustyyppi.telmavalmentava"
              :tavoitteet="data.tavoitteet"
              :tavoiteryhmat="data.tavoiteryhmat"
              @update="(tavoitteet, tavoiteryhmat) => { data.tavoitteet = tavoitteet; data.tavoiteryhmat = tavoiteryhmat; }"
            />
            <template v-else-if="isEditing">
              <VueDraggable
                v-bind="tavoitteetOptions"
                v-model="data.tavoitteet"
                tag="div"
              >
                <div
                  v-for="(tavoite, i) in data.tavoitteet"
                  :key="tavoite.id"
                  class="flex flex-wrap gap-4 pb-2"
                >
                  <div class="flex-[11] min-w-0">
                    <EpInput
                      v-model="data.tavoitteet[i]"
                      :is-editing="isEditing"
                      :disabled="tavoite.uri !== undefined"
                    >
                      <template #left>
                        <div class="order-handle m-1">
                          <EpMaterialIcon>drag_indicator</EpMaterialIcon>
                        </div>
                      </template>
                    </EpInput>
                  </div>
                  <div class="w-1/12">
                    <div
                      class="default-icon clickable mt-1"
                      @click="onRemoveListItem(tavoite, 'tavoitteet')"
                    >
                      <EpMaterialIcon icon-shape="outlined">
                        delete
                      </EpMaterialIcon>
                    </div>
                  </div>
                </div>
              </VueDraggable>
              <EpButton
                variant="outline"
                icon="add"
                @click="onAddListItem('tavoitteet')"
              >
                {{ $t('lisaa-tavoite') }}
              </EpButton>
            </template>
            <template v-else>
              <ul v-if="data.tavoitteet.length > 0">
                <li
                  v-for="tavoite in data.tavoitteet"
                  :key="tavoite.id"
                >
                  {{ $kaanna(tavoite) }}
                </li>
              </ul>
              <template v-if="koulutustyyppi === Koulutustyyppi.telmavalmentava && data.tavoiteryhmat.length > 0">
                <div
                  v-for="(ryhma, ryhmaIndex) in data.tavoiteryhmat"
                  :key="ryhma.id ?? ryhmaIndex"
                  class="mb-4"
                >
                  <h4 class="text-primary">
                    {{ $kaanna(ryhma.otsikko) }}
                  </h4>
                  <ul>
                    <li
                      v-for="(tavoite, tavoiteIndex) in ryhma.tavoitteet"
                      :key="tavoite.id ?? tavoiteIndex"
                    >
                      {{ $kaanna(tavoite) }}
                    </li>
                  </ul>
                </div>
              </template>
              <p
                v-if="data.tavoitteet.length === 0 && (koulutustyyppi !== Koulutustyyppi.telmavalmentava || data.tavoiteryhmat.length === 0)"
                class="font-italic"
              >
                {{ $t('ei-asetettu') }}
              </p>
            </template>
          </EpFormGroup>
        </div>
      </div>
      <template v-if="isEditing || koulutustyyppi !== Koulutustyyppi.telmavalmentava || (data.laajaAlaisenOsaamisenKuvaus && hasContent($kaanna(data.laajaAlaisenOsaamisenKuvaus, false, false)))">
        <hr>
        <div class="flex flex-wrap gap-4">
          <div class="md:w-5/6">
            <EpFormGroup>
              <template #label>
                <h3>{{ $t('laaja-alainen-osaaminen') }}</h3>
              </template>
              <EpContent
                v-if="isEditing || !isEditing && data.laajaAlaisenOsaamisenKuvaus"
                v-model="data.laajaAlaisenOsaamisenKuvaus"
                layout="normal"
                :is-editable="isEditing"
                :kuva-handler="kuvaHandler"
              />
              <EpAlert
                v-if="!isEditing && !data.laajaAlaisenOsaamisenKuvaus"
                :text="$t('ei-sisaltoa')"
              />
            </EpFormGroup>
          </div>
        </div>
      </template>
      <hr>
      <div class="flex flex-wrap gap-4">
        <div class="md:w-5/6">
          <EpFormGroup>
            <template #label>
              <h3>{{ $t('keskeinen-sisalto') }}</h3>
            </template>
            <EpContent
              v-if="isEditing || !isEditing && data.keskeinenSisalto"
              v-model="data.keskeinenSisalto"
              layout="normal"
              :is-editable="isEditing"
              :kuva-handler="kuvaHandler"
            />
            <EpAlert
              v-if="!isEditing && !data.keskeinenSisalto"
              :text="$t('ei-sisaltoa')"
            />
          </EpFormGroup>
        </div>
      </div>
      <hr>
      <div class="flex flex-wrap gap-4">
        <div class="md:w-5/6">
          <EpFormGroup>
            <template #label>
              <h3>{{ $t('arviointi') }}</h3>
            </template>
            <EpContent
              v-if="isEditing || !isEditing && data.arvioinninKuvaus"
              v-model="data.arvioinninKuvaus"
              layout="normal"
              :is-editable="isEditing"
              :kuva-handler="kuvaHandler"
            />
            <EpAlert
              v-if="!isEditing && !data.arvioinninKuvaus"
              :text="$t('ei-sisaltoa')"
            />
          </EpFormGroup>
        </div>
      </div>
    </template>
  </EpEditointi>
</template>

<script setup lang="ts">
import { ref, computed, watch, inject, useTemplateRef } from 'vue';
import { useRoute } from 'vue-router';
import * as _ from 'lodash';
import { VueDraggable } from 'vue-draggable-plus';
import { PerusteStore } from '@/stores/PerusteStore';
import { KoulutuksenOsaStore } from '@/stores/KoulutuksenOsaStore';
import { KuvaStore } from '@/stores/KuvaStore';
import { EditointiStore } from '@shared/components/EpEditointi/EditointiStore';
import EpSpinner from '@shared/components/EpSpinner/EpSpinner.vue';
import EpEditointi from '@shared/components/EpEditointi/EpEditointi.vue';
import EpKoodistoSelect from '@shared/components/EpKoodistoSelect/EpKoodistoSelect.vue';
import { getKoodistoSivutettuna, KoodistoSelectStore } from '@shared/components/EpKoodistoSelect/KoodistoSelectStore';
import EpContent from '@shared/components/EpContent/EpContent.vue';
import EpButton from '@shared/components/EpButton/EpButton.vue';
import EpInput from '@shared/components/forms/EpInput.vue';
import EpAlert from '@shared/components/EpAlert/EpAlert.vue';
import {
  KoulutuksenOsaDtoKoulutusOsanKoulutustyyppiEnum,
  KoulutuksenOsaDtoKoulutusOsanTyyppiEnum,
} from '@shared/api/eperusteet';
import EpMaterialIcon from '@shared/components/EpMaterialIcon/EpMaterialIcon.vue';
import { $t, $kaanna } from '@shared/utils/globals';
import { koulutuksenOsaLaajuusYksikko, koulutuksenOsaTavoitteetOtsikko } from '@shared/utils/perusteet';
import EpRadio from '@shared/components/forms/EpRadio.vue';
import EpFormGroup from '@shared/components/forms/EpFormGroup.vue';
import EpInputGroup from '@shared/components/EpInputGroup/EpInputGroup.vue';
import { Koulutustyyppi } from '@shared/tyypit';
import EpTelmaTavoitteet from '@/components/EpTelmaTavoitteet.vue';

const props = defineProps<{
  perusteStore: PerusteStore;
}>();

const route = useRoute();
const store = ref<EditointiStore | null>(null);

const perusteId = computed(() => {
  return props.perusteStore.perusteId.value;
});

const versionumero = computed(() => {
  return _.toNumber(route.query.versionumero);
});

const koulutuksenosaId = computed(() => {
  return route.params.koulutuksenosaId;
});

const kuvaHandler = inject('kuvaHandler');

const telmaKoulutusOsanKoulutustyyppi = 'telma';

const koulutusOsanKoulutustyypit = computed((): string[] => {
  return [
    _.toLower(KoulutuksenOsaDtoKoulutusOsanKoulutustyyppiEnum.TUTKINTOKOULUTUKSEENVALMENTAVA),
    ...(koulutustyyppi.value === Koulutustyyppi.telmavalmentava ? [telmaKoulutusOsanKoulutustyyppi] : []),
    _.toLower(KoulutuksenOsaDtoKoulutusOsanKoulutustyyppiEnum.PERUSOPETUS),
    _.toLower(KoulutuksenOsaDtoKoulutusOsanKoulutustyyppiEnum.LUKIOKOULUTUS),
    _.toLower(KoulutuksenOsaDtoKoulutusOsanKoulutustyyppiEnum.AMMATILLINENKOULUTUS),
  ];
});

const koulutusOsanTyypit = computed((): string[] => {
  return [
    _.toLower(KoulutuksenOsaDtoKoulutusOsanTyyppiEnum.YHTEINEN),
    _.toLower(KoulutuksenOsaDtoKoulutusOsanTyyppiEnum.VALINNAINEN),
  ];
});

const defaultDragOptions = computed(() => {
  return {
    animation: 300,
    emptyInsertThreshold: 10,
    handle: '.order-handle',
    disabled: !store.value?.isEditing,
    ghostClass: 'dragged',
  };
});

const tavoitteetOptions = computed(() => {
  return {
    ...defaultDragOptions.value,
    group: {
      name: 'tavoitteet',
    },
  };
});

const laajuusAnnettu = computed(() => {
  return !_.isNull(store.value?.data.laajuusMinimi) && !_.isNull(store.value?.data.laajuusMaksimi);
});

// Initialize koodisto
const koodisto = new KoodistoSelectStore({
  koodisto: 'koulutuksenosattuva',
  async query(query: string, sivu = 0, koodisto: string) {
    return await getKoodistoSivutettuna(koodisto, query, sivu) as any;
  },
});

const fetch = async () => {
  await props.perusteStore.blockUntilInitialized();
  const tkstore = new KoulutuksenOsaStore(
    perusteId.value!,
    Number(koulutuksenosaId.value),
    versionumero.value,
  );
  store.value = new EditointiStore(tkstore);
};

const onAddListItem = (array: string): void => {
  if (!store.value) return;

  store.value.setData({
    ...store.value.data,
    [array]: [
      ..._.get(store.value.data, array),
      {},
    ],
  });
};

const onRemoveListItem = (rowToRemove: any, array: string) => {
  if (!store.value) return;

  store.value.setData({
    ...store.value.data,
    [array]: _.filter(_.get(store.value.data, array), rivi => rivi !== rowToRemove),
  });
};

const storeData = computed({
  get() {
    return store.value?.data;
  },
  set(data) {
    store.value?.setData(data);
  },
});

const onNimiKoodiAdd = () => {
  storeData.value = {
    ...storeData.value,
    nimi: getNimiValueFromNimiKooodi(storeData.value.nimiKoodi),
  };
};

const getNimiValueFromNimiKooodi = (nimiKoodi: any) => {
  if (!nimiKoodi?.nimi) return {};

  const julkaisukielet = props.perusteStore.julkaisukielet.value;
  const sourceLang = _.includes(julkaisukielet as string[], 'fi') ? 'fi' : julkaisukielet[0];
  return julkaisukielet.reduce((obj, key) => ({ ...obj, [key]: nimiKoodi.nimi?.[sourceLang] }), {});
};

// Watch for changes in koulutuksenosaId
watch(koulutuksenosaId, async (id, oldId) => {
  if (!id || id === oldId) {
    return;
  }
  await fetch();
}, { immediate: true });

// Watch for changes in versionumero
watch(versionumero, async () => {
  await fetch();
});
const koulutustyyppi = computed(() => props.perusteStore.peruste.value?.koulutustyyppi);

function koulutustyyppiLabel(type: string) {
  return type === telmaKoulutusOsanKoulutustyyppi ? Koulutustyyppi.telmavalmentava : type;
}

function hasContent(html?: string) {
  const element = document.createElement('template');
  element.innerHTML = html || '';
  return !!element.content.textContent?.trim() || !!element.content.querySelector('img, table');
}

</script>

<style scoped lang="scss">

</style>
