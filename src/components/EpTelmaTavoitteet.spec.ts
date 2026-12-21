import { mount } from '@vue/test-utils';
import { reactive } from 'vue';
import type { KoulutuksenOsaDto } from '@shared/api/eperusteet';
import { globalStubs } from '@shared/utils/__tests__/stubs';
import EpTelmaTavoitteet from './EpTelmaTavoitteet.vue';

function render(tavoiteryhmat: NonNullable<KoulutuksenOsaDto['tavoiteryhmat']> = []) {
  const wrapper = mount(EpTelmaTavoitteet, {
    props: {
      modelValue: reactive(tavoiteryhmat),
      'onUpdate:modelValue': (value) => {
        wrapper.setProps({ modelValue: reactive(value) });
      },
    },
    global: {
      ...globalStubs,
      stubs: {
        ...globalStubs.stubs,
        VueDraggable: {
          name: 'VueDraggable',
          props: ['modelValue', 'onMove'],
          emits: ['update:modelValue'],
          template: '<div><slot /></div>',
        },
        EpInput: {
          props: ['modelValue'],
          emits: ['update:modelValue'],
          template: '<input :value="modelValue?.fi" @input="$emit(\'update:modelValue\', { ...modelValue, fi: $event.target.value })">',
        },
        EpButton: { template: '<button @click="$emit(\'click\')"><slot /></button>', emits: ['click'] },
      },
    },
  });
  return wrapper;
}

describe('TELMA objectives editor', () => {
  it('requires a subtitle before adding an objective', async () => {
    const wrapper = render();
    const addObjective = wrapper.findAll('button').find(button => button.text() === 'lisaa-tavoite')!;
    expect(addObjective.attributes('disabled')).toBeDefined();
    expect(wrapper.find('input[type="radio"]').exists()).toBe(false);

    await wrapper.findAll('button').find(button => button.text() === 'lisaa-valiotsikko')!.trigger('click');
    const otsikko = wrapper.get('input[aria-label="tavoitteen-valiotsikko"]');
    await otsikko.setValue('Otsikko');
    expect(wrapper.get('input[aria-label="tavoitteen-valiotsikko"]').element).toBe(otsikko.element);
    expect(addObjective.attributes('disabled')).toBeUndefined();
    await addObjective.trigger('click');
    const tavoite = wrapper.get('input[aria-label="tavoite-otsikko"]');
    await tavoite.setValue('Tavoite');
    expect(wrapper.get('input[aria-label="tavoite-otsikko"]').element).toBe(tavoite.element);
    expect(wrapper.emitted('update:modelValue')!.at(-1)).toEqual([
      [{ otsikko: { fi: 'Otsikko' }, tavoitteet: [{ fi: 'Tavoite' }] }],
    ]);

    await wrapper.get('button[aria-label="poista-tavoite"]').trigger('click');
    await wrapper.get('button[aria-label="poista-valiotsikko"]').trigger('click');
    expect(wrapper.emitted('update:modelValue')!.at(-1)).toEqual([[]]);
    expect(addObjective.attributes('disabled')).toBeDefined();
  });

  it('rejects drag positions that would leave an objective before the first subtitle', () => {
    const wrapper = render([
      { otsikko: { fi: 'A' }, tavoitteet: [{ fi: 'Yksi' }] },
      { otsikko: { fi: 'B' }, tavoitteet: [{ fi: 'Kaksi' }] },
    ]);
    const draggable = wrapper.getComponent({ name: 'VueDraggable' });
    const onMove = draggable.props('onMove');
    const [ensimmainen, toinen] = wrapper.findAll('.valiotsikko-rivi').map(rivi => rivi.element);
    const [tavoite] = wrapper.findAll('.tavoite-rivi').map(rivi => rivi.element);
    const from = draggable.element;

    expect(onMove({ from, dragged: tavoite, related: ensimmainen, willInsertAfter: false })).toBe(false);
    expect(onMove({ from, dragged: tavoite, related: ensimmainen, willInsertAfter: true })).toBe(true);
    expect(onMove({ from, dragged: ensimmainen, related: tavoite, willInsertAfter: true })).toBe(false);
    expect(onMove({ from, dragged: toinen, related: ensimmainen, willInsertAfter: false })).toBe(true);
  });

  it('reorders subtitles between objectives and removes a subtitle without deleting objectives', async () => {
    const wrapper = render([
      { id: 10, otsikko: { fi: 'A' }, tavoitteet: [{ fi: 'Yksi' }] },
      { id: 20, otsikko: { fi: 'B' }, tavoitteet: [{ fi: 'Kaksi' }] },
    ]);
    const draggable = wrapper.findComponent({ name: 'VueDraggable' });
    const rows = draggable.props('modelValue');
    await draggable.vm.$emit('update:modelValue', [rows[0], rows[2], rows[1], rows[3]]);
    expect(draggable.props('modelValue').map((rivi: { key: string }) => rivi.key)).toEqual([
      rows[0].key, rows[2].key, rows[1].key, rows[3].key,
    ]);
    expect(wrapper.emitted('update:modelValue')!.at(-1)).toEqual([
      [
        { id: 10, otsikko: { fi: 'A' }, tavoitteet: [] },
        { id: 20, otsikko: { fi: 'B' }, tavoitteet: [{ fi: 'Yksi' }, { fi: 'Kaksi' }] },
      ],
    ]);

    await wrapper.findAll('button[aria-label="poista-valiotsikko"]')[1].trigger('click');
    expect(wrapper.emitted('update:modelValue')!.at(-1)).toEqual([
      [{ id: 10, otsikko: { fi: 'A' }, tavoitteet: [{ fi: 'Yksi' }, { fi: 'Kaksi' }] }],
    ]);
    expect(wrapper.get('button[aria-label="poista-valiotsikko"]').attributes('disabled')).toBeDefined();
    expect(wrapper.findAll('input[aria-label="tavoite-otsikko"]')).toHaveLength(2);
  });
});
